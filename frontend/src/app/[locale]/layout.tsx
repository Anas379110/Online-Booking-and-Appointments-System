import type {Metadata} from 'next';
import {Suspense} from 'react';
import {Cairo} from 'next/font/google';
import {NextIntlClientProvider} from 'next-intl';
import {getMessages, getTranslations} from 'next-intl/server';
import {Link} from '../../i18n/navigation';
import LocaleSwitcher from '../../components/LocaleSwitcher';
import {currentUser} from '../../lib/session';
import '../globals.css';

const cairo = Cairo({subsets: ['arabic', 'latin'], variable: '--font-cairo'});

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const title = `${t('brand')} — ${t('tagline')}`;
  return {title, description: t('tagline'), openGraph: {title, type: 'website', images: [{url: '/og.png', width: 1200, height: 630}]}, twitter: {card: 'summary_large_image', images: ['/og.png']}, metadataBase: new URL('https://booking-web-nza4.onrender.com'), other: {'directree-verify': 'directree-verify=b24adf5bbbb57dc99809b228d2f439c3'}};
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  const messages = await getMessages();
  const t = await getTranslations({locale});
  const user = await currentUser();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  return (
    <html lang={locale} dir={dir}>
      <body className={`${cairo.variable} font-souk min-h-screen flex flex-col antialiased`}>
        <NextIntlClientProvider messages={messages}>
          <header className="bg-souk-emerald text-souk-ivory sticky top-0 z-40 shadow-[0_2px_20px_rgba(8,66,56,0.35)]">
            <div className="max-w-6xl mx-auto px-4 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
              <Link href="/" className="flex items-baseline gap-3 group">
                <span aria-hidden className="self-center w-3 h-3 rounded-full bg-souk-amber shadow-[0_0_0_4px_rgba(201,138,45,0.25)]" />
                <span className="text-xl sm:text-2xl font-black tracking-tight whitespace-nowrap group-hover:text-souk-sand transition-colors">{t('brand')}</span>
                <span className="text-sm text-souk-sand hidden sm:inline font-semibold">{t('tagline')}</span>
              </Link>
              <nav className="flex max-w-full flex-wrap items-center gap-2.5 sm:flex-nowrap sm:gap-6 text-[13px] sm:text-sm font-bold">
                <Link href="/" className="hidden sm:inline hover:text-souk-sand transition-colors">{t('nav.home')}</Link>
                <Link href="/book" className="hidden sm:inline whitespace-nowrap hover:text-souk-sand transition-colors">{t('nav.book')}</Link>
                <Link href="/memberships" className="hidden sm:inline whitespace-nowrap hover:text-souk-sand transition-colors">{t('nav.memberships')}</Link>
                <Link href="/pricing" className="hidden sm:inline whitespace-nowrap hover:text-souk-sand transition-colors">{t('nav.pricing')}</Link>
                {user?.role === 'ADMIN' && (
                  <Link href="/admin" className="hover:text-souk-sand transition-colors">
                    {t('nav.admin')}
                  </Link>
                )}
                <Suspense fallback={null}>
                  <LocaleSwitcher />
                </Suspense>
                {user ? (
                  <Link
                    href="/bookings"
                    className="whitespace-nowrap bg-souk-ivory text-souk-emerald-deep rounded-full px-3.5 py-1.5 sm:px-5 sm:py-2 hover:bg-souk-sand active:scale-95 transition-all"
                  >
                    {t('nav.bookings')}
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="whitespace-nowrap bg-souk-ivory text-souk-emerald-deep rounded-full px-3.5 py-1.5 sm:px-5 sm:py-2 hover:bg-souk-sand active:scale-95 transition-all"
                  >
                    {t('nav.login')}
                  </Link>
                )}
              </nav>
            </div>
          </header>
          <main className="flex-1">{children}</main>
          <footer className="bg-souk-emerald-deep text-souk-ivory mt-24">
            <div className="max-w-6xl mx-auto px-4 py-14 grid gap-10 sm:grid-cols-2">
              <div className="space-y-4">
                <p className="text-2xl font-extrabold">{t('brand')}</p>
                <p className="text-souk-sand leading-relaxed">{t('footer.aboutText')}</p>
              </div>
              <div className="space-y-4 sm:text-end">
                <p className="text-souk-sand leading-relaxed">{t('footer.note')}</p>
                <p><a href={`/${locale}/privacy`} className="text-sm text-souk-ivory/60 underline hover:text-souk-sand">{t('footer.privacy')}</a></p>
                <a href="https://directory.wearefounders.uk/" target="_blank" rel="noopener" className="text-sm text-souk-ivory/60 underline hover:text-souk-sand">Listed on We Are Founders</a>
                <a href="https://another.directory/tools/rimal-studio" title="Listed on Another Directory" target="_blank" rel="noopener"><img src="https://another.directory/badges/listed-light.svg" alt="Listed on Another Directory" width="214" height="48" /></a>
                <p className="text-sm text-souk-ivory/60">{t('footer.rights')}</p>
              </div>
            </div>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
