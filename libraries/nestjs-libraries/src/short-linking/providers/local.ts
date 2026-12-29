import { ShortLinking } from '@gitroom/nestjs-libraries/short-linking/short-linking.interface';

export interface LocalShortStore {
  create(organizationId: string, url: string): Promise<string>;
  resolve(code: string): Promise<{ url: string } | null>;
  statistics(links: string[]): Promise<{ short: string; original: string; clicks: string }[]>;
  list(organizationId: string): Promise<{ short: string; original: string; clicks: string }[]>;
}

// Our own short links. No Bitly, Dub, Kutt, or other shortener is called.
export class LocalShort implements ShortLinking {
  static store: LocalShortStore | null = null;

  get shortLinkDomain() {
    try {
      return new URL(process.env.FRONTEND_URL || 'http://localhost:4200').host;
    } catch (err) {
      return 'localhost';
    }
  }

  async linksStatistics(links: string[]) {
    return LocalShort.store?.statistics(links) || [];
  }

  async convertLinkToShortLink(id: string, link: string) {
    if (!LocalShort.store) {
      return link;
    }
    return LocalShort.store.create(id, link);
  }

  async convertShortLinkToLink(shortLink: string) {
    const code = shortLink.split('/').filter(Boolean).pop() || '';
    const row = await LocalShort.store?.resolve(code);
    return row?.url || shortLink;
  }

  getAllLinksStatistics(id: string) {
    return LocalShort.store?.list(id) || Promise.resolve([]);
  }
}
