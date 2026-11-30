import { COMMENT_CONTENT_MAX_LENGTH, COMMENT_NICKNAME_MAX_LENGTH, type CreateCommentRequest } from '@acms/shared';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateCommentDto implements CreateCommentRequest {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(COMMENT_NICKNAME_MAX_LENGTH)
  nickname: string;

  @Transform(trimString)
  @IsString()
  @MaxLength(COMMENT_CONTENT_MAX_LENGTH)
  content: string;
}
