'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
import { PublicFooter } from '@gitroom/frontend/components/billing/public.footer';
import {
  PlanCards,
  PublicPlan,
} from '@gitroom/frontend/components/billing/plan.cards';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import useCookie from 'react-use-cookie';

const ModeComponent = dynamic(
  () => import('@gitroom/frontend/components/layout/mode.component'),
  { ssr: false }
);

const CHANNELS = [
  { name: 'Facebook', icon: '/icons/platforms/facebook.png' },
  { name: 'Instagram', icon: '/icons/platforms/instagram.png' },
  { name: 'Threads', icon: '/icons/platforms/threads.png' },
  { name: 'X', icon: '/icons/platforms/x.png' },
  { name: 'YouTube', icon: '/icons/platforms/youtube.png' },
  { name: 'LinkedIn', icon: '/icons/platforms/linkedin.png' },
  { name: 'Google Business Profile', icon: '/icons/platforms/gmb.png' },
];

const FEATURES = [
  {
    title: 'One calendar for every channel',
    detail:
      'See the week across Facebook, Instagram, Threads, X, YouTube, LinkedIn, and Google Business Profile without jumping between apps.',
  },
  {
    title: 'Scheduling that stays on time',
    detail:
      'Draft a post, pick the channels, and queue it for the hour you choose. The calendar keeps drafts, scheduled posts, and published work in one view.',
  },
  {
    title: 'Client approval links',
    detail:
      'Send a review link before a post goes out. The client can approve or ask for changes without needing a workspace login.',
  },
  {
    title: 'AI captions and best times',
    detail:
      'Get caption help while you write, and use best-time suggestions drawn from the posting history already in the workspace.',
  },
  {
    title: 'Analytics and reports',
    detail:
      'Check how published posts performed, then export the numbers as CSV or PDF when a client asks for a recap.',
  },
  {
    title: 'Team workspaces',
    detail:
      'Invite the people who manage the same channels. Each workspace keeps its own plan, channels, and billing.',
  },
  {
    title: 'Inbox and saved replies',
    detail:
      'Read comments and messages in one inbox, and reuse saved replies for the questions that come up every week.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Choose a plan and connect channels',
    detail:
      'Create the workspace, pick Essentials, Team, or Agency, then connect the social accounts you publish to.',
  },
  {
    step: '02',
    title: 'Write once and schedule',
    detail:
      'Compose the post, adjust it per channel if needed, and drop it on the calendar for the day and time you want.',
  },
  {
    step: '03',
    title: 'Send it for approval',
    detail:
      'Share a review link when a client or colleague should sign off before anything is published.',
  },
  {
    step: '04',
    title: 'Publish, reply, and report',
    detail:
      'Mejora Social posts on schedule. After that, use the inbox, analytics, and reports to keep the next week on track.',
  },
];

const AUDIENCES = [
  {
    title: 'Agencies',
    detail:
      'Keep each client in a workspace, schedule across their channels, and send approval links before posts go live.',
  },
  {
    title: 'Clinics',
    detail:
      'Plan appointment reminders, clinic updates, and local posts from one calendar, then review what actually published.',
  },
  {
    title: 'Small businesses',
    detail:
      'Stay consistent on the channels customers already use, without hiring a separate tool for every network.',
  },
];

const FALLBACK_PLANS: Record<'INR' | 'USD', PublicPlan[]> = {
  INR: [
    { name: 'STANDARD', label: 'Essentials', currency: 'INR', month_price: 499, channels: 7 },
    { name: 'TEAM', label: 'Team', currency: 'INR', month_price: 999, channels: 15 },
    { name: 'PRO', label: 'Agency', currency: 'INR', month_price: 1999, channels: 40 },
  ],
  USD: [
    { name: 'STANDARD', label: 'Essentials', currency: 'USD', month_price: 7, channels: 7 },
    { name: 'TEAM', label: 'Team', currency: 'USD', month_price: 14, channels: 15 },
    { name: 'PRO', label: 'Agency', currency: 'USD', month_price: 29, channels: 40 },
  ],
};

const FAQS = [
  {
    q: 'Is there a free plan or a trial?',
    a: 'No. Mejora Social is a paid monthly product. You pick a plan and pay before the workspace opens.',
  },
  {
    q: 'Which plans can I buy?',
    a: 'Essentials covers 7 channels, Team covers 15, and Agency covers 40. All three are billed monthly.',
  },
  {
    q: 'Do you charge in INR or USD?',
    a: 'India is billed in INR. Everywhere else is billed in USD. You can switch the currency on this page or on Pricing before checkout.',
  },
  {
    q: 'Can I change or cancel a plan later?',
    a: 'Yes. Upgrade, downgrade, or cancel from Billing. After cancellation, access continues until the end of the paid month.',
  },
  {
    q: 'Which channels can I connect?',
    a: 'Facebook, Instagram, Threads, X, YouTube, LinkedIn, and Google Business Profile.',
  },
  {
    q: 'Can a client approve a post without an account?',
    a: 'Yes. Turn on client approval for a post and send the review link. The client can approve or request changes from that page.',
  },
];

function CalendarPreview() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const posts = [
    { day: 1, label: 'Clinic hours', channel: 'Facebook' },
    { day: 2, label: 'Reel draft', channel: 'Instagram' },
    { day: 3, label: 'Thread', channel: 'Threads' },
    { day: 4, label: 'Short', channel: 'YouTube' },
    { day: 5, label: 'Update', channel: 'LinkedIn' },
  ];

  return (
    <div className="relative">
      <div className="absolute -right-[18px] -top-[18px] h-[180px] w-[180px] rounded-full bg-btnPrimary/20 blur-[2px] mobile:hidden" />
      <div className="relative ms-card p-[18px] overflow-hidden">
        <div className="flex items-center justify-between mb-[14px]">
          <div>
            <div className="text-[13px] text-textItemBlur">This week</div>
            <div className="text-[18px] font-[700]">Publishing calendar</div>
          </div>
          <div className="flex -space-x-[6px]">
            {CHANNELS.slice(0, 4).map((channel) => (
              <img
                key={channel.name}
                src={channel.icon}
                alt=""
                className="w-[28px] h-[28px] rounded-full border border-newBorder bg-newBgColorInner"
              />
            ))}
          </div>
        </div>
        <div className="mobile:hidden">
          <div className="grid grid-cols-7 gap-[6px] mb-[10px]">
            {days.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] text-textItemBlur font-[600]"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-[6px]">
            {days.map((day, index) => {
              const post = posts.find((item) => item.day === index);
              return (
                <div
                  key={day}
                  className="min-h-[92px] rounded-[12px] border border-newBorder bg-newBgColor p-[6px] flex flex-col gap-[6px]"
                >
                  <div className="text-[11px] text-textItemBlur">{index + 8}</div>
                  {post && (
                    <div className="rounded-[8px] bg-boxFocused text-textItemFocused text-[10px] leading-[1.3] px-[6px] py-[5px] font-[600]">
                      {post.label}
                      <div className="font-[500] opacity-80">{post.channel}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="hidden mobile:flex flex-col gap-[8px]">
          {posts.map((post) => (
            <div
              key={post.label}
              className="rounded-[12px] border border-newBorder bg-newBgColor px-[12px] py-[10px] flex items-center justify-between gap-[12px]"
            >
              <div>
                <div className="text-[14px] font-[600]">{post.label}</div>
                <div className="text-[12px] text-textItemBlur">{post.channel}</div>
              </div>
              <div className="text-[12px] text-textItemBlur">
                {days[post.day]}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-[12px] grid grid-cols-2 gap-[8px] mobile:grid-cols-1">
          <div className="rounded-[12px] border border-newBorder px-[12px] py-[10px]">
            <div className="text-[12px] text-textItemBlur">Waiting for review</div>
            <div className="text-[14px] font-[600] mt-[2px]">
              Client approval link ready
            </div>
          </div>
          <div className="rounded-[12px] border border-newBorder px-[12px] py-[10px]">
            <div className="text-[12px] text-textItemBlur">Next step</div>
            <div className="text-[14px] font-[600] mt-[2px]">
              Caption draft for Friday
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const HomePage = () => {
  const { backendUrl, billingCurrency } = useVariables();
  const [saved, setSaved] = useCookie('billing_currency', billingCurrency);
  const currency = (saved === 'USD' ? 'USD' : 'INR') as 'INR' | 'USD';
  const initialCurrency = (billingCurrency === 'USD' ? 'USD' : 'INR') as
    | 'INR'
    | 'USD';
  const [plans, setPlans] = useState<PublicPlan[]>(
    FALLBACK_PLANS[initialCurrency]
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const load = useCallback(async () => {
    try {
      const response = await fetch(
        `${backendUrl}/public/plans?currency=${currency}`
      );
      const data = await response.json();
      setPlans(data.plans?.length ? data.plans : FALLBACK_PLANS[currency]);
    } catch {
      setPlans(FALLBACK_PLANS[currency]);
    }
  }, [backendUrl, currency]);

  useEffect(() => {
    setPlans(FALLBACK_PLANS[currency]);
    load();
  }, [currency, load]);

  const detectedLabel = useMemo(
    () => (currency === 'INR' ? 'India · INR' : 'International · USD'),
    [currency]
  );

  return (
    <div className="min-h-screen bg-newBgColor text-newTextColor">
      <header className="sticky top-0 z-20 border-b border-newBorder bg-newBgColorInner/95 backdrop-blur">
        <div className="max-w-[1120px] mx-auto px-[24px] mobile:px-[16px] py-[12px] flex items-center gap-[16px]">
          <Link
            href="/"
            className="shrink-0 rounded-[12px] dark:bg-white dark:px-[8px] dark:py-[4px]"
          >
            <LogoTextComponent />
          </Link>
          <nav className="flex mobile:hidden items-center gap-[18px] text-[14px] text-textItemBlur ml-[12px]">
            <a href="#features" className="hover:text-newTextColor">
              Features
            </a>
            <a href="#channels" className="hover:text-newTextColor">
              Channels
            </a>
            <a href="#pricing" className="hover:text-newTextColor">
              Pricing
            </a>
            <a href="#faq" className="hover:text-newTextColor">
              FAQ
            </a>
          </nav>
          <div className="flex-1" />
          <div className="flex mobile:hidden items-center gap-[12px]">
            <div className="text-textItemBlur hover:text-newTextColor">
              <ModeComponent />
            </div>
            <Link href="/auth/login" className="text-[14px] font-[600]">
              Sign in
            </Link>
            <Link
              href="/auth"
              className="h-[40px] px-[16px] rounded-[10px] bg-btnPrimary text-white flex items-center text-[14px] font-[600]"
            >
              Get started
            </Link>
          </div>
          <button
            type="button"
            className="hidden mobile:flex h-[40px] px-[12px] rounded-[10px] border border-newBorder text-[14px] font-[600] items-center"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-label="Open menu"
          >
            Menu
          </button>
        </div>
        {menuOpen && (
          <div className="hidden mobile:flex border-t border-newBorder px-[16px] py-[16px] flex-col gap-[12px] bg-newBgColorInner">
            <a href="#features" onClick={() => setMenuOpen(false)}>
              Features
            </a>
            <a href="#channels" onClick={() => setMenuOpen(false)}>
              Channels
            </a>
            <a href="#pricing" onClick={() => setMenuOpen(false)}>
              Pricing
            </a>
            <a href="#faq" onClick={() => setMenuOpen(false)}>
              FAQ
            </a>
            <div className="flex items-center justify-between pt-[4px]">
              <span className="text-[14px] text-textItemBlur">Theme</span>
              <ModeComponent />
            </div>
            <Link
              href="/auth/login"
              className="h-[44px] rounded-[10px] border border-newBorder flex items-center justify-center font-[600]"
            >
              Sign in
            </Link>
            <Link
              href="/auth"
              className="h-[44px] rounded-[10px] bg-btnPrimary text-white flex items-center justify-center font-[600]"
            >
              Get started
            </Link>
          </div>
        )}
      </header>

      <main>
        <section className="max-w-[1120px] mx-auto px-[24px] mobile:px-[16px] py-[56px] mobile:py-[36px] grid grid-cols-2 gap-[40px] items-center mobile:grid-cols-1">
          <div>
            <div className="inline-flex items-center rounded-full bg-boxFocused text-textItemFocused text-[13px] font-[600] px-[12px] py-[6px] mb-[16px]">
              Monthly plans for teams that publish every week
            </div>
            <h1 className="text-[48px] leading-[1.08] font-[700] tracking-[-0.04em] mobile:text-[34px]">
              Plan, approve, and publish every channel from one calendar
            </h1>
            <p className="mt-[16px] text-[17px] leading-[1.6] text-textItemBlur max-w-[520px]">
              Mejora Social is the workspace for agencies, clinics, and small
              businesses that need scheduling, client review, and reports in one
              place.
            </p>
            <div className="mt-[24px] flex flex-wrap gap-[12px]">
              <Link
                href="/auth"
                className="h-[48px] px-[20px] rounded-[12px] bg-btnPrimary text-white flex items-center text-[15px] font-[600]"
              >
                Get started
              </Link>
              <Link
                href="/auth/login"
                className="h-[48px] px-[20px] rounded-[12px] border border-newBorder bg-newBgColorInner flex items-center text-[15px] font-[600]"
              >
                Sign in
              </Link>
            </div>
            <div className="mt-[18px] flex flex-wrap gap-[16px] text-[13px] text-textItemBlur">
              <span>Change plans anytime</span>
              <span>Cancel from Billing</span>
              <span>INR in India, USD elsewhere</span>
            </div>
          </div>
          <CalendarPreview />
        </section>

        <section
          id="channels"
          className="border-y border-newBorder bg-newBgColorInner"
        >
          <div className="max-w-[1120px] mx-auto px-[24px] mobile:px-[16px] py-[40px]">
            <div className="text-center mb-[22px]">
              <h2 className="text-[28px] font-[700] tracking-[-0.03em] mobile:text-[24px]">
                Connect the channels you already publish to
              </h2>
              <p className="text-textItemBlur mt-[8px]">
                Facebook, Instagram, Threads, X, YouTube, LinkedIn, and Google
                Business Profile.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-[12px]">
              {CHANNELS.map((channel) => (
                <div
                  key={channel.name}
                  className="flex items-center gap-[10px] rounded-full border border-newBorder bg-newBgColor px-[14px] py-[10px]"
                >
                  <img
                    src={channel.icon}
                    alt=""
                    className="w-[28px] h-[28px] rounded-full"
                  />
                  <span className="text-[14px] font-[600]">{channel.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="features"
          className="max-w-[1120px] mx-auto px-[24px] mobile:px-[16px] py-[64px] mobile:py-[40px]"
        >
          <div className="max-w-[640px] mb-[28px]">
            <h2 className="text-[32px] font-[700] tracking-[-0.03em] mobile:text-[26px]">
              The work of a publishing week, kept in one workspace
            </h2>
            <p className="text-textItemBlur mt-[10px] text-[16px] leading-[1.6]">
              These are the tools already in Mejora Social: calendar, scheduling,
              approvals, captions, reports, team access, and inbox.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-[16px] mobile:grid-cols-1">
            {FEATURES.map((feature, index) => (
              <article
                key={feature.title}
                className={`ms-card p-[22px] ${
                  index === FEATURES.length - 1 ? 'col-span-2 mobile:col-span-1' : ''
                }`}
              >
                <h3 className="text-[18px] font-[700]">{feature.title}</h3>
                <p className="text-textItemBlur mt-[8px] text-[15px] leading-[1.6]">
                  {feature.detail}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-newBgColorInner border-y border-newBorder">
          <div className="max-w-[1120px] mx-auto px-[24px] mobile:px-[16px] py-[64px] mobile:py-[40px]">
            <h2 className="text-[32px] font-[700] tracking-[-0.03em] mobile:text-[26px] mb-[24px]">
              How a week in Mejora Social works
            </h2>
            <div className="grid grid-cols-4 gap-[14px] mobile:grid-cols-1">
              {STEPS.map((item) => (
                <article key={item.step} className="ms-card p-[20px]">
                  <div className="text-textItemFocused text-[13px] font-[700]">
                    {item.step}
                  </div>
                  <h3 className="text-[17px] font-[700] mt-[8px]">{item.title}</h3>
                  <p className="text-textItemBlur mt-[8px] text-[14px] leading-[1.6]">
                    {item.detail}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="max-w-[1120px] mx-auto px-[24px] mobile:px-[16px] py-[64px] mobile:py-[40px]">
          <h2 className="text-[32px] font-[700] tracking-[-0.03em] mobile:text-[26px] mb-[10px]">
            Built for agencies, clinics, and small businesses
          </h2>
          <p className="text-textItemBlur max-w-[640px] mb-[24px] leading-[1.6]">
            The same calendar works whether you manage client brands, a clinic
            schedule, or the channels of a local business.
          </p>
          <div className="grid grid-cols-3 gap-[16px] mobile:grid-cols-1">
            {AUDIENCES.map((item) => (
              <article
                key={item.title}
                className="rounded-[20px] p-[24px] bg-[linear-gradient(160deg,#612bd3_0%,#3d1a8a_55%,#1c162e_100%)] text-white"
              >
                <h3 className="text-[20px] font-[700]">{item.title}</h3>
                <p className="mt-[10px] text-[15px] leading-[1.6] text-white/85">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          id="pricing"
          className="bg-newBgColorInner border-y border-newBorder"
        >
          <div className="max-w-[1120px] mx-auto px-[24px] mobile:px-[16px] py-[64px] mobile:py-[40px]">
            <div className="text-center mb-[28px]">
              <h2 className="text-[32px] font-[700] tracking-[-0.03em] mobile:text-[26px]">
                Simple monthly plans
              </h2>
              <p className="text-textItemBlur mt-[8px]">
                Essentials, Team, and Agency. No free plan and no trial.
              </p>
              <div className="mt-[16px] inline-flex p-[4px] border border-newBorder rounded-[10px] bg-newBgColor">
                <button
                  type="button"
                  onClick={() => setSaved('INR')}
                  className={`h-[36px] px-[14px] rounded-[8px] text-[14px] ${
                    currency === 'INR'
                      ? 'bg-boxFocused text-textItemFocused'
                      : 'text-textItemBlur'
                  }`}
                >
                  INR
                </button>
                <button
                  type="button"
                  onClick={() => setSaved('USD')}
                  className={`h-[36px] px-[14px] rounded-[8px] text-[14px] ${
                    currency === 'USD'
                      ? 'bg-boxFocused text-textItemFocused'
                      : 'text-textItemBlur'
                  }`}
                >
                  USD
                </button>
              </div>
              <div className="text-[13px] text-textItemBlur mt-[8px]">
                Showing {detectedLabel}
              </div>
            </div>
            <PlanCards
              plans={plans}
              currency={currency}
              actionLabel="Get started"
              onAction={() => {
                window.location.href = '/auth';
              }}
            />
          </div>
        </section>

        <section
          id="faq"
          className="max-w-[800px] mx-auto px-[24px] mobile:px-[16px] py-[64px] mobile:py-[40px]"
        >
          <h2 className="text-[32px] font-[700] tracking-[-0.03em] mobile:text-[26px] mb-[20px] text-center">
            Questions before you start
          </h2>
          <div className="flex flex-col gap-[10px]">
            {FAQS.map((item, index) => {
              const open = openFaq === index;
              return (
                <div key={item.q} className="ms-card overflow-hidden">
                  <button
                    type="button"
                    className="w-full text-left px-[18px] py-[16px] font-[700] flex items-center justify-between gap-[12px]"
                    onClick={() => setOpenFaq(open ? -1 : index)}
                    aria-expanded={open}
                  >
                    {item.q}
                    <span className="text-textItemBlur">{open ? '–' : '+'}</span>
                  </button>
                  {open && (
                    <p className="px-[18px] pb-[16px] text-textItemBlur leading-[1.6]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="max-w-[1120px] mx-auto px-[24px] mobile:px-[16px] pb-[64px]">
          <div className="rounded-[24px] px-[28px] py-[40px] mobile:px-[18px] bg-[linear-gradient(160deg,#612bd3_0%,#3d1a8a_55%,#1c162e_100%)] text-white text-center">
            <h2 className="text-[32px] font-[700] tracking-[-0.03em] mobile:text-[26px]">
              Ready to put the week on one calendar?
            </h2>
            <p className="mt-[10px] text-white/85 max-w-[560px] mx-auto leading-[1.6]">
              Create a workspace, choose a monthly plan, and connect the channels
              you publish to.
            </p>
            <div className="mt-[22px] flex justify-center flex-wrap gap-[12px]">
              <Link
                href="/auth"
                className="h-[48px] px-[20px] rounded-[12px] bg-white text-[#1c162e] flex items-center text-[15px] font-[600]"
              >
                Get started
              </Link>
              <Link
                href="/pricing"
                className="h-[48px] px-[20px] rounded-[12px] border border-white/30 flex items-center text-[15px] font-[600]"
              >
                See pricing
              </Link>
            </div>
          </div>
        </section>
      </main>

      <div className="border-t border-newBorder bg-newBgColorInner">
        <PublicFooter />
      </div>
    </div>
  );
};
