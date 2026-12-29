'use client';

import { useCallback, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';

export const useCampaigns = () => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return (await fetch('/campaigns')).json();
  }, []);
  return useSWR('campaigns', load, { revalidateOnFocus: false });
};

export const CampaignsComponent = () => {
  const t = useT();
  const fetch = useFetch();
  const toaster = useToaster();
  const { data, mutate } = useCampaigns();
  const [stats, setStats] = useState<Record<string, string>>({});
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const create = useCallback(async () => {
    if (!name.trim()) {
      return;
    }
    const response = await fetch('/campaigns', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    });
    if (!response.ok) {
      toaster.show(t('campaign_save_failed', 'Could not save the campaign'), 'warning');
      return;
    }
    setName('');
    setDescription('');
    mutate();
  }, [name, description, fetch, mutate, toaster, t]);

  return (
    <div className="flex flex-col gap-[16px]">
      <div className="ms-card p-[22px] flex flex-col gap-[14px]">
      <div className="text-[22px] font-[700] tracking-[-0.03em]">{t('campaigns', 'Campaigns')}</div>
      <div className="text-[14px] text-textItemBlur">
        {t(
          'campaigns_description',
          'Group posts under a campaign. Tags are still available on each post.'
        )}
      </div>
      <div className="flex flex-col gap-[10px] max-w-[480px]">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('campaign_name', 'Campaign name')}
          className="h-[44px] px-[14px] rounded-[12px] bg-newBgColor border border-newTableBorder"
        />
        <input
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder={t('campaign_description', 'Description')}
          className="h-[44px] px-[14px] rounded-[12px] bg-newBgColor border border-newTableBorder"
        />
        <button
          type="button"
          onClick={create}
          className="self-start h-[42px] px-[16px] rounded-[12px] bg-btnPrimary text-white text-[14px] font-[600]"
        >
          {t('create_campaign', 'Create campaign')}
        </button>
      </div>
      </div>
      <div className="flex flex-col gap-[10px]">
        {!data?.length && (
          <div className="ms-card p-[22px] text-[14px] text-textItemBlur">
            {t('campaigns_empty', 'No campaigns yet. Create one to group upcoming posts.')}
          </div>
        )}
        {(data || []).map(
          (campaign: {
            id: string;
            name: string;
            description?: string;
            color: string;
            _count?: { posts: number };
          }) => (
            <div
              key={campaign.id}
              className="flex items-center justify-between gap-[12px] bg-newBgColorInner border border-newTableBorder rounded-[12px] p-[16px]"
            >
              <div className="flex items-center gap-[12px]">
                <span
                  className="w-[12px] h-[12px] rounded-full"
                  style={{ background: campaign.color || '#612BD3' }}
                />
                <div>
                  <div className="font-[600]">{campaign.name}</div>
                  <div className="text-[13px] text-textItemBlur">
                    {campaign.description || ''} · {campaign._count?.posts || 0}{' '}
                    {t('posts', 'posts')}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-[12px]">
                <button
                  type="button"
                  className="text-[14px]"
                  onClick={async () => {
                    const body = await (
                      await fetch(`/campaigns/${campaign.id}/stats`)
                    ).json();
                    setStats((current) => ({
                      ...current,
                      [campaign.id]: `${body.posts || 0} posts`,
                    }));
                  }}
                >
                  {stats[campaign.id] || t('campaign_analytics', 'Analytics')}
                </button>
                <button
                  type="button"
                  className="text-[#FF3F3F] text-[14px]"
                  onClick={async () => {
                    await fetch(`/campaigns/${campaign.id}`, { method: 'DELETE' });
                    mutate();
                  }}
                >
                  {t('delete', 'Delete')}
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};
