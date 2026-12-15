import { IsEmail, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class ReportScheduleDto {
  @IsEmail()
  email: string;

  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek: number;

  @IsInt()
  @Min(0)
  @Max(23)
  hourUtc: number;

  @IsOptional()
  @IsIn(['WEEKLY', 'MONTHLY'])
  cadence?: 'WEEKLY' | 'MONTHLY';

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(28)
  dayOfMonth?: number;
}
