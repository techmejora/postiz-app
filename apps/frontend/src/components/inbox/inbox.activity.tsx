'use client';

import { useCallback, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import dayjs from 'dayjs';

export const InboxActivity = () => {
  const fetch = useFetch();
  const t = useT();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    return (await fetch('/inbox/activity')).json();
  }, []);
  const { data, mutate } = useSWR('inbox-activity', load, {
    revalidateOnFocus: false,
  });
  const teamLoad = useCallback(async () => {
    return (await fetch('/settings/team')).json();
  }, []);
  const team = useSWR('inbox-team', teamLoad, { revalidateOnFocus: false });

  return (
    <div className="ms-card p-[22px] flex flex-col gap-[16px]">
      <div className="text-[22px] font-[700] tracking-[-0.03em]">{t('inbox', 'Inbox')}</div>
      <div className="text-[14px] text-textItemBlur max-w-[760px] leading-[1.55]">
        {t(
          'inbox_honest',
          'These are comment and message events already stored by automations. Sentiment and suggested replies are computed in this app. Facebook and Instagram replies are attempted only with permissions the channel already has, and a failed send is marked not delivered. X and other networks are not contacted.'
        )}
      </div>
      {!data?.items?.length && (
        <div className="rounded-[14px] border border-newTableBorder bg-newBgColor px-[16px] py-[14px] text-[14px] text-textItemBlur flex flex-col gap-[12px]">
          <div>
            {t(
              'inbox_empty',
              'No comments or messages yet. Connect a Facebook or Instagram channel, then replies will show up here.'
            )}
          </div>
          <a
            href="/launches"
            className="self-start h-[44px] px-[14px] rounded-[10px] bg-btnPrimary text-white text-[14px] font-[600] flex items-center"
          >
            Connect a channel
          </a>
        </div>
      )}
      <div className="flex flex-col gap-[12px]">
        {(data?.items || []).map(
          (item: {
            id: string;
            platform: string;
            senderName?: string;
            text: string;
            createdAt: string;
            sentiment: string;
            canTryReply: boolean;
            replyNote: string;
            assigneeId?: string;
            notes: { id: string; body: string; authorName?: string }[];
            replies: { id: string; body: string; status: string; reason?: string }[];
          }) => (
            <div
              key={item.id}
              className="bg-newBgColorInner border border-newTableBorder rounded-[12px] p-[16px] flex flex-col gap-[8px]"
            >
              <div className="text-[13px] text-textItemBlur">
                {item.platform} · {item.senderName || t('unknown_sender', 'Unknown')} ·{' '}
                {dayjs(item.createdAt).format('D MMM YYYY HH:mm')} · {item.sentiment}
              </div>
              <div className="text-[14px]">{item.text}</div>
              <div className="text-[12px] text-textItemBlur">{item.replyNote}</div>
              <select
                className="h-[32px] rounded-[8px] border border-newTableBorder bg-newBgColor text-[13px]"
                value={item.assigneeId || ''}
                onChange={async (event) => {
                  await fetch(`/inbox/${item.id}/assign`, {
                    method: 'POST',
                    body: JSON.stringify({ assigneeId: event.target.value }),
                  });
                  mutate();
                }}
              >
                <option value="">{t('unassigned', 'Unassigned')}</option>
                {(team.data?.users || []).map(
                  (member: { user: { id: string; email: string } }) => (
                    <option key={member.user.id} value={member.user.id}>
                      {member.user.email}
                    </option>
                  )
                )}
              </select>
              <div className="flex gap-[8px] flex-wrap">
                <button
                  type="button"
                  className="text-[13px] underline"
                  onClick={async () => {
                    const suggestion = await (
                      await fetch(`/inbox/${item.id}/suggestion`)
                    ).json();
                    setDrafts((current) => ({
                      ...current,
                      [item.id]: suggestion.text || '',
                    }));
                  }}
                >
                  {t('suggest_reply', 'Suggest reply')}
                </button>
              </div>
              {(item.notes || []).map((note) => (
                <div key={note.id} className="text-[13px]">
                  {t('internal_note', 'Note')}: {note.body}
                </div>
              ))}
              {(item.replies || []).map((reply) => (
                <div key={reply.id} className="text-[13px]">
                  {reply.status}: {reply.body}
                  {reply.reason ? ` (${reply.reason})` : ''}
                </div>
              ))}
              <input
                value={notes[item.id] || ''}
                onChange={(event) =>
                  setNotes((current) => ({ ...current, [item.id]: event.target.value }))
                }
                placeholder={t('internal_note', 'Internal note')}
                className="h-[36px] px-[8px] rounded-[8px] border border-newTableBorder bg-newBgColor"
              />
              <button
                type="button"
                className="self-start text-[13px]"
                onClick={async () => {
                  if (!notes[item.id]) return;
                  await fetch(`/inbox/${item.id}/notes`, {
                    method: 'POST',
                    body: JSON.stringify({ body: notes[item.id] }),
                  });
                  setNotes((current) => ({ ...current, [item.id]: '' }));
                  mutate();
                }}
              >
                {t('save_note', 'Save note')}
              </button>
              <textarea
                value={drafts[item.id] || ''}
                onChange={(event) =>
                  setDrafts((current) => ({ ...current, [item.id]: event.target.value }))
                }
                className="min-h-[64px] px-[8px] py-[6px] rounded-[8px] border border-newTableBorder bg-newBgColor"
              />
              <button
                type="button"
                className="self-start h-[32px] px-[12px] rounded-[8px] bg-btnPrimary text-white text-[13px]"
                onClick={async () => {
                  if (!drafts[item.id]) return;
                  await fetch(`/inbox/${item.id}/reply`, {
                    method: 'POST',
                    body: JSON.stringify({ body: drafts[item.id] }),
                  });
                  mutate();
                }}
              >
                {item.canTryReply
                  ? t('try_reply', 'Try reply')
                  : t('save_undelivered', 'Save as not delivered')}
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
};
