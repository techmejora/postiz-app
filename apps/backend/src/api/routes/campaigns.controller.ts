import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { CampaignService } from '@gitroom/nestjs-libraries/database/prisma/campaigns/campaign.service';
import { CampaignDto } from '@gitroom/nestjs-libraries/dtos/campaigns/campaign.dto';

@ApiTags('Campaigns')
@Controller('/campaigns')
export class CampaignsController {
  constructor(private _campaignService: CampaignService) {}

  @Get('/:id/stats')
  async stats(@GetOrgFromRequest() org: Organization, @Param('id') id: string) {
    const stats = await this._campaignService.stats(org.id, id);
    if (!stats) {
      throw new HttpException('Campaign not found', 404);
    }
    return stats;
  }

  @Get()
  list(@GetOrgFromRequest() org: Organization) {
    return this._campaignService.list(org.id);
  }

  @Post()
  create(@GetOrgFromRequest() org: Organization, @Body() body: CampaignDto) {
    return this._campaignService.create(org.id, body);
  }

  @Put('/:id')
  async update(
    @GetOrgFromRequest() org: Organization,
    @Param('id') id: string,
    @Body() body: CampaignDto
  ) {
    const updated = await this._campaignService.update(org.id, id, body);
    if (!updated) {
      throw new HttpException('Campaign not found', 404);
    }
    return updated;
  }

  @Delete('/:id')
  async remove(@GetOrgFromRequest() org: Organization, @Param('id') id: string) {
    const removed = await this._campaignService.remove(org.id, id);
    if (!removed) {
      throw new HttpException('Campaign not found', 404);
    }
    return removed;
  }
}
