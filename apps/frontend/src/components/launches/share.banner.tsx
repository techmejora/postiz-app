'use client';

import { useSearchParams } from 'next/navigation';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

export const ShareBanner = () => {
  const params = useSearchParams();
  const t = useT();
  const shareUrl = params.get('shareUrl');
  const shareTitle = params.get('shareTitle');
  if (!shareUrl && !shareTitle) {
    return null;
  }
  return (
    <div className="m-[12px] rounded-[12px] border border-newTableBorder bg-newBgColorInner p-[12px] text-[14px]">
      <div className="font-[600]">
        {t('extension_share', 'From the Mejora Social extension')}
      </div>
      <div>{shareTitle}</div>
      <div className="break-all text-textItemBlur">{shareUrl}</div>
    </div>
  );
};
