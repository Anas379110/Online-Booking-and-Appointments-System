'use client';

import {useLocale} from 'next-intl';
import {useSearchParams} from 'next/navigation';
import {Link, usePathname} from '../i18n/navigation';

export default function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const target = locale === 'ar' ? 'en' : 'ar';
  const query = searchParams.toString();
  const href = query ? `${pathname}?${query}` : pathname;
  return (
    <Link
      href={href}
      locale={target}
      className="rounded-full border-2 border-souk-ivory/60 px-4 py-1.5 hover:bg-souk-ivory hover:text-souk-emerald-deep active:scale-95 transition-all"
    >
      {target === 'en' ? 'English' : 'العربية'}
    </Link>
  );
}
