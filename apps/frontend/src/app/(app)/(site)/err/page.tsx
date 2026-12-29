import { Metadata } from 'next';
import { getT } from '@gitroom/react/translation/get.translation.service.backend';
export const metadata: Metadata = {
  title: 'Error',
  description: '',
};
export default async function Page() {
  const t = await getT();
  return (
    <div className="flex-1 flex items-center justify-center p-[24px]">
      <div className="ms-card max-w-[480px] w-full p-[28px] flex flex-col gap-[10px]">
        <div className="text-[22px] font-[700] tracking-[-0.03em]">
          Something went wrong
        </div>
        <div className="text-[14px] text-textItemBlur leading-[1.5]">
          {t(
            'we_are_experiencing_some_difficulty_try_to_refresh_the_page',
            'We are experiencing some difficulty, try to refresh the page'
          )}
        </div>
      </div>
    </div>
  );
}
