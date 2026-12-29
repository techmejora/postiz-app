import { getT } from '@gitroom/react/translation/get.translation.service.backend';

export const dynamic = 'force-dynamic';
import { ReactNode } from 'react';
import loadDynamic from 'next/dynamic';
import { AttributionComponent } from '@gitroom/frontend/components/auth/attribution.component';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
import { MantineWrapper } from '@gitroom/react/helpers/mantine.wrapper';
import { Toaster } from '@gitroom/react/toaster/toaster';
const ReturnUrlComponent = loadDynamic(() => import('./return.url.component'));
const ModeComponent = loadDynamic(
  () => import('@gitroom/frontend/components/layout/mode.component')
);

const highlights = [
  {
    title: 'One calendar for every channel',
    detail: 'Schedule posts to every channel from one calendar.',
  },
  {
    title: 'Client approval links',
    detail: 'Send a review link before posts go out.',
  },
  {
    title: 'Captions and best times',
    detail: 'AI caption help and best-time-to-post suggestions.',
  },
  {
    title: 'Analytics and reports',
    detail: 'See results and export reports as CSV or PDF.',
  },
  {
    title: 'Team workspaces',
    detail: 'Shared workspaces so an agency team can manage client channels together.',
  },
];

function FeatureHighlights({ tone }: { tone: 'panel' | 'card' }) {
  const panel = tone === 'panel';
  return (
    <ul className="grid grid-cols-1 gap-[12px] w-full max-w-[640px]">
      {highlights.map((item) => (
        <li
          key={item.title}
          className={
            panel
              ? 'rounded-[16px] border border-white/15 bg-white/10 px-[18px] py-[14px]'
              : 'rounded-[14px] border border-newBorder bg-newBgColor px-[14px] py-[12px]'
          }
        >
          <div
            className={
              panel
                ? 'text-[15px] font-[700] text-white'
                : 'text-[14px] font-[700] text-newTextColor'
            }
          >
            {item.title}
          </div>
          <div
            className={
              panel
                ? 'text-[13px] text-white/80 mt-[4px]'
                : 'text-[13px] text-textItemBlur mt-[2px]'
            }
          >
            {item.detail}
          </div>
        </li>
      ))}
    </ul>
  );
}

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
            <div className="lg:hidden pt-[8px]">
              <FeatureHighlights tone="card" />
            </div>
            <div className="text-[12px] text-textItemBlur flex flex-wrap gap-[8px]">
              <a href="/pricing" className="underline">
                Pricing
              </a>
              <a href="/terms" className="underline">
                Terms
              </a>
              <a href="/privacy" className="underline">
                Privacy
              </a>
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
        <div className="flex-1 pt-[48px] pb-[32px] px-[28px] hidden lg:flex flex-col items-center rounded-[22px] overflow-y-auto relative bg-[linear-gradient(160deg,#612bd3_0%,#3d1a8a_55%,#1c162e_100%)] text-white">
          <div className="text-center text-[34px] leading-[1.15] font-[700] tracking-[-0.03em] max-w-[640px]">
            Plan, publish, and review
            <br />
            every channel from one calm calendar
          </div>
          <div className="text-center text-[15px] text-white/80 mt-[14px] mb-[28px] max-w-[520px]">
            Mejora Social keeps scheduling, approvals, and reports in one place.
          </div>
          <FeatureHighlights tone="panel" />
        </div>
      </div>
    </MantineWrapper>
  );
}
