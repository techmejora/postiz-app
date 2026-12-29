'use client';

import { useCallback, useEffect, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { LogoutComponent } from '@gitroom/frontend/components/layout/logout.component';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';

type Plan = {
  name: string;
  label: string;
  currency: 'INR' | 'USD';
  month_price: number;
  channels: number;
};

export const SaasPaywall = () => {
  const fetch = useFetch();
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async (next: 'INR' | 'USD') => {
    const response = await fetch(`/public/saas/pricing?currency=${next}`);
    const data = await response.json();
    setCurrency(data.currency || next);
    setPlans(data.plans || []);
  }, [fetch]);

  useEffect(() => {
    fetch('/public/saas/pricing')
      .then((response) => response.json())
      .then((data) => {
        setCurrency(data.currency || 'INR');
        setPlans(data.plans || []);
      })
      .catch(() => setError('Could not load plans'));
  }, [fetch]);

  const choose = async (plan: Plan) => {
    setLoading(plan.name);
    setError('');
    const response = await fetch('/billing/subscribe', {
      method: 'POST',
      body: JSON.stringify({
        period: 'MONTHLY',
        billing: plan.name,
        currency,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (data.url) {
      window.location.href = data.url;
      return;
    }
    setError(data.message || 'Checkout could not start');
    setLoading('');
  };

  return (
    <div className="min-h-screen bg-newBgColor text-newTextColor p-[24px] mobile:p-[14px]">
      <div className="max-w-[980px] mx-auto flex flex-col gap-[20px]">
        <div className="flex items-center justify-between gap-[12px]">
          <LogoTextComponent />
          <LogoutComponent />
        </div>
        <div>
          <h1 className="text-[32px] font-[700] tracking-[-0.03em]">Choose a plan to start</h1>
          <p className="text-[15px] text-textItemBlur mt-[8px]">
            Mejora Social is a paid workspace. Pick a monthly plan and pay before using the calendar.
          </p>
        </div>
        <div className="flex gap-[8px]">
          {(['INR', 'USD'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => load(item)}
              className={`h-[40px] px-[16px] rounded-[12px] text-[14px] font-[600] ${
                currency === item ? 'bg-btnPrimary text-white' : 'bg-btnSimple text-btnText'
              }`}
            >
              {item === 'INR' ? 'India · INR' : 'International · USD'}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-[16px] mobile:grid-cols-1">
          {plans.map((plan) => (
            <div key={plan.name} className="ms-card p-[22px] flex flex-col gap-[12px]">
              <div className="text-[18px] font-[700]">{plan.label}</div>
              <div className="text-[32px] font-[700]">
                {plan.currency === 'INR' ? '₹' : '$'}
                {Number(plan.month_price).toLocaleString(plan.currency === 'INR' ? 'en-IN' : 'en-US')}
                <span className="text-[14px] font-[500] text-textItemBlur"> / month</span>
              </div>
              <div className="text-[14px] text-textItemBlur">{plan.channels} channels</div>
              <button
                type="button"
                disabled={!!loading}
                onClick={() => choose(plan)}
                className="h-[44px] rounded-[12px] bg-btnPrimary text-white font-[600]"
              >
                {loading === plan.name ? 'Opening checkout…' : 'Pay and start'}
              </button>
            </div>
          ))}
        </div>
        {error && <div className="text-[14px] text-[#b42318]">{error}</div>}
        <PublicFooter />
      </div>
    </div>
  );
};

export const PublicFooter = () => {
  return (
    <div className="text-[12px] text-textItemBlur flex flex-wrap gap-[12px] pt-[8px]">
      <a href="/pricing" className="underline">Pricing</a>
      <a href="/terms" className="underline">Terms</a>
      <a href="/privacy" className="underline">Privacy</a>
      <a href="/refund" className="underline">Refund and cancellation</a>
      <a href="/contact" className="underline">Contact</a>
      <a href="https://github.com/techmejora/postiz-app" className="underline" target="_blank" rel="noreferrer">
        Source code
      </a>
      <span>AGPL-3.0</span>
    </div>
  );
};
