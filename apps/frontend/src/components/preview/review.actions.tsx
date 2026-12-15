'use client';

import { useState } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

export const ReviewActions = ({
  token,
  backendUrl,
  status,
}: {
  token: string;
  backendUrl: string;
  status: string;
}) => {
  const t = useT();
  const [current, setCurrent] = useState(status);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const send = async (decision: 'approve' | 'reject') => {
    setError('');
    const response = await fetch(`${backendUrl}/public/review/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, note }),
    });
    if (!response.ok) {
      setError(t('review_failed', 'Could not save this review'));
      return;
    }
    const body = await response.json();
    setCurrent(body.approvalStatus || decision);
  };

  if (current && current !== 'PENDING') {
    return (
      <div className="text-[16px] font-[600]">
        {current === 'APPROVED'
          ? t('review_approved', 'Approved. This post can publish.')
          : t('review_rejected', 'Rejected. This post will stay a draft.')}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[12px] max-w-[520px]">
      <textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder={t('review_note', 'Note for the team (optional)')}
        className="min-h-[80px] rounded-[8px] border border-newTableBorder bg-newBgColorInner p-[12px] text-[14px]"
      />
      <div className="flex gap-[8px]">
        <button
          type="button"
          className="h-[40px] px-[16px] rounded-[8px] bg-btnPrimary text-white"
          onClick={() => send('approve')}
        >
          {t('approve', 'Approve')}
        </button>
        <button
          type="button"
          className="h-[40px] px-[16px] rounded-[8px] bg-[#FF3F3F] text-white"
          onClick={() => send('reject')}
        >
          {t('reject', 'Reject')}
        </button>
      </div>
      {error && <div className="text-[14px] text-[#FF3F3F]">{error}</div>}
    </div>
  );
};
