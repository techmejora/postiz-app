'use client';

import clsx from 'clsx';
import { Button } from '@gitroom/react/form/button';

export type PublicPlan = {
  name: string;
  label: string;
  currency: 'INR' | 'USD';
  month_price: number;
  channels: number;
};

const FEATURES: Record<string, string[]> = {
  STANDARD: ['7 channels', '1 user', 'Calendar and scheduling', 'Analytics'],
  TEAM: [
    '15 channels',
    '3 users',
    'Approval workflows',
    'Inbox and saved replies',
  ],
  PRO: [
    '40 channels',
    '10 users',
    'Approval workflows',
    'Inbox and saved replies',
    'Priority support',
  ],
};

export function formatPlanPrice(amount: number, currency: 'INR' | 'USD') {
  const formatted = amount.toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US');
  return currency === 'INR' ? `₹${formatted}` : `$${formatted}`;
}

export const PlanCards = ({
  plans,
  currency,
  selected,
  onSelect,
  actionLabel,
  onAction,
  loading,
}: {
  plans: PublicPlan[];
  currency: 'INR' | 'USD';
  selected?: string;
  onSelect?: (name: string) => void;
  actionLabel?: string;
  onAction?: (name: string) => void;
  loading?: string | null;
}) => {
  return (
    <div className="grid grid-cols-3 gap-[16px] tablet:grid-cols-1">
      {plans.map((plan) => (
        <div
          key={plan.name}
          onClick={() => onSelect?.(plan.name)}
          className={clsx(
            'rounded-[20px] border bg-newBgColorInner p-[24px] flex flex-col gap-[16px] shadow-previewShadow',
            selected === plan.name
              ? 'border-[#612bd3]'
              : 'border-newBorder',
            onSelect && 'cursor-pointer'
          )}
        >
          <div className="text-[20px] font-[700]">{plan.label}</div>
          <div>
            <span className="text-[40px] font-[700] tracking-[-0.03em]">
              {formatPlanPrice(plan.month_price, currency)}
            </span>
            <span className="text-textItemBlur"> / month</span>
          </div>
          <ul className="flex flex-col gap-[8px] text-[14px] text-newTextColor">
            {(FEATURES[plan.name] || [`${plan.channels} channels`]).map(
              (feature) => (
                <li key={feature}>{feature}</li>
              )
            )}
          </ul>
          {onAction && (
            <Button
              loading={loading === plan.name}
              onClick={(event) => {
                event.stopPropagation();
                onAction(plan.name);
              }}
            >
              {actionLabel || 'Choose plan'}
            </Button>
          )}
        </div>
      ))}
    </div>
  );
};
