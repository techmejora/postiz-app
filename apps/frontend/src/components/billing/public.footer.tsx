import Link from 'next/link';

export const PublicFooter = () => {
  return (
    <footer className="w-full px-[24px] py-[20px] text-[13px] text-textItemBlur flex flex-wrap gap-[12px] items-center justify-between">
      <div className="flex flex-wrap gap-[12px]">
        <Link href="/pricing" className="underline">
          Pricing
        </Link>
        <Link href="/terms" className="underline">
          Terms
        </Link>
        <Link href="/privacy" className="underline">
          Privacy
        </Link>
        <Link href="/refund" className="underline">
          Refund and Cancellation
        </Link>
        <Link href="/contact" className="underline">
          Contact
        </Link>
      </div>
      <div>
        <a
          href="https://github.com/techmejora/postiz-app"
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          Source code
        </a>
        <span> · AGPL-3.0</span>
      </div>
    </footer>
  );
};
