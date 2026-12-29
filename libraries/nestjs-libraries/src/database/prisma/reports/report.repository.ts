import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportRepository {
  constructor(
    private _schedule: PrismaRepository<'reportSchedule'>,
    private _post: PrismaRepository<'post'>
  ) {}

  postsForReport(orgId: string, from: Date, to: Date) {
    return this._post.model.post.findMany({
      where: {
        organizationId: orgId,
        deletedAt: null,
        parentPostId: null,
        publishDate: { gte: from, lte: to },
      },
      select: {
        id: true,
        state: true,
        publishDate: true,
        publishedAt: true,
        releaseURL: true,
        content: true,
        approvalStatus: true,
        integration: {
          select: { name: true, providerIdentifier: true },
        },
        campaign: { select: { name: true } },
        tags: { select: { tag: { select: { name: true } } } },
      },
      orderBy: { publishDate: 'desc' },
      take: 500,
    });
  }

  publishedForTiming(orgId: string, from: Date) {
    return this._post.model.post.findMany({
      where: {
        organizationId: orgId,
        deletedAt: null,
        parentPostId: null,
        state: 'PUBLISHED',
        publishDate: { gte: from },
      },
      select: {
        id: true,
        publishDate: true,
        publishedAt: true,
      },
      orderBy: { publishDate: 'desc' },
      take: 200,
    });
  }

  listSchedules(orgId: string) {
    return this._schedule.model.reportSchedule.findMany({
      where: { organizationId: orgId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        cadence: true,
        dayOfWeek: true,
        hourUtc: true,
        dayOfMonth: true,
        enabled: true,
        lastSentAt: true,
        lastError: true,
      },
    });
  }

  createSchedule(
    orgId: string,
    body: {
      email: string;
      dayOfWeek: number;
      hourUtc: number;
      cadence?: string;
      dayOfMonth?: number | null;
    }
  ) {
    return this._schedule.model.reportSchedule.create({
      data: {
        organizationId: orgId,
        email: body.email,
        dayOfWeek: body.dayOfWeek,
        hourUtc: body.hourUtc,
        cadence: body.cadence || 'WEEKLY',
        dayOfMonth: body.dayOfMonth ?? null,
      },
      select: {
        id: true,
        email: true,
        cadence: true,
        dayOfWeek: true,
        hourUtc: true,
        dayOfMonth: true,
      },
    });
  }

  async removeSchedule(orgId: string, id: string) {
    const existing = await this._schedule.model.reportSchedule.findFirst({
      where: { id, organizationId: orgId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      return null;
    }
    return this._schedule.model.reportSchedule.update({
      where: { id },
      data: { deletedAt: new Date(), enabled: false },
      select: { id: true },
    });
  }

  dueSchedules(dayOfWeek: number, hourUtc: number, notSentSince: Date) {
    return this._schedule.model.reportSchedule.findMany({
      where: {
        enabled: true,
        deletedAt: null,
        cadence: 'WEEKLY',
        dayOfWeek,
        hourUtc,
        OR: [{ lastSentAt: null }, { lastSentAt: { lt: notSentSince } }],
      },
      select: {
        id: true,
        organizationId: true,
        email: true,
      },
    });
  }

  dueMonthly(dayOfMonth: number, hourUtc: number, notSentSince: Date) {
    return this._schedule.model.reportSchedule.findMany({
      where: {
        enabled: true,
        deletedAt: null,
        cadence: 'MONTHLY',
        dayOfMonth,
        hourUtc,
        OR: [{ lastSentAt: null }, { lastSentAt: { lt: notSentSince } }],
      },
      select: { id: true, organizationId: true, email: true },
    });
  }

  markSchedule(id: string, lastError: string | null) {
    return this._schedule.model.reportSchedule.update({
      where: { id },
      data: {
        lastSentAt: new Date(),
        lastError,
      },
      select: { id: true },
    });
  }
}
