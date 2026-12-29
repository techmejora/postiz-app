import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpException,
  Param,
  Post,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { ReportService } from '@gitroom/nestjs-libraries/database/prisma/reports/report.service';
import { ReportScheduleDto } from '@gitroom/nestjs-libraries/dtos/reports/report.schedule.dto';
import { CheckPolicies } from '@gitroom/backend/services/auth/permissions/permissions.ability';
import {
  AuthorizationActions,
  Sections,
} from '@gitroom/backend/services/auth/permissions/permission.exception.class';
import { OrganizationService } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.service';

@ApiTags('Reports')
@Controller('/reports')
export class ReportsController {
  constructor(
    private _reportService: ReportService,
    private _organizationService: OrganizationService
  ) {}

  @Get('/export')
  @Header('Cache-Control', 'no-store')
  async export(
    @GetOrgFromRequest() org: Organization,
    @Query('format') format = 'csv',
    @Query('days') days = '30'
  ) {
    const span = Number(days);
    if (format === 'pdf') {
      const pdf = await this._reportService.pdf(org.id, span);
      return new StreamableFile(pdf, {
        type: 'application/pdf',
        disposition: 'attachment; filename="mejora-social-report.pdf"',
      });
    }
    if (format === 'png' || format === 'jpg') {
      const image =
        format === 'png'
          ? await this._reportService.png(org.id, span)
          : await this._reportService.jpg(org.id, span);
      return new StreamableFile(image, {
        type: format === 'png' ? 'image/png' : 'image/jpeg',
        disposition: `attachment; filename="mejora-social-report.${format === 'png' ? 'png' : 'jpg'}"`,
      });
    }
    const csv = await this._reportService.csv(org.id, span);
    return new StreamableFile(Buffer.from(csv), {
      type: 'text/csv; charset=utf-8',
      disposition: 'attachment; filename="mejora-social-report.csv"',
    });
  }

  @Get('/schedules')
  schedules(@GetOrgFromRequest() org: Organization) {
    return this._reportService.listSchedules(org.id);
  }

  @Post('/schedules')
  @CheckPolicies([AuthorizationActions.Create, Sections.ADMIN])
  async createSchedule(
    @GetOrgFromRequest() org: Organization,
    @Body() body: ReportScheduleDto
  ) {
    const team = await this._organizationService.getTeam(org.id);
    const allowed = (team?.users || []).some(
      (member) =>
        member.user.email.toLowerCase() === body.email.trim().toLowerCase()
    );
    if (!allowed) {
      throw new HttpException(
        'Report emails can only be sent to a member of this workspace',
        400
      );
    }
    return this._reportService.createSchedule(org.id, body);
  }

  @Delete('/schedules/:id')
  @CheckPolicies([AuthorizationActions.Create, Sections.ADMIN])
  async removeSchedule(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string
  ) {
    const removed = await this._reportService.removeSchedule(org.id, id);
    if (!removed) {
      throw new HttpException('Schedule not found', 404);
    }
    return removed;
  }
}
