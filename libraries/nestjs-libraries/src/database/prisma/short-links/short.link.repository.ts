import { randomBytes } from 'crypto';
import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { LocalShortStore } from '@gitroom/nestjs-libraries/short-linking/providers/local';

const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';

export function shortCode() {
  const bytes = randomBytes(7);
  return [...bytes].map((byte) => alphabet[byte % alphabet.length]).join('');
}

@Injectable()
export class ShortLinkRepository implements LocalShortStore {
  constructor(private _link: PrismaRepository<'shortLink'>) {}

  private publicUrl(code: string) {
    const base = (process.env.FRONTEND_URL || 'http://localhost:4200').replace(
      /\/$/,
      ''
    );
    return `${base}/s/${code}`;
  }

  private codeOf(link: string) {
    const match = link.match(/\/s\/([a-z0-9]+)/i);
    return match?.[1] || '';
  }

  async create(organizationId: string, url: string) {
    const existing = await this._link.model.shortLink.findFirst({
      where: { organizationId, url },
      select: { code: true },
    });
    if (existing) {
      return this.publicUrl(existing.code);
    }
    const code = shortCode();
    await this._link.model.shortLink.create({
      data: { organizationId, code, url },
      select: { id: true },
    });
    return this.publicUrl(code);
  }

  async resolve(code: string) {
    const row = await this._link.model.shortLink.findUnique({
      where: { code },
      select: { url: true },
    });
    return row;
  }

  async click(code: string) {
    const row = await this._link.model.shortLink.update({
      where: { code },
      data: { clicks: { increment: 1 } },
      select: { url: true },
    }).catch(() => null);
    return row;
  }

  async statistics(links: string[]) {
    const codes = links.map((link) => this.codeOf(link)).filter(Boolean);
    if (!codes.length) {
      return [];
    }
    const rows = await this._link.model.shortLink.findMany({
      where: { code: { in: codes } },
      select: { code: true, url: true, clicks: true },
    });
    return rows.map((row) => ({
      short: this.publicUrl(row.code),
      original: row.url,
      clicks: String(row.clicks),
    }));
  }

  async list(organizationId: string) {
    const rows = await this._link.model.shortLink.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { code: true, url: true, clicks: true },
    });
    return rows.map((row) => ({
      short: this.publicUrl(row.code),
      original: row.url,
      clicks: String(row.clicks),
    }));
  }
}
