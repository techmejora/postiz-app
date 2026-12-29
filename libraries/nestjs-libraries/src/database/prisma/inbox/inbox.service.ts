import { Injectable } from '@nestjs/common';
import { Integration, Organization } from '@prisma/client';
import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { IntegrationManager } from '@gitroom/nestjs-libraries/integrations/integration.manager';
import { IntegrationService } from '@gitroom/nestjs-libraries/database/prisma/integrations/integration.service';
import { LibraryRepository } from '@gitroom/nestjs-libraries/database/prisma/library/library.repository';
import {
  sentimentOf,
  suggestReply,
} from '@gitroom/nestjs-libraries/services/mejora/sentiment';

const REPLY_PLATFORMS = new Set(['facebook', 'instagram', 'instagram-standalone']);

@Injectable()
export class InboxService {
  constructor(
    private _runs: PrismaRepository<'automationRun'>,
    private _meta: PrismaRepository<'inboxMeta'>,
    private _notes: PrismaRepository<'inboxNote'>,
    private _replies: PrismaRepository<'inboxReply'>,
    private _members: PrismaRepository<'userOrganization'>,
    private _integrationManager: IntegrationManager,
    private _integrationService: IntegrationService,
    private _library: LibraryRepository
  ) {}

  async list(orgId: string) {
    const runs = await this._runs.model.automationRun.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        platform: true,
        senderName: true,
        text: true,
        status: true,
        createdAt: true,
        eventId: true,
        releaseId: true,
        messageId: true,
      },
    });
    const metas = await this._meta.model.inboxMeta.findMany({
      where: { organizationId: orgId, automationRunId: { in: runs.map((run) => run.id) } },
      select: {
        id: true,
        automationRunId: true,
        assigneeId: true,
        notes: { select: { id: true, body: true, authorName: true, createdAt: true } },
        replies: {
          select: { id: true, body: true, status: true, reason: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    const byRun = new Map(metas.map((meta) => [meta.automationRunId, meta]));
    return {
      livePull: false,
      replyPlatforms: ['facebook', 'instagram'],
      items: runs.map((run) => {
        const meta = byRun.get(run.id);
        const sentiment = sentimentOf(run.text || '');
        return {
          id: run.id,
          platform: run.platform,
          senderName: run.senderName,
          text: run.text,
          status: run.status,
          createdAt: run.createdAt,
          sentiment,
          canTryReply: REPLY_PLATFORMS.has(run.platform) && !!run.eventId,
          replyNote: REPLY_PLATFORMS.has(run.platform)
            ? 'A reply is sent only if this channel already has comment permission. A failure is stored and is not shown as delivered.'
            : `${run.platform} cannot be answered from Mejora Social without that network's own API approval. Nothing is sent.`,
          assigneeId: meta?.assigneeId || null,
          notes: meta?.notes || [],
          replies: meta?.replies || [],
        };
      }),
    };
  }

  private async metaFor(orgId: string, runId: string) {
    const run = await this._runs.model.automationRun.findFirst({
      where: { id: runId, organizationId: orgId },
      select: { id: true },
    });
    if (!run) {
      return null;
    }
    return this._meta.model.inboxMeta.upsert({
      where: { automationRunId: runId },
      create: { organizationId: orgId, automationRunId: runId },
      update: {},
      select: { id: true },
    });
  }

  async assign(orgId: string, runId: string, assigneeId: string | null) {
    if (assigneeId) {
      const member = await this._members.model.userOrganization.findFirst({
        where: { organizationId: orgId, userId: assigneeId, disabled: false },
        select: { id: true },
      });
      if (!member) {
        return null;
      }
    }
    const meta = await this.metaFor(orgId, runId);
    if (!meta) {
      return null;
    }
    return this._meta.model.inboxMeta.update({
      where: { id: meta.id },
      data: { assigneeId },
      select: { id: true, assigneeId: true },
    });
  }

  async addNote(orgId: string, runId: string, body: string, authorName?: string) {
    const meta = await this.metaFor(orgId, runId);
    if (!meta) {
      return null;
    }
    return this._notes.model.inboxNote.create({
      data: { inboxMetaId: meta.id, body, authorName: authorName || null },
      select: { id: true, body: true },
    });
  }

  async suggestion(orgId: string, runId: string) {
    const run = await this._runs.model.automationRun.findFirst({
      where: { id: runId, organizationId: orgId },
      select: { text: true },
    });
    if (!run) {
      return null;
    }
    const saved = await this._library.listReplies(orgId);
    return {
      sentiment: sentimentOf(run.text || ''),
      ...suggestReply(run.text || '', saved),
    };
  }

  async reply(org: Organization, runId: string, message: string) {
    const run = await this._runs.model.automationRun.findFirst({
      where: { id: runId, organizationId: org.id },
    });
    if (!run) {
      return null;
    }
    const meta = await this.metaFor(org.id, runId);
    if (!meta) {
      return null;
    }
    const provider = this._integrationManager.getSocialIntegration(run.platform);
    const canReply =
      REPLY_PLATFORMS.has(run.platform) &&
      !!run.eventId &&
      provider &&
      typeof (provider as { automationReply?: unknown }).automationReply === 'function';
    if (!canReply) {
      return this._replies.model.inboxReply.create({
        data: {
          inboxMetaId: meta.id,
          body: message,
          status: 'not_delivered',
          reason: REPLY_PLATFORMS.has(run.platform)
            ? 'This stored event has no comment id to reply to.'
            : `${run.platform} has no reply method here. It needs that network's API approval before a reply can be delivered.`,
        },
        select: { id: true, status: true, reason: true },
      });
    }
    try {
      const integration = await this._integrationService.getIntegrationById(
        org.id,
        run.integrationId
      );
      if (!integration) {
        throw new Error('Channel not found');
      }
      const replyTo = (
        provider as unknown as {
          automationReply: (
            integration: Integration,
            comment: { id: string; postId: string; senderId: string },
            message: string
          ) => Promise<{ id?: string }>;
        }
      ).automationReply;
      const result = await replyTo(
        integration as Integration,
        { id: run.eventId, postId: run.releaseId, senderId: run.senderId },
        message
      );
      return this._replies.model.inboxReply.create({
        data: {
          inboxMetaId: meta.id,
          body: message,
          status: 'delivered',
          externalId: result?.id || null,
        },
        select: { id: true, status: true, reason: true, externalId: true },
      });
    } catch (err) {
      return this._replies.model.inboxReply.create({
        data: {
          inboxMetaId: meta.id,
          body: message,
          status: 'not_delivered',
          reason:
            err instanceof Error
              ? err.message.slice(0, 300)
              : 'The network did not accept the reply.',
        },
        select: { id: true, status: true, reason: true },
      });
    }
  }
}
