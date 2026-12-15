import { IsEmail, IsInt, Max, Min } from 'class-validator';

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
}
