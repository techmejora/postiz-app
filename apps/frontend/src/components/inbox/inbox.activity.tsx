'use client';

import { useCallback } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import dayjs from 'dayjs';

export const InboxActivity = () => {
  const fetch = useFetch();
  const t = useT();
  const load = useCallback(async () => {
    return (await fetch('/inbox/activity')).json();
  }, []);
  const { data } = useSWR('inbox-activity', load, { revalidateOnFocus: false });

  return (
    <div className="flex flex-col gap-[16px]">
      <div className="text-[20px] font-[600]">
        {t('comment_activity', 'Comment activity')}
      </div>
      <div className="text-[14px] text-textItemBlur max-w-[720px]">
        {t(
          'inbox_real_only',
          'This list is comment and message activity Mejora Social has already stored from automations. It is not a live inbox. A live inbox needs extra permissions from Meta and X. See docs/social-inbox.md.'
        )}
      </div>
      {!data?.items?.length && (
        <div className="text-[14px]">
          {t(
            'inbox_empty',
            'No stored comment activity yet. Connect Facebook or Instagram with comment permissions and run an automation to see events here.'
          )}
        </div>
      )}
      <div className="flex flex-col gap-[8px]">
        {(data?.items || []).map(
          (item: {
            id: string;
            platform: string;
            senderName?: string;
            text: string;
            status: string;
            createdAt: string;
          }) => (
            <div
              key={item.id}
              className="bg-newBgColorInner border border-newTableBorder rounded-[12px] p-[16px] flex flex-col gap-[4px]"
            >
              <div className="text-[13px] text-textItemBlur">
                {item.platform} · {item.senderName || t('unknown_sender', 'Unknown')} ·{' '}
                {dayjs(item.createdAt).format('D MMM YYYY HH:mm')} · {item.status}
              </div>
              <div className="text-[14px]">{item.text}</div>
            </div>
          )
        )}
      </div>
    </div>
  );
};
