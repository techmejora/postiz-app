import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import {
  BUSINESS,
  countryFromHeaders,
  currencyForCountry,
  normalizeCurrency,
  publicPlans,
} from '@gitroom/nestjs-libraries/services/mejora/saas.pricing';

@ApiTags('Public')
@Controller('/public/saas')
export class SaasController {
  @Get('/pricing')
  pricing(
    @Req() req: Request,
    @Query('currency') currency?: string,
    @Query('country') country?: string
  ) {
    const detectedCountry =
      (country || '').toUpperCase() ||
      countryFromHeaders(req.headers as Record<string, string | string[] | undefined>);
    const selected = currency
      ? normalizeCurrency(currency.toUpperCase())
      : currencyForCountry(detectedCountry || 'IN');
    return {
      country: detectedCountry || null,
      currency: selected,
      plans: publicPlans(selected),
      business: BUSINESS,
    };
  }
}
