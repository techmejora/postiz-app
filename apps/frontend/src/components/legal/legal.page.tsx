import { ReactNode } from 'react';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
import { PublicFooter } from '@gitroom/frontend/components/billing/public.footer';

export const BUSINESS = {
  name: 'TECH MEJORA',
  email: 'thetechmejora@gmail.com',
  phone: '+91 9894899550',
};

export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-newBgColor text-newTextColor flex flex-col">
      <div className="px-[24px] py-[20px]">
        <LogoTextComponent />
      </div>
      <article className="flex-1 max-w-[800px] mx-auto w-full px-[24px] py-[12px] flex flex-col gap-[16px] text-[15px] leading-[1.6]">
        <h1 className="text-[32px] font-[700] tracking-[-0.03em]">{title}</h1>
        {children}
        <p>
          {BUSINESS.name}
          <br />
          {BUSINESS.email}
          <br />
          {BUSINESS.phone}
        </p>
      </article>
      <PublicFooter />
    </div>
  );
}
