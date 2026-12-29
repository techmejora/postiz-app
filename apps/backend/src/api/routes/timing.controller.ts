import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { TimingService } from '@gitroom/nestjs-libraries/database/prisma/timing/timing.service';

@ApiTags('Timing')
@Controller('/timing')
export class TimingController {
  constructor(private _timingService: TimingService) {}

  @Get('/best')
  best(
    @GetOrgFromRequest() org: Organization,
    @Query('timezoneOffsetHours') timezoneOffsetHours?: string
  ) {
    const offset = Number(timezoneOffsetHours);
    return this._timingService.suggest(
      org.id,
      Number.isFinite(offset) ? offset : 0
    );
  }
}
