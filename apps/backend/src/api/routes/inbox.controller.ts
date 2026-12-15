import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { AutomationService } from '@gitroom/nestjs-libraries/database/prisma/automations/automation.service';

@ApiTags('Inbox')
@Controller('/inbox')
export class InboxController {
  constructor(private _automationService: AutomationService) {}

  // Real rows already stored when a comment or message automation ran.
  // This does not call Meta or X.
  @Get('/activity')
  async activity(@GetOrgFromRequest() org: Organization) {
    return {
      liveInbox: false,
      items: await this._automationService.listRecentActivity(org.id),
    };
  }
}
