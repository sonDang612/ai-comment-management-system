import { COMMENT_BULK_MAX_SIZE, type CreateCommentsRequest } from '@acms/shared';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { CreateCommentDto } from './create-comment.dto.js';

export class CreateCommentsDto implements CreateCommentsRequest {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(COMMENT_BULK_MAX_SIZE)
  @ValidateNested({ each: true })
  @Type(() => CreateCommentDto)
  comments: CreateCommentDto[];
}
