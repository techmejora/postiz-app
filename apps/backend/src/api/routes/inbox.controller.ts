import { Body, Controller, Get, HttpException, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization, User } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import { InboxService } from '@gitroom/nestjs-libraries/database/prisma/inbox/inbox.service';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

class InboxTextDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  body: string;
}

class InboxAssignDto {
  @IsOptional()
  @IsString()
  assigneeId?: string;
}

@ApiTags('Inbox')
@Controller('/inbox')
export class InboxController {
  constructor(private _inboxService: InboxService) {}

  @Get('/activity')
  activity(@GetOrgFromRequest() org: Organization) {
    return this._inboxService.list(org.id);
  }

  @Post('/:id/assign')
  async assign(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string,
    @Body() body: InboxAssignDto
  ) {
    const saved = await this._inboxService.assign(
      org.id,
      id,
      body.assigneeId || null
    );
    if (!saved) {
      throw new HttpException('Item or teammate not found', 404);
    }
    return saved;
  }

  @Post('/:id/notes')
  async note(
    @GetOrgFromRequest() org: Organization,
    @GetUserFromRequest() user: User,
    @Param('id') id: string,
    @Body() body: InboxTextDto
  ) {
    const saved = await this._inboxService.addNote(
      org.id,
      id,
      body.body,
      user.name || user.email
    );
    if (!saved) {
      throw new HttpException('Item not found', 404);
    }
    return saved;
  }

  @Get('/:id/suggestion')
  async suggestion(@GetOrgFromRequest() org: Organization, @Param('id') id: string) {
    const suggestion = await this._inboxService.suggestion(org.id, id);
    if (!suggestion) {
      throw new HttpException('Item not found', 404);
    }
    return suggestion;
  }

  @Post('/:id/reply')
  async reply(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string,
    @Body() body: InboxTextDto
  ) {
    const saved = await this._inboxService.reply(org, id, body.body);
    if (!saved) {
      throw new HttpException('Item not found', 404);
    }
    return saved;
  }
}
