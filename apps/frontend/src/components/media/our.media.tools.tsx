'use client';

import { useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

export const OurMediaTools = () => {
  const t = useT();
  const fetch = useFetch();
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState('');

  return (
    <div className="bg-newBgColorInner border border-newTableBorder rounded-[12px] p-[16px] m-[20px] mb-0 flex flex-col gap-[8px]">
      <div className="text-[16px] font-[600]">
        {t('our_media_library', 'Our media library')}
      </div>
      <div className="text-[13px] text-textItemBlur">
        {t(
          'our_media_library_description',
          'Upload from this computer, import a public https file, or make a simple Mejora Social graphic. This is not Canva, Google Drive, OneDrive, or Freepik.'
        )}
      </div>
      <div className="flex gap-[8px] flex-wrap">
        <input
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://"
          className="h-[36px] px-[8px] rounded-[8px] border border-newTableBorder bg-newBgColor flex-1 min-w-[220px]"
        />
        <button
          type="button"
          className="h-[36px] px-[12px] rounded-[8px] bg-btnPrimary text-white text-[13px]"
          onClick={async () => {
            const response = await fetch('/media/import-url', {
              method: 'POST',
              body: JSON.stringify({ url }),
            });
            setMessage(
              response.ok
                ? t('imported', 'Imported into our library')
                : t('import_failed', 'That URL could not be imported')
            );
          }}
        >
          {t('import_url', 'Import URL')}
        </button>
        <button
          type="button"
          className="h-[36px] px-[12px] rounded-[8px] border border-newTableBorder text-[13px]"
          onClick={async () => {
            const response = await fetch('/media/suggestions', { method: 'POST' });
            setMessage(
              response.ok
                ? t('graphic_saved', 'A local graphic was saved in the library')
                : t('graphic_failed', 'Could not make a graphic')
            );
          }}
        >
          {t('local_graphic', 'Local graphic')}
        </button>
      </div>
      <label className="text-[13px]">
        {t(
          'video_frame',
          'Video frame (needs ffmpeg on this machine). Otherwise upload a PNG or JPEG thumbnail with the uploader.'
        )}
        <input
          type="file"
          accept="video/*"
          className="block mt-[6px] text-[16px] file:h-[44px] file:px-[12px] file:rounded-[8px] file:border file:border-newBorder file:bg-btnSimple"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const body = new FormData();
            body.append('file', file);
            body.append('seconds', '1');
            const response = await fetch('/media/video-frame', {
              method: 'POST',
              body,
            });
            setMessage(
              response.ok
                ? t('frame_saved', 'A frame was saved')
                : t(
                    'frame_failed',
                    'ffmpeg is not available or the video could not be read. Upload a PNG or JPEG thumbnail instead.'
                  )
            );
          }}
        />
      </label>
      {message && <div className="text-[13px]">{message}</div>}
    </div>
  );
};
