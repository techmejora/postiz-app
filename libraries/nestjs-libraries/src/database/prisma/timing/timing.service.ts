import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);
import { ReportRepository } from '@gitroom/nestjs-libraries/database/prisma/reports/report.repository';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import {
  engagementFromAnalytics,
  suggestBestTimes,
} from '@gitroom/nestjs-libraries/services/mejora/best.time';

@Injectable()
export class TimingService {
  constructor(private _reportRepository: ReportRepository) {}

  // Uses published posts stored in the database. Engagement is read only from
  // the analytics cache Mejora Social already wrote. A cache miss is not fetched.
  async suggest(orgId: string, timezoneOffsetHours = 0) {
    const posts = await this._reportRepository.publishedForTiming(
      orgId,
      dayjs.utc().subtract(90, 'day').toDate()
    );
    const sample = posts.slice(0, 20);
    const timed = [];
    for (const post of sample) {
      let engagement: number | null = null;
      try {
        const cached = await ioRedis.get(
          `integration:${orgId}:${post.id}:7`
        );
        if (cached) {
          engagement = engagementFromAnalytics(JSON.parse(cached));
        }
      } catch (err) {
        engagement = null;
      }
      timed.push({
        at: post.publishedAt || post.publishDate,
        engagement,
      });
    }
    for (const post of posts.slice(20)) {
      timed.push({ at: post.publishedAt || post.publishDate, engagement: null });
    }
    return suggestBestTimes({ posts: timed, timezoneOffsetHours });
  }
}
