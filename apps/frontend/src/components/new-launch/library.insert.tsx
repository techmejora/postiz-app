'use client';

import { useCallback } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

export const LibraryInsert = () => {
  const t = useT();
  const fetch = useFetch();
  const global = useLaunchStore((state) => state.global);
  const setGlobalValueText = useLaunchStore((state) => state.setGlobalValueText);
  const loadHashtags = useCallback(async () => {
    return (await fetch('/library/hashtags')).json();
  }, []);
  const loadReplies = useCallback(async () => {
    return (await fetch('/library/replies')).json();
  }, []);
  const hashtags = useSWR('composer-hashtags', loadHashtags, {
    revalidateOnFocus: false,
  });
  const replies = useSWR('composer-replies', loadReplies, {
    revalidateOnFocus: false,
  });

  const append = (text: string) => {
    const current = global?.[0]?.content || '';
    const next = current ? `${current}\n${text}` : text;
    setGlobalValueText(0, next);
  };

  if (!hashtags.data?.length && !replies.data?.length) {
    return null;
  }

  return (
    <div className="flex gap-[8px]">
      {!!hashtags.data?.length && (
        <select
          className="h-[40px] rounded-[8px] bg-newBgColorInner border border-newTableBorder px-[8px] text-[14px]"
          value=""
          onChange={(event) => {
            const found = hashtags.data.find(
              (item: { id: string; tags: string }) => item.id === event.target.value
            );
            if (found) {
              append(found.tags);
            }
          }}
        >
          <option value="">{t('insert_hashtags', 'Hashtags')}</option>
          {hashtags.data.map((item: { id: string; name: string }) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      )}
      {!!replies.data?.length && (
        <select
          className="h-[40px] rounded-[8px] bg-newBgColorInner border border-newTableBorder px-[8px] text-[14px]"
          value=""
          onChange={(event) => {
            const found = replies.data.find(
              (item: { id: string; body: string }) => item.id === event.target.value
            );
            if (found) {
              append(found.body);
            }
          }}
        >
          <option value="">{t('insert_saved_reply', 'Saved reply')}</option>
          {replies.data.map((item: { id: string; title: string }) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      )}
    </div>
  );
};
