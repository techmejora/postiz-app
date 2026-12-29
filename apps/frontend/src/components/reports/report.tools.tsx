'use client';

import { useCallback, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

const download = async (
  fetch: (url: string, options?: RequestInit) => Promise<Response>,
  format: 'csv' | 'pdf' | 'png' | 'jpg'
) => {
  const response = await fetch(`/reports/export?format=${format}&days=30`);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `mejora-social-report.${format}`;
  link.click();
  URL.revokeObjectURL(url);
};

export const ReportTools = () => {
  const fetch = useFetch();
  const t = useT();
  const toaster = useToaster();
  const [email, setEmail] = useState('');
  const [cadence, setCadence] = useState<'WEEKLY' | 'MONTHLY'>('WEEKLY');
  const load = useCallback(async () => {
    return (await fetch('/reports/schedules')).json();
  }, []);
  const { data, mutate } = useSWR('report-schedules', load, {
    revalidateOnFocus: false,
  });

  const save = useCallback(async () => {
    const response = await fetch('/reports/schedules', {
      method: 'POST',
      body: JSON.stringify({
        email,
        dayOfWeek: 1,
        hourUtc: 4,
        cadence,
        dayOfMonth: 1,
      }),
    });
    if (!response.ok) {
      toaster.show(t('report_schedule_failed', 'Could not save the schedule'), 'warning');
      return;
    }
    setEmail('');
    mutate();
    toaster.show(
      t(
        'report_schedule_saved',
        'Weekly report saved. It sends on Monday 09:30 IST when email is configured and scheduled jobs are running.'
      ),
      'success'
    );
  }, [email, cadence, fetch, mutate, toaster, t]);

  return (
    <div className="ms-card p-[22px] flex flex-col gap-[12px]">
      <div className="text-[18px] font-[700] tracking-[-0.02em]">
        {t('reports', 'Reports')}
      </div>
      <div className="flex flex-wrap gap-[8px]">
        <button
          type="button"
          className="h-[44px] px-[12px] rounded-[8px] bg-btnPrimary text-white text-[14px] whitespace-nowrap"
          onClick={() => download(fetch, 'csv')}
        >
          {t('export_csv', 'Export CSV')}
        </button>
        <button
          type="button"
          className="h-[44px] px-[12px] rounded-[8px] border border-newTableBorder text-[14px] whitespace-nowrap"
          onClick={() => download(fetch, 'pdf')}
        >
          {t('export_pdf', 'Export PDF')}
        </button>
        <button
          type="button"
          className="h-[44px] px-[12px] rounded-[8px] border border-newTableBorder text-[14px] whitespace-nowrap"
          onClick={() => download(fetch, 'png')}
        >
          PNG
        </button>
        <button
          type="button"
          className="h-[44px] px-[12px] rounded-[8px] border border-newTableBorder text-[14px] whitespace-nowrap"
          onClick={() => download(fetch, 'jpg')}
        >
          JPG
        </button>
      </div>
      <div className="text-[14px] text-textItemBlur">
        {data?.emailConfigured
          ? t('report_email_ready', 'Email sending is configured.')
          : t(
              'report_email_inactive',
              'Email sending stays inactive until EMAIL_PROVIDER is configured. The schedule is still saved.'
            )}
      </div>
      <div className="flex gap-[8px] flex-wrap">
        <select
          value={cadence}
          onChange={(event) =>
            setCadence(event.target.value as 'WEEKLY' | 'MONTHLY')
          }
          className="h-[36px] px-[12px] rounded-[8px] bg-newBgColor border border-newTableBorder text-[14px]"
        >
          <option value="WEEKLY">{t('weekly', 'Weekly')}</option>
          <option value="MONTHLY">{t('monthly', 'Monthly')}</option>
        </select>
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t('report_email', 'Report email')}
          className="h-[36px] px-[12px] rounded-[8px] bg-newBgColor border border-newTableBorder text-[14px] flex-1 min-w-[220px]"
        />
        <button
          type="button"
          className="h-[36px] px-[12px] rounded-[8px] bg-btnPrimary text-white text-[14px]"
          onClick={save}
        >
          {t('schedule_weekly_report', 'Schedule weekly email')}
        </button>
      </div>
      <div className="flex flex-col gap-[6px]">
        {(data?.schedules || []).map(
          (schedule: { id: string; email: string; cadence?: string; dayOfWeek: number; hourUtc: number; lastError?: string }) => (
            <div key={schedule.id} className="text-[14px] flex items-center gap-[8px]">
              <span>
                {schedule.email} · {schedule.cadence || 'WEEKLY'} · {schedule.hourUtc}:00 UTC
                {schedule.lastError ? ` · ${schedule.lastError}` : ''}
              </span>
              <button
                type="button"
                className="text-[#FF3F3F]"
                onClick={async () => {
                  await fetch(`/reports/schedules/${schedule.id}`, { method: 'DELETE' });
                  mutate();
                }}
              >
                {t('remove', 'Remove')}
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
};
