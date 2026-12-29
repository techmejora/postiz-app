import { PublicFooter } from '@gitroom/frontend/components/billing/saas.paywall.component';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';

const BUSINESS = {
  name: process.env.BUSINESS_NAME || 'TECH MEJORA',
  email: process.env.BUSINESS_EMAIL || 'thetechmejora@gmail.com',
  phone: process.env.BUSINESS_PHONE || '+91 9894899550',
};

export const LegalPage = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => {
  return (
    <div className="min-h-screen bg-newBgColor text-newTextColor p-[24px] mobile:p-[14px]">
      <div className="max-w-[760px] mx-auto ms-card p-[28px] flex flex-col gap-[14px]">
        <LogoTextComponent />
        <h1 className="text-[28px] font-[700] tracking-[-0.03em]">{title}</h1>
        <div className="text-[15px] leading-[1.6] flex flex-col gap-[12px]">{children}</div>
        <div className="text-[14px] text-textItemBlur">
          {BUSINESS.name} · {BUSINESS.email} · {BUSINESS.phone}
        </div>
        <PublicFooter />
      </div>
    </div>
  );
};
