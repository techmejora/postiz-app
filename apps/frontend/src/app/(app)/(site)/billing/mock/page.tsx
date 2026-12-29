'use client';

import { useCallback, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { Button } from '@gitroom/react/form/button';

export default function MockBillingPage() {
  const fetch = useFetch();
  const params = useSearchParams();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const tier = params.get('tier') || 'STANDARD';
  const currency = params.get('currency') || 'INR';
  const id = params.get('id') || '';

  const activate = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/billing/mock-activate', {
        method: 'POST',
        body: JSON.stringify({ tier, currency, id }),
      });
      if (!response.ok) {
        throw new Error('Mock payment failed');
      }
      window.location.href = '/launches';
    } catch (err) {
      setError('Mock payment could not be completed.');
      setLoading(false);
    }
  }, [currency, fetch, id, tier]);

  return (
    <div className="flex-1 p-[24px] flex items-center justify-center">
      <div className="max-w-[480px] w-full rounded-[20px] border border-newBorder bg-newBgColorInner p-[24px] flex flex-col gap-[16px]">
        <div className="text-[22px] font-[700]">Razorpay test checkout</div>
        <div className="text-[14px] text-textItemBlur">
          This mock payment activates the {tier} plan in {currency}. Use it when
          RAZORPAY_MOCK is enabled.
        </div>
        {!!error && <div className="text-red-500 text-[14px]">{error}</div>}
        <Button loading={loading} onClick={activate}>
          Complete test payment
        </Button>
      </div>
    </div>
  );
}
