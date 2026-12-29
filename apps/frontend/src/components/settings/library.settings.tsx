'use client';

import { useCallback, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

const useLibrary = (path: string, key: string) => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return (await fetch(path)).json();
  }, [path]);
  return useSWR(key, load, { revalidateOnFocus: false });
};

export const LibrarySettings = () => {
  const t = useT();
  const fetch = useFetch();
  const hashtags = useLibrary('/library/hashtags', 'hashtag-sets');
  const replies = useLibrary('/library/replies', 'saved-replies');
  const [hashtagName, setHashtagName] = useState('');
  const [hashtagTags, setHashtagTags] = useState('');
  const [replyTitle, setReplyTitle] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [otpauth, setOtpauth] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [totpMessage, setTotpMessage] = useState('');

  return (
    <div className="flex flex-col gap-[16px]">
      <div className="my-[16px] bg-sixth border-fifth border rounded-[4px] p-[24px] flex flex-col gap-[12px]">
        <div className="text-[16px] font-[600]">
          {t('hashtag_manager', 'Hashtag manager')}
        </div>
        <div className="text-[14px] text-textItemBlur">
          {t(
            'hashtag_manager_description',
            'Save hashtag sets and insert them while writing a post.'
          )}
        </div>
        <input
          value={hashtagName}
          onChange={(event) => setHashtagName(event.target.value)}
          placeholder={t('set_name', 'Set name')}
          className="h-[36px] px-[12px] rounded-[8px] bg-newBgColor border border-newTableBorder"
        />
        <input
          value={hashtagTags}
          onChange={(event) => setHashtagTags(event.target.value)}
          placeholder="#launch #social"
          className="h-[36px] px-[12px] rounded-[8px] bg-newBgColor border border-newTableBorder"
        />
        <button
          type="button"
          className="self-start h-[36px] px-[12px] rounded-[8px] bg-btnPrimary text-white text-[14px]"
          onClick={async () => {
            if (!hashtagName.trim() || !hashtagTags.trim()) return;
            await fetch('/library/hashtags', {
              method: 'POST',
              body: JSON.stringify({ name: hashtagName, tags: hashtagTags }),
            });
            setHashtagName('');
            setHashtagTags('');
            hashtags.mutate();
          }}
        >
          {t('save_hashtags', 'Save hashtags')}
        </button>
        {(hashtags.data || []).map((item: { id: string; name: string; tags: string }) => (
          <div key={item.id} className="text-[14px] flex justify-between gap-[8px]">
            <span>
              {item.name}: {item.tags}
            </span>
            <button
              type="button"
              className="text-[#FF3F3F]"
              onClick={async () => {
                await fetch(`/library/hashtags/${item.id}`, { method: 'DELETE' });
                hashtags.mutate();
              }}
            >
              {t('delete', 'Delete')}
            </button>
          </div>
        ))}
      </div>
      <div className="bg-sixth border-fifth border rounded-[4px] p-[24px] flex flex-col gap-[12px]">
        <div className="text-[16px] font-[600]">
          {t('saved_replies', 'Saved replies')}
        </div>
        <div className="text-[14px] text-textItemBlur">
          {t(
            'saved_replies_description',
            'Reusable text for posts and comments. These are not live inbox replies.'
          )}
        </div>
        <input
          value={replyTitle}
          onChange={(event) => setReplyTitle(event.target.value)}
          placeholder={t('title', 'Title')}
          className="h-[36px] px-[12px] rounded-[8px] bg-newBgColor border border-newTableBorder"
        />
        <textarea
          value={replyBody}
          onChange={(event) => setReplyBody(event.target.value)}
          className="min-h-[80px] px-[12px] py-[8px] rounded-[8px] bg-newBgColor border border-newTableBorder"
        />
        <button
          type="button"
          className="self-start h-[36px] px-[12px] rounded-[8px] bg-btnPrimary text-white text-[14px]"
          onClick={async () => {
            if (!replyTitle.trim() || !replyBody.trim()) return;
            await fetch('/library/replies', {
              method: 'POST',
              body: JSON.stringify({ title: replyTitle, body: replyBody }),
            });
            setReplyTitle('');
            setReplyBody('');
            replies.mutate();
          }}
        >
          {t('save_reply', 'Save reply')}
        </button>
        {(replies.data || []).map((item: { id: string; title: string; body: string }) => (
          <div key={item.id} className="text-[14px] flex justify-between gap-[8px]">
            <span>
              {item.title}: {item.body}
            </span>
            <button
              type="button"
              className="text-[#FF3F3F]"
              onClick={async () => {
                await fetch(`/library/replies/${item.id}`, { method: 'DELETE' });
                replies.mutate();
              }}
            >
              {t('delete', 'Delete')}
            </button>
          </div>
        ))}
      </div>
      <div className="bg-sixth border-fifth border rounded-[4px] p-[24px] flex flex-col gap-[12px]">
        <div className="text-[16px] font-[600]">
          {t('two_factor', 'Two-factor authentication')}
        </div>
        <div className="text-[14px] text-textItemBlur">
          {t(
            'two_factor_description',
            'Optional authenticator-app code. No SMS provider is used. Leave it off and sign-in stays unchanged.'
          )}
        </div>
        <button
          type="button"
          className="self-start h-[36px] px-[12px] rounded-[8px] border border-newTableBorder text-[14px]"
          onClick={async () => {
            const response = await fetch('/user/2fa/setup', { method: 'POST' });
            const setup = await response.json().catch(() => ({}));
            if (!response.ok) {
              setTotpMessage(
                setup.message ||
                  'Disable two-factor authentication with a current code before setting it up again'
              );
              return;
            }
            setOtpauth(setup.otpauth || '');
            setSecret(setup.secret || '');
          }}
        >
          {t('start_2fa', 'Set up authenticator')}
        </button>
        {secret && (
          <div className="text-[13px] break-all">
            {t('authenticator_secret', 'Secret')}: {secret}
            <div>{otpauth}</div>
          </div>
        )}
        <input
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder={t('authenticator_code', '6-digit code')}
          className="h-[36px] px-[12px] rounded-[8px] bg-newBgColor border border-newTableBorder"
        />
        <div className="flex gap-[8px]">
          <button
            type="button"
            className="h-[36px] px-[12px] rounded-[8px] bg-btnPrimary text-white text-[14px]"
            onClick={async () => {
              const response = await fetch('/user/2fa/enable', {
                method: 'POST',
                body: JSON.stringify({ code }),
              });
              setTotpMessage(
                response.ok
                  ? t('two_factor_on', 'Two-factor authentication is on')
                  : t('two_factor_failed', 'That code was not accepted')
              );
            }}
          >
            {t('enable', 'Enable')}
          </button>
          <button
            type="button"
            className="h-[36px] px-[12px] rounded-[8px] border border-newTableBorder text-[14px]"
            onClick={async () => {
              const response = await fetch('/user/2fa/disable', {
                method: 'POST',
                body: JSON.stringify({ code }),
              });
              setTotpMessage(
                response.ok
                  ? t('two_factor_off', 'Two-factor authentication is off')
                  : t('two_factor_failed', 'That code was not accepted')
              );
            }}
          >
            {t('disable', 'Disable')}
          </button>
        </div>
        {totpMessage && <div className="text-[14px]">{totpMessage}</div>}
      </div>
    </div>
  );
};
