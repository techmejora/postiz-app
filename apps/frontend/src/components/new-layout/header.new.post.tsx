'use client';

import { useCallback } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { AddEditModal } from '@gitroom/frontend/components/new-launch/add.edit.modal';
import { fromUtc } from '@gitroom/frontend/components/layout/set.timezone';
import { useAddProvider } from '@gitroom/frontend/components/launches/add.provider.component';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { useSWRConfig } from 'swr';

export const HeaderNewPost = () => {
  const fetch = useFetch();
  const modal = useModals();
  const addChannel = useAddProvider();
  const { data } = useIntegrationList();
  const { mutate } = useSWRConfig();

  const open = useCallback(async () => {
    const integrations = Array.isArray(data) ? data : [];
    if (!integrations.length) {
      addChannel();
      return;
    }
    const date = (await (await fetch('/posts/find-slot')).json()).date;
    modal.openModal({
      id: 'add-edit-modal',
      closeOnClickOutside: false,
      removeLayout: true,
      closeOnEscape: false,
      withCloseButton: false,
      askClose: true,
      fullScreen: true,
      classNames: {
        modal: 'w-[100%] max-w-[1400px] text-textColor',
      },
      children: (
        <AddEditModal
          allIntegrations={integrations}
          reopenModal={() => undefined}
          mutate={() => {
            mutate(
              (key) =>
                typeof key === 'string' &&
                (key.startsWith('/posts') || key.startsWith('/dashboard/'))
            );
          }}
          integrations={integrations}
          date={fromUtc(date)}
        />
      ),
      size: '80%',
      title: '',
    });
  }, [addChannel, data, fetch, modal, mutate]);

  return (
    <button
      type="button"
      onClick={open}
      className="h-[44px] px-[12px] rounded-[12px] bg-btnPrimary text-white text-[14px] font-[600] whitespace-nowrap"
    >
      <span className="mobile:hidden">+ New Post</span>
      <span className="hidden mobile:inline">New</span>
    </button>
  );
};
