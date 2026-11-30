import { Injectable } from '@nestjs/common';
import {
  categoryMatchesLabel,
  type CommentDto,
  type CommentListResponse,
  type CreateCommentRequest,
  type CreateCommentsResponse,
  type ReviewCommentRequest,
} from '@acms/shared';
import { isUUID } from 'class-validator';
import { NotFoundException, ValidationException } from '../../common/errors/app.exception.js';
import { mapWithConcurrency } from '../../common/utils/map-with-concurrency.js';
import { PrismaService } from '../../infrastructure/prisma/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { ModerationService } from '../moderation/moderation.service.js';
import { toCommentDto } from './comment.mapper.js';
import type { CommentListParams } from './comment-input.js';

const BULK_MODERATION_CONCURRENCY = 4;

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly moderation: ModerationService,
  ) {}

  async create(request: CreateCommentRequest): Promise<CommentDto> {
    const comment = await this.prisma.comment.create({ data: { nickname: request.nickname, content: request.content } });
    const moderated = await this.moderation.moderate(comment);
    return toCommentDto(moderated);
  }

  async createMany(requests: CreateCommentRequest[]): Promise<CreateCommentsResponse> {
    const comments = await this.prisma.$transaction(
      requests.map(({ nickname, content }) => this.prisma.comment.create({ data: { nickname, content } })),
    );
    const moderated = await mapWithConcurrency(comments, BULK_MODERATION_CONCURRENCY, (comment) =>
      this.moderation.moderate(comment),
    );
    return { items: moderated.map(toCommentDto) };
  }

  async review(id: string, { label, category }: ReviewCommentRequest): Promise<CommentDto> {
    if (!categoryMatchesLabel(category, label)) {
      throw new ValidationException(`category ${category} does not match label ${label}`, [
        { field: 'category', rule: 'matches_label', label },
      ]);
    }
    const existing = isUUID(id) ? await this.prisma.comment.findUnique({ where: { id }, select: { id: true } }) : null;
    if (!existing) throw new NotFoundException(`Comment ${id} not found`);
    const reviewed = await this.prisma.comment.update({
      where: { id },
      data: { reviewedLabel: label, reviewedCategory: category, reviewedAt: new Date(), decidedBy: 'admin' },
    });
    return toCommentDto(reviewed);
  }

  async list({
    page,
    pageSize,
    search,
    order,
    decidedBy,
    label,
    category,
    createdFrom,
    createdBefore,
  }: CommentListParams): Promise<CommentListResponse> {
    const effectiveFilters: Prisma.CommentWhereInput[] = [
      ...(label === undefined
        ? []
        : [{ OR: [{ reviewedLabel: label }, { reviewedLabel: null, predictedLabel: label }] }]),
      ...(category === undefined
        ? []
        : [{ OR: [{ reviewedCategory: category }, { reviewedCategory: null, predictedCategory: category }] }]),
    ];
    const where: Prisma.CommentWhereInput = {
      ...(effectiveFilters.length === 0 ? {} : { AND: effectiveFilters }),
      ...(search === undefined
        ? {}
        : {
            OR: [
              { content: { contains: search, mode: 'insensitive' } },
              { nickname: { contains: search, mode: 'insensitive' } },
            ],
          }),
      ...(decidedBy === undefined ? {} : { decidedBy }),
      ...(createdFrom === undefined && createdBefore === undefined
        ? {}
        : { createdAt: { gte: createdFrom, lt: createdBefore } }),
    };
    const [total, comments] = await this.prisma.$transaction([
      this.prisma.comment.count({ where }),
      this.prisma.comment.findMany({
        where,
        orderBy: [{ createdAt: order }, { id: order }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { items: comments.map(toCommentDto), total, page, page_size: pageSize };
  }
}
