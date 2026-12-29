import { IsBoolean } from 'class-validator';

export class PostsPausedDto {
  @IsBoolean()
  postsPaused: boolean;
}
