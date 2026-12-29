'use client';

import { useCallback } from 'react';
import useSWR from 'swr';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { MainBillingComponent } from './main.billing.component';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import useCookie from 'react-use-cookie';
export const BillingComponent = () => {
  const fetch = useFetch();
  const { billingCurrency } = useVariables();
  const [saved] = useCookie('billing_currency', billingCurrency);
  const currency = saved === 'USD' ? 'USD' : 'INR';
  const load = useCallback(async (path: string) => {
    return await (await fetch(path)).json();
  }, []);
  const { isLoading: isLoadingTier, data: tiers } = useSWR(
    `/user/subscription/tiers?currency=${currency}`,
    load
  );
  const { isLoading: isLoadingSubscription, data: subscription } = useSWR(
    '/user/subscription',
    load
  );
  if (isLoadingSubscription || isLoadingTier) {
    return <LoadingComponent />;
  }
  return (
    <MainBillingComponent sub={subscription?.subscription} planPrices={tiers} />
  );
};
