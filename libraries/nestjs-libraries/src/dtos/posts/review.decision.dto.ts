import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ReviewDecisionDto {
  @IsIn(['approve', 'reject'])
  decision: 'approve' | 'reject';

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;
}
