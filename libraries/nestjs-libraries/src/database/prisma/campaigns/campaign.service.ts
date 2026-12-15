import { Injectable } from '@nestjs/common';
import { CampaignRepository } from '@gitroom/nestjs-libraries/database/prisma/campaigns/campaign.repository';

@Injectable()
export class CampaignService {
  constructor(private _campaignRepository: CampaignRepository) {}

  list(orgId: string) {
    return this._campaignRepository.list(orgId);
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
    return this._campaignRepository.create(orgId, body);
  }

  update(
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
    return this._campaignRepository.update(orgId, id, body);
  }

  remove(orgId: string, id: string) {
    return this._campaignRepository.remove(orgId, id);
  }

  stats(orgId: string, id: string) {
    return this._campaignRepository.stats(orgId, id);
  }
}
