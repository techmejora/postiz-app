export const dynamic = 'force-dynamic';
import { headers } from 'next/headers';
import { SaasPricingPage } from '@gitroom/frontend/components/billing/saas.pricing.page';

export default async function Page() {
  const requestHeaders = await headers();
  const country = (
    requestHeaders.get('cf-ipcountry') ||
    requestHeaders.get('x-vercel-ip-country') ||
    requestHeaders.get('x-country-code') ||
    requestHeaders.get('cloudfront-viewer-country') ||
    ''
  )
    .trim()
    .toUpperCase();
  return <SaasPricingPage initialCountry={country} />;
}
