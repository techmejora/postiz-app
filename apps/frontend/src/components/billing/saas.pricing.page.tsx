'use client';

import { useEffect, useState } from 'react';
import { PublicFooter } from '@gitroom/frontend/components/billing/saas.paywall.component';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';

export const SaasPricingPage = ({
  initialCountry = '',
}: {
  initialCountry?: string;
}) => {
  const [currency, setCurrency] = useState<'INR' | 'USD'>(
    initialCountry === 'IN' ? 'INR' : 'USD'
  );
  const [plans, setPlans] = useState<any[]>([]);

  const load = (next?: 'INR' | 'USD') => {
    const params = new URLSearchParams();
    if (next) {
      params.set('currency', next);
    } else if (initialCountry) {
      params.set('country', initialCountry);
    }
    const query = params.toString() ? `?${params.toString()}` : '';
    const backend = process.env.NEXT_PUBLIC_BACKEND_URL || '';
    window
      .fetch(`${backend}/public/saas/pricing${query}`)
      .then((response) => response.json())
      .then((data) => {
        setCurrency(data.currency || next || 'USD');
        setPlans(data.plans || []);
      });
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="min-h-screen bg-newBgColor text-newTextColor p-[24px] mobile:p-[14px]">
      <div className="max-w-[980px] mx-auto flex flex-col gap-[20px]">
        <LogoTextComponent />
        <h1 className="text-[32px] font-[700] tracking-[-0.03em]">Pricing</h1>
        <p className="text-[15px] text-textItemBlur">
          Monthly plans. India is billed in rupees. Everywhere else is billed in US dollars.
        </p>
        <div className="flex gap-[8px]">
          {(['INR', 'USD'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => load(item)}
              className={`h-[40px] px-[16px] rounded-[12px] text-[14px] font-[600] ${
                currency === item ? 'bg-btnPrimary text-white' : 'bg-btnSimple'
              }`}
            >
              {item === 'INR' ? 'India · INR' : 'International · USD'}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-[16px] mobile:grid-cols-1">
          {plans.map((plan) => (
            <div key={plan.name} className="ms-card p-[22px] flex flex-col gap-[10px]">
              <div className="text-[18px] font-[700]">{plan.label}</div>
              <div className="text-[32px] font-[700]">
                {plan.currency === 'INR' ? '₹' : '$'}
                {Number(plan.month_price).toLocaleString(plan.currency === 'INR' ? 'en-IN' : 'en-US')}
                <span className="text-[14px] font-[500] text-textItemBlur"> / month</span>
              </div>
              <div className="text-[14px] text-textItemBlur">{plan.channels} channels</div>
              <a
                href="/auth"
                className="h-[44px] rounded-[12px] bg-btnPrimary text-white font-[600] flex items-center justify-center"
              >
                Start
              </a>
            </div>
          ))}
        </div>
        <PublicFooter />
      </div>
    </div>
  );
};
