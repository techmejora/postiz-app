import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CampaignRepository {
  constructor(
    private _campaign: PrismaRepository<'campaign'>,
    private _post: PrismaRepository<'post'>
  ) {}

  list(orgId: string) {
    return this._campaign.model.campaign.findMany({
      where: { organizationId: orgId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        color: true,
        startsAt: true,
        endsAt: true,
        _count: { select: { posts: true } },
      },
    });
  }

  create(
    orgId: string,
    body: {
      name: string;
      description?: string;
      color?: string;
      startsAt?: string;
      endsAt?: string;
    }
  ) {
    return this._campaign.model.campaign.create({
      data: {
        organizationId: orgId,
        name: body.name,
        description: body.description,
        color: body.color || '#612BD3',
        startsAt: body.startsAt ? new Date(body.startsAt) : null,
        endsAt: body.endsAt ? new Date(body.endsAt) : null,
      },
      select: { id: true, name: true, color: true },
    });
  }

  async update(
    orgId: string,
    id: string,
    body: {
      name?: string;
      description?: string;
      color?: string;
      startsAt?: string;
      endsAt?: string;
    }
  ) {
    const existing = await this._campaign.model.campaign.findFirst({
      where: { id, organizationId: orgId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      return null;
    }
    return this._campaign.model.campaign.update({
      where: { id },
      data: {
        ...(body.name ? { name: body.name } : {}),
        ...(body.description !== undefined
          ? { description: body.description }
          : {}),
        ...(body.color ? { color: body.color } : {}),
        ...(body.startsAt !== undefined
          ? { startsAt: body.startsAt ? new Date(body.startsAt) : null }
          : {}),
        ...(body.endsAt !== undefined
          ? { endsAt: body.endsAt ? new Date(body.endsAt) : null }
          : {}),
      },
      select: { id: true, name: true, color: true },
    });
  }

  async remove(orgId: string, id: string) {
    const existing = await this._campaign.model.campaign.findFirst({
      where: { id, organizationId: orgId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      return null;
    }
    return this._campaign.model.campaign.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: { id: true },
    });
  }

  async stats(orgId: string, id: string) {
    const campaign = await this.findActive(orgId, id);
    if (!campaign) {
      return null;
    }
    const posts = await this._post.model.post.findMany({
      where: {
        organizationId: orgId,
        campaignId: id,
        deletedAt: null,
        parentPostId: null,
      },
      select: {
        state: true,
        integration: { select: { name: true, providerIdentifier: true } },
      },
    });
    const byState: Record<string, number> = {};
    const byChannel: Record<string, number> = {};
    for (const post of posts) {
      byState[post.state] = (byState[post.state] || 0) + 1;
      const channel = post.integration?.name || 'Unknown';
      byChannel[channel] = (byChannel[channel] || 0) + 1;
    }
    return {
      posts: posts.length,
      byState,
      byChannel,
    };
  }

  findActive(orgId: string, id: string) {
    return this._campaign.model.campaign.findFirst({
      where: { id, organizationId: orgId, deletedAt: null },
      select: { id: true },
    });
  }
}
