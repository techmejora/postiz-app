'use client';

import { useCallback, useEffect, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { SaasPaywall } from '@gitroom/frontend/components/billing/saas.paywall.component';

export const SaasBillingComponent = () => {
  const fetch = useFetch();
  const user = useUser();
  const [currency, setCurrency] = useState<'INR' | 'USD'>('USD');
  const [plans, setPlans] = useState<any[]>([]);
  const [currencyReady, setCurrencyReady] = useState(false);
  const loadInvoices = useCallback(async () => {
    return (await fetch('/billing/invoices')).json();
  }, [fetch]);
  const { data: invoices } = useSWR('billing-invoices', loadInvoices);
  const loadSub = useCallback(async () => {
    return (await fetch('/billing')).json();
  }, [fetch]);
  const { data: billing, mutate } = useSWR('billing-current', loadSub);

  useEffect(() => {
    fetch('/public/saas/pricing')
      .then((response) => response.json())
      .then((data) => {
        setCurrency(data.currency === 'INR' ? 'INR' : 'USD');
        setPlans(data.plans || []);
        setCurrencyReady(true);
      });
  }, [fetch]);

  useEffect(() => {
    if (!currencyReady) {
      return;
    }
    fetch(`/public/saas/pricing?currency=${currency}`)
      .then((response) => response.json())
      .then((data) => setPlans(data.plans || []));
  }, [currency, currencyReady, fetch]);

  if (user?.tier?.current === 'FREE') {
    return <SaasPaywall />;
  }

  const current = billing?.subscription?.subscriptionTier || user?.tier?.current;
  const complimentary = !!(user as { complimentary?: boolean })?.complimentary;

  const changePlan = async (plan: string) => {
    const response = await fetch('/billing/subscribe', {
      method: 'POST',
      body: JSON.stringify({ period: 'MONTHLY', billing: plan, currency }),
    });
    const data = await response.json();
    if (data.url) {
      window.location.href = data.url;
    }
  };

  const cancel = async () => {
    await fetch('/billing/cancel', {
      method: 'POST',
      body: JSON.stringify({ cancel: true }),
    });
    mutate();
  };

  return (
    <div className="flex flex-col gap-[16px]">
      <div className="ms-card p-[22px] flex flex-col gap-[8px]">
        <div className="text-[22px] font-[700]">Billing</div>
        <div className="text-[14px] text-textItemBlur">
          {complimentary
            ? 'This workspace has complimentary access.'
            : `Current plan: ${current || 'None'}`}
        </div>
        {billing?.subscription?.cancelAt && (
          <div className="text-[14px]">Cancellation is scheduled.</div>
        )}
        {!complimentary && (
          <button
            type="button"
            onClick={cancel}
            className="self-start h-[40px] px-[16px] rounded-[12px] bg-btnSimple text-[14px] font-[600]"
          >
            Cancel subscription
          </button>
        )}
      </div>
      {!complimentary && (
        <div className="flex flex-col gap-[12px]">
          <div className="flex gap-[8px]">
            {(['INR', 'USD'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCurrency(item)}
                className={`h-[36px] px-[14px] rounded-[12px] text-[13px] font-[600] ${
                  currency === item ? 'bg-btnPrimary text-white' : 'bg-btnSimple'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-[12px] mobile:grid-cols-1">
            {plans.map((plan) => (
              <div key={plan.name} className="ms-card p-[18px] flex flex-col gap-[8px]">
                <div className="font-[700]">{plan.label}</div>
                <div>
                  {plan.currency === 'INR' ? '₹' : '$'}
                  {Number(plan.month_price).toLocaleString(plan.currency === 'INR' ? 'en-IN' : 'en-US')} / month · {plan.channels} channels
                </div>
                <button
                  type="button"
                  disabled={plan.name === current}
                  onClick={() => changePlan(plan.name)}
                  className="h-[40px] rounded-[12px] bg-btnPrimary text-white text-[14px] font-[600] disabled:opacity-50"
                >
                  {plan.name === current ? 'Current plan' : 'Switch plan'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="ms-card p-[22px] flex flex-col gap-[10px]">
        <div className="text-[18px] font-[700]">Payment history</div>
        {(invoices || []).length === 0 && (
          <div className="text-[14px] text-textItemBlur">No receipts yet.</div>
        )}
        {(invoices || []).map((invoice: any) => (
          <div key={invoice.id} className="text-[14px] flex justify-between gap-[12px]">
            <span>{invoice.number || invoice.id}</span>
            <span>
              {invoice.currency} {(invoice.amount / 100).toFixed(2)} · {invoice.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
