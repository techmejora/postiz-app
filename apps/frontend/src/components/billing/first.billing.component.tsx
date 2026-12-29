'use client';

import React, { FC, useCallback, useMemo, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { OrganizationSelector } from '@gitroom/frontend/components/layout/organization.selector';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
import { pricing } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { LogoutComponent } from '@gitroom/frontend/components/layout/logout.component';
import { PublicFooter } from '@gitroom/frontend/components/billing/public.footer';
import {
  PlanCards,
  PublicPlan,
} from '@gitroom/frontend/components/billing/plan.cards';
import useCookie from 'react-use-cookie';
import dynamic from 'next/dynamic';

const ModeComponent = dynamic(
  () => import('@gitroom/frontend/components/layout/mode.component'),
  {
    ssr: false,
  }
);

export const FirstBillingComponent = () => {
  const user = useUser();
  const fetch = useFetch();
  const { mutate } = useSWRConfig();
  const { billingCurrency } = useVariables();
  const [saved, setSaved] = useCookie('billing_currency', billingCurrency);
  const currency = (saved === 'USD' ? 'USD' : 'INR') as 'INR' | 'USD';
  const [tier, setTier] = useState('STANDARD');
  const [paying, setPaying] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadPlans = useCallback(async () => {
    return (await fetch(`/billing/plans?currency=${currency}`)).json();
  }, [currency]);

  const { data, isLoading } = useSWR(`/billing-plans-${currency}`, loadPlans, {
    revalidateOnFocus: false,
  });

  const plans: PublicPlan[] = data?.plans || [];

  const pay = useCallback(
    async (name: string) => {
      setPaying(name);
      setError('');
      try {
        const result = await (
          await fetch('/billing/subscribe', {
            method: 'POST',
            body: JSON.stringify({
              billing: name,
              period: 'MONTHLY',
              currency,
            }),
          })
        ).json();
        if (result?.blocked) {
          setError(
            'Another account with this email already has an active subscription.'
          );
          mutate('/user/self');
          return;
        }
        if (result?.url) {
          window.location.href = result.url;
          return;
        }
        if (result?.id) {
          mutate('/user/self');
          window.location.href = '/launches';
          return;
        }
        setError(result?.message || 'Checkout could not be started.');
      } catch (err) {
        setError('Checkout could not be started.');
      } finally {
        setPaying(null);
      }
    },
    [currency, fetch, mutate]
  );

  return (
    <div className="flex flex-1 flex-col bg-newBgColorInner min-h-0 overflow-y-auto">
      <div className="h-[92px] px-[32px] mobile:px-[16px] py-[20px] flex border-b border-newBorder items-center">
        <div className="flex-1">
          <LogoTextComponent />
        </div>
        <div className="flex items-center gap-[16px] text-textItemBlur">
          <OrganizationSelector />
          <ModeComponent />
          <LogoutComponent isIcon={true} />
        </div>
      </div>
      <div className="flex-1 px-[32px] mobile:px-[16px] py-[32px] max-w-[1100px] mx-auto w-full">
        <div className="text-center mb-[24px]">
          <h1 className="text-[32px] font-[700] tracking-[-0.03em]">
            Choose a plan to continue
          </h1>
          <p className="text-textItemBlur mt-[8px]">
            Mejora Social is a paid product. Pick a monthly plan and complete
            payment to open your workspace.
          </p>
          <div className="mt-[16px] inline-flex p-[4px] border border-newBorder rounded-[10px]">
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
        </div>
        {isLoading ? (
          <LoadingComponent />
        ) : (
          <PlanCards
            plans={plans}
            currency={currency}
            selected={tier}
            onSelect={setTier}
            actionLabel="Pay and continue"
            onAction={pay}
            loading={paying}
          />
        )}
        {!!error && (
          <div className="mt-[16px] text-center text-[14px] text-red-500">
            {error}
          </div>
        )}
        {user?.email && (
          <div className="mt-[16px] text-center text-[13px] text-textItemBlur">
            Signed in as {user.email}
          </div>
        )}
      </div>
      <PublicFooter />
    </div>
  );
};

type FeatureItem = {
  key: string;
  defaultValue: string;
  prefix?: string | number;
};

export const useBillingFeatures = (tier: string) => {
  const t = useT();
  const { automations } = useVariables();
  const features = useMemo(() => {
    const currentPricing = pricing[tier];
    const channelsOr = currentPricing.channel;
    const list: FeatureItem[] = [];

    list.push({
      key: channelsOr === 1 ? 'billing_channel' : 'billing_channels',
      defaultValue: channelsOr === 1 ? 'channel' : 'channels',
      prefix: channelsOr,
    });

    if (currentPricing.seats) {
      list.push({
        key: 'billing_users',
        defaultValue: currentPricing.seats === 1 ? 'user' : 'users',
        prefix: currentPricing.seats,
      });
    }
    if (automations && currentPricing?.automation_runs) {
      list.push({
        key: 'billing_automation_runs_per_month',
        defaultValue: 'comment automation runs per month',
        prefix: currentPricing?.automation_runs.toLocaleString(),
      });
    }
    return list;
  }, [tier, automations]);

  const renderFeature = (feature: FeatureItem) => {
    const translatedText = t(feature.key, feature.defaultValue);
    if (feature.prefix !== undefined) {
      return `${feature.prefix} ${translatedText}`;
    }
    return translatedText;
  };

  return features.map((feature) => ({
    key: feature.key,
    label: renderFeature(feature),
  }));
};

export const BillingFeatures: FC<{ tier: string }> = ({ tier }) => {
  const features = useBillingFeatures(tier);

  return (
    <div className="grid grid-cols-2 mobile:grid-cols-1 gap-y-[8px] gap-x-[32px]">
      {features.map((feature) => (
        <div key={feature.key} className="flex items-center gap-[8px]">
          <div>{feature.label}</div>
        </div>
      ))}
    </div>
  );
};
