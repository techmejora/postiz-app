import { Injectable } from '@nestjs/common';
import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { localCaptions } from '@gitroom/nestjs-libraries/services/mejora/local.copy';

@Injectable()
export class LocalCopyService {
  constructor(private _use: PrismaRepository<'localCaptionUse'>) {}

  async captions(organizationId: string, topic: string) {
    await this._use.model.localCaptionUse.create({
      data: { organizationId, kind: 'caption' },
      select: { id: true },
    });
    const used = await this._use.model.localCaptionUse.count({
      where: { organizationId },
    });
    return {
      source: 'local',
      used,
      captions: localCaptions(topic),
    };
  }
}
