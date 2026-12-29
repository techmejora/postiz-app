'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';

const items = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/launches', label: 'Calendar' },
  { href: '/analytics', label: 'Analytics' },
  { href: '/inbox', label: 'Inbox' },
];

export const MobileNav = ({ onMore }: { onMore: () => void }) => {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="hidden mobile:flex fixed bottom-0 inset-x-0 z-[480] h-[64px] border-t border-newBorder bg-newBgColorInner px-[6px] pb-[env(safe-area-inset-bottom)]"
    >
      {items.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={clsx(
              'flex-1 min-h-[44px] flex flex-col items-center justify-center text-[12px] font-[600]',
              active ? 'text-textItemFocused' : 'text-textItemBlur'
            )}
          >
            {item.label}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={onMore}
        className="flex-1 min-h-[44px] flex flex-col items-center justify-center text-[12px] font-[600] text-textItemBlur"
      >
        More
      </button>
    </nav>
  );
};
