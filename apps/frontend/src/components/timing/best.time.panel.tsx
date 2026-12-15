'use client';

import { useCallback } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

const hourLabel = (hour: number) => {
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:00 ${suffix}`;
};

export const BestTimePanel = () => {
  const fetch = useFetch();
  const t = useT();
  const offset = -new Date().getTimezoneOffset() / 60;
  const load = useCallback(async () => {
    return (
      await fetch(`/timing/best?timezoneOffsetHours=${offset}`)
    ).json();
  }, [offset]);
  const { data } = useSWR('best-time', load, { revalidateOnFocus: false });

  return (
    <div className="bg-newBgColorInner border border-newTableBorder rounded-[12px] p-[20px] flex flex-col gap-[12px]">
      <div className="text-[18px] font-[600]">
        {t('best_time_to_post', 'Best time to post')}
      </div>
      <div className="text-[14px] text-textItemBlur">{data?.note}</div>
      {!!data?.slots?.length && (
        <div className="flex flex-wrap gap-[8px]">
          {data.slots.map((slot: { day: string; hour: number; posts: number }) => (
            <div
              key={`${slot.day}-${slot.hour}`}
              className="px-[12px] py-[8px] rounded-[8px] bg-sixth border border-fifth text-[14px]"
            >
              {slot.day} {hourLabel(slot.hour)} · {slot.posts}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
