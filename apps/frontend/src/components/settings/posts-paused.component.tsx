'use client';

import React, { useCallback } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

export const usePostsPaused = () => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return (await fetch('/settings/posts-paused')).json();
  }, []);
  return useSWR<{ postsPaused: boolean }>('posts-paused', load, {
    revalidateOnFocus: false,
  });
};

const PostsPausedComponent = () => {
  const t = useT();
  const fetch = useFetch();
  const toaster = useToaster();
  const { data, isLoading, mutate } = usePostsPaused();

  const toggle = useCallback(async () => {
    const next = !data?.postsPaused;
    await fetch('/settings/posts-paused', {
      method: 'POST',
      body: JSON.stringify({ postsPaused: next }),
    });
    mutate({ postsPaused: next });
    toaster.show(
      next
        ? t('posts_paused_on', 'Scheduled posts are paused')
        : t('posts_paused_off', 'Scheduled posts will publish again'),
      'success'
    );
  }, [data, fetch, mutate, toaster, t]);

  if (isLoading) {
    return null;
  }

  return (
    <div className="my-[16px] bg-sixth border-fifth border rounded-[4px] p-[24px] flex flex-col gap-[12px]">
      <div className="text-[16px] font-[600]">
        {t('pause_scheduled_posts', 'Pause scheduled posts')}
      </div>
      <div className="text-[14px] text-textItemBlur">
        {t(
          'pause_scheduled_posts_description',
          'Hold every queued post for this organization. Posts already being published will finish. Resume to publish them again.'
        )}
      </div>
      <button
        type="button"
        onClick={toggle}
        className="self-start h-[40px] px-[16px] rounded-[8px] bg-btnPrimary text-white text-[14px] font-[600]"
      >
        {data?.postsPaused
          ? t('resume_scheduled_posts', 'Resume scheduled posts')
          : t('pause_all_posts', 'Pause all scheduled posts')}
      </button>
      {data?.postsPaused && (
        <div className="text-[14px] text-[#FFAC30]">
          {t('posts_are_paused', 'Scheduled publishing is paused.')}
        </div>
      )}
    </div>
  );
};

export default PostsPausedComponent;
