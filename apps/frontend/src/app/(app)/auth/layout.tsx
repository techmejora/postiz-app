import { getT } from '@gitroom/react/translation/get.translation.service.backend';

export const dynamic = 'force-dynamic';
import { ReactNode } from 'react';
import loadDynamic from 'next/dynamic';
import { TestimonialComponent } from '@gitroom/frontend/components/auth/testimonial.component';
import { AttributionComponent } from '@gitroom/frontend/components/auth/attribution.component';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
import { MantineWrapper } from '@gitroom/react/helpers/mantine.wrapper';
import { Toaster } from '@gitroom/react/toaster/toaster';
const ReturnUrlComponent = loadDynamic(() => import('./return.url.component'));
const ModeComponent = loadDynamic(
  () => import('@gitroom/frontend/components/layout/mode.component')
);
export default async function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const t = await getT();

  return (
    <MantineWrapper>
      <Toaster />
      <div className="bg-newBgColor flex flex-1 p-[16px] gap-[16px] min-h-screen w-screen text-newTextColor mobile:p-[10px]">
        {/*<style>{`html, body {overflow-x: hidden;}`}</style>*/}
        <ReturnUrlComponent />
        <AttributionComponent />
        <div className="flex flex-col py-[40px] px-[28px] flex-1 lg:w-[520px] lg:flex-none rounded-[22px] border border-newBorder bg-newBgColorInner shadow-previewShadow mobile:px-[16px] mobile:py-[28px]">
          <div className="w-full max-w-[420px] mx-auto justify-center gap-[20px] h-full flex flex-col">
            <div className="flex items-start justify-between gap-[12px]">
              <LogoTextComponent />
              <div className="text-textItemBlur hover:text-newTextColor pt-[8px]">
                <ModeComponent />
              </div>
            </div>
            <div className="flex">{children}</div>
            <div className="text-[12px] text-textItemBlur">
              <a
                href="https://github.com/techmejora/postiz-app"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {t('source_code', 'Source code')}
              </a>
              <span> · AGPL-3.0</span>
            </div>
          </div>
        </div>
        <div className="flex-1 pt-[56px] px-[28px] hidden lg:flex flex-col items-center rounded-[22px] overflow-hidden relative bg-[linear-gradient(160deg,#612bd3_0%,#3d1a8a_55%,#1c162e_100%)] text-white">
          <div className="text-center text-[34px] leading-[1.15] font-[700] tracking-[-0.03em] max-w-[640px]">
            Plan, publish, and review
            <br />
            every channel from one calm calendar
          </div>
          <div className="text-center text-[15px] text-white/80 mt-[14px] max-w-[520px]">
            Mejora Social keeps scheduling, approvals, and reports in one place.
          </div>
          <TestimonialComponent />
        </div>
      </div>
    </MantineWrapper>
  );
}
