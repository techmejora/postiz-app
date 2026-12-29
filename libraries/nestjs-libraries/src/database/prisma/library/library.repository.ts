import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LibraryRepository {
  constructor(
    private _hashtags: PrismaRepository<'hashtagSet'>,
    private _replies: PrismaRepository<'savedReply'>
  ) {}

  listHashtags(orgId: string) {
    return this._hashtags.model.hashtagSet.findMany({
      where: { organizationId: orgId, deletedAt: null },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, tags: true },
    });
  }

  createHashtag(orgId: string, name: string, tags: string) {
    return this._hashtags.model.hashtagSet.create({
      data: { organizationId: orgId, name, tags },
      select: { id: true, name: true, tags: true },
    });
  }

  async removeHashtag(orgId: string, id: string) {
    const existing = await this._hashtags.model.hashtagSet.findFirst({
      where: { id, organizationId: orgId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      return null;
    }
    return this._hashtags.model.hashtagSet.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: { id: true },
    });
  }

  listReplies(orgId: string) {
    return this._replies.model.savedReply.findMany({
      where: { organizationId: orgId, deletedAt: null },
      orderBy: { title: 'asc' },
      select: { id: true, title: true, body: true },
    });
  }

  createReply(orgId: string, title: string, body: string) {
    return this._replies.model.savedReply.create({
      data: { organizationId: orgId, title, body },
      select: { id: true, title: true, body: true },
    });
  }

  async removeReply(orgId: string, id: string) {
    const existing = await this._replies.model.savedReply.findFirst({
      where: { id, organizationId: orgId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      return null;
    }
    return this._replies.model.savedReply.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: { id: true },
    });
  }
}
