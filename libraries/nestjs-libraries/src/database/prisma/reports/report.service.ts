import { Injectable, Logger } from '@nestjs/common';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);
import { ReportRepository } from '@gitroom/nestjs-libraries/database/prisma/reports/report.repository';
import { EmailService } from '@gitroom/nestjs-libraries/services/email.service';
import {
  renderTextPdf,
  toCsv,
} from '@gitroom/nestjs-libraries/services/mejora/report.document';
import sharp from 'sharp';

@Injectable()
export class ReportService {
  private readonly _logger = new Logger(ReportService.name);

  constructor(
    private _reportRepository: ReportRepository,
    private _emailService: EmailService
  ) {}

  private range(days: number) {
    const span = Math.min(Math.max(Number(days) || 30, 1), 365);
    return {
      from: dayjs.utc().subtract(span, 'day').toDate(),
      to: dayjs.utc().toDate(),
      span,
    };
  }

  private async rows(orgId: string, days: number) {
    const { from, to, span } = this.range(days);
    const posts = await this._reportRepository.postsForReport(orgId, from, to);
    return {
      span,
      rows: posts.map((post) => ({
        channel: post.integration?.name || '',
        provider: post.integration?.providerIdentifier || '',
        state: post.state,
        publishDate: post.publishDate.toISOString(),
        publishedAt: post.publishedAt ? post.publishedAt.toISOString() : '',
        campaign: post.campaign?.name || '',
        tags: post.tags.map((item) => item.tag.name).join('|'),
        approval: post.approvalStatus || '',
        url: post.releaseURL || '',
        content: (post.content || '').replace(/\s+/g, ' ').slice(0, 240),
      })),
    };
  }

  async csv(orgId: string, days: number) {
    const report = await this.rows(orgId, days);
    return toCsv(report.rows);
  }

  private async image(orgId: string, days: number, format: 'png' | 'jpeg') {
    const report = await this.rows(orgId, days);
    const lines = [
      'Mejora Social report',
      `Last ${report.span} days · ${report.rows.length} posts`,
      ...report.rows.slice(0, 18).map((row) => {
        return `${row.publishDate.slice(0, 16)}  ${row.channel}  ${row.state}`;
      }),
    ];
    const text = lines
      .map((line, index) => {
        const y = 40 + index * 28;
        const safe = line
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .slice(0, 90);
        return `<text x="24" y="${y}" font-size="16" font-family="sans-serif" fill="#1f1630">${safe}</text>`;
      })
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="640"><rect width="100%" height="100%" fill="#fff7fb"/>${text}</svg>`;
    return sharp(Buffer.from(svg)).toFormat(format).toBuffer();
  }

  async png(orgId: string, days: number) {
    return this.image(orgId, days, 'png');
  }

  async jpg(orgId: string, days: number) {
    return this.image(orgId, days, 'jpeg');
  }

  async pdf(orgId: string, days: number) {
    const report = await this.rows(orgId, days);
    const lines = [
      `Last ${report.span} days`,
      `Posts: ${report.rows.length}`,
      ...report.rows.slice(0, 35).map((row) => {
        return `${row.publishDate.slice(0, 16)} ${row.channel} ${row.state} ${row.content}`;
      }),
    ];
    return renderTextPdf('Mejora Social report', lines);
  }

  async listSchedules(orgId: string) {
    return {
      emailConfigured: this._emailService.hasProvider(),
      schedules: await this._reportRepository.listSchedules(orgId),
    };
  }

  createSchedule(
    orgId: string,
    body: {
      email: string;
      dayOfWeek: number;
      hourUtc: number;
      cadence?: 'WEEKLY' | 'MONTHLY';
      dayOfMonth?: number;
    }
  ) {
    const cadence = body.cadence === 'MONTHLY' ? 'MONTHLY' : 'WEEKLY';
    return this._reportRepository.createSchedule(orgId, {
      email: body.email,
      dayOfWeek: Math.min(Math.max(body.dayOfWeek, 0), 6),
      hourUtc: Math.min(Math.max(body.hourUtc, 0), 23),
      cadence,
      dayOfMonth:
        cadence === 'MONTHLY'
          ? Math.min(Math.max(body.dayOfMonth || 1, 1), 28)
          : null,
    });
  }

  removeSchedule(orgId: string, id: string) {
    return this._reportRepository.removeSchedule(orgId, id);
  }

  // Called by the hourly report workflow. Missing email configuration is
  // recorded and skipped; it does not throw.
  async sendDue() {
    const now = new Date();
    const due = [
      ...(await this._reportRepository.dueSchedules(
        now.getUTCDay(),
        now.getUTCHours(),
        new Date(now.getTime() - 6 * 24 * 3600 * 1000)
      )),
      ...(await this._reportRepository.dueMonthly(
        now.getUTCDate(),
        now.getUTCHours(),
        new Date(now.getTime() - 20 * 24 * 3600 * 1000)
      )),
    ];
    for (const schedule of due) {
      try {
        if (!this._emailService.hasProvider()) {
          await this._reportRepository.markSchedule(
            schedule.id,
            'email provider not configured'
          );
          continue;
        }
        const csv = await this.csv(schedule.organizationId, 7);
        await this._emailService.sendEmailSync(
          schedule.email,
          'Mejora Social weekly report',
          `<p>Your weekly post report is below.</p><pre>${csv
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')}</pre>`
        );
        await this._reportRepository.markSchedule(schedule.id, null);
      } catch (err) {
        this._logger.error('Scheduled report failed', err as Error);
        try {
          await this._reportRepository.markSchedule(
            schedule.id,
            'report send failed'
          );
        } catch (markErr) {
          this._logger.error('Could not record report failure', markErr as Error);
        }
      }
    }
    return { checked: due.length };
  }
}
