import { Injectable } from '@nestjs/common';
import { Activity, ActivityMethod } from 'nestjs-temporal-core';
import { ReportService } from '@gitroom/nestjs-libraries/database/prisma/reports/report.service';

@Activity()
@Injectable()
export class ReportActivity {
  constructor(private _reportService: ReportService) {}

  @ActivityMethod()
  async sendDueReportEmails() {
    return this._reportService.sendDue();
  }
}
