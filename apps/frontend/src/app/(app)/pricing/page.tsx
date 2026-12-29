'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
import { PublicFooter } from '@gitroom/frontend/components/billing/public.footer';
import {
  PlanCards,
  PublicPlan,
} from '@gitroom/frontend/components/billing/plan.cards';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import useCookie from 'react-use-cookie';

export default function PricingPage() {
  const { backendUrl, billingCurrency } = useVariables();
  const [saved, setSaved] = useCookie('billing_currency', billingCurrency);
  const currency = (saved === 'USD' ? 'USD' : 'INR') as 'INR' | 'USD';
  const [plans, setPlans] = useState<PublicPlan[]>([]);

  const load = useCallback(async () => {
    const response = await fetch(
      `${backendUrl}/public/plans?currency=${currency}`
    );
    const data = await response.json();
    setPlans(data.plans || []);
  }, [backendUrl, currency]);

  useEffect(() => {
    load();
  }, [load]);

  const detectedLabel = useMemo(
    () => (currency === 'INR' ? 'India · INR' : 'International · USD'),
    [currency]
  );

  return (
    <div className="min-h-screen bg-newBgColor text-newTextColor flex flex-col">
      <div className="px-[24px] py-[20px] flex items-center justify-between">
        <LogoTextComponent />
        <div className="flex gap-[12px] items-center">
          <Link href="/auth/login" className="underline text-[14px]">
            Sign in
          </Link>
          <Link
            href="/auth"
            className="h-[40px] px-[16px] rounded-[10px] bg-btnPrimary text-white flex items-center text-[14px] font-[600]"
          >
            Get started
          </Link>
        </div>
      </div>
      <div className="flex-1 px-[24px] py-[32px] max-w-[1100px] mx-auto w-full">
        <div className="text-center mb-[28px]">
          <h1 className="text-[36px] font-[700] tracking-[-0.03em]">
            Simple monthly plans
          </h1>
          <p className="text-textItemBlur mt-[8px]">
            Pick a plan and pay before using Mejora Social. No free plan and no
            trial.
          </p>
          <div className="mt-[16px] inline-flex p-[4px] border border-newBorder rounded-[10px] bg-newBgColorInner">
            <button
              type="button"
              onClick={() => setSaved('INR')}
              className={`h-[36px] px-[14px] rounded-[8px] text-[14px] ${
                currency === 'INR'
                  ? 'bg-boxFocused text-textItemFocused'
                  : 'text-textItemBlur'
              }`}
            >
              INR
            </button>
            <button
              type="button"
              onClick={() => setSaved('USD')}
              className={`h-[36px] px-[14px] rounded-[8px] text-[14px] ${
                currency === 'USD'
                  ? 'bg-boxFocused text-textItemFocused'
                  : 'text-textItemBlur'
              }`}
            >
              USD
            </button>
          </div>
          <div className="text-[13px] text-textItemBlur mt-[8px]">
            Showing {detectedLabel}
          </div>
        </div>
        <PlanCards
          plans={plans}
          currency={currency}
          actionLabel="Get started"
          onAction={() => {
            window.location.href = '/auth';
          }}
        />
      </div>
      <PublicFooter />
    </div>
  );
}
