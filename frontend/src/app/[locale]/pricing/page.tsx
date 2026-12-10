import type {Metadata} from 'next';
import {getTranslations} from 'next-intl/server';

const BASE = 'https://booking-web-nza4.onrender.com';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'pricing'});
  const title = t('meta.title');
  const description = t('meta.description');
  return {
    title,
    description,
    alternates: {canonical: `/${locale}/pricing`, languages: {ar: '/ar/pricing', en: '/en/pricing'}},
    openGraph: {title, description, type: 'website', url: `${BASE}/${locale}/pricing`, images: [{url: '/og.png', width: 1200, height: 630}]},
    twitter: {card: 'summary_large_image', title, description, images: ['/og.png']},
  };
}

type TextPair = {title: string; text: string};
type FaqItem = {q: string; a: string};

export default async function PricingPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'pricing'});
  const audience = t.raw('audience.items') as TextPair[];
  const features = t.raw('features.items') as TextPair[];
  const howSteps = t.raw('how.steps') as TextPair[];
  const faqItems = t.raw('faq.items') as FaqItem[];
  const subLocalFeatures = t.raw('plans.subLocal.features') as string[];
  const subIntlFeatures = t.raw('plans.subIntl.features') as string[];
  const anchors = [
    {id: 'audience', label: t('anchor.audience')},
    {id: 'features', label: t('anchor.features')},
    {id: 'plans', label: t('anchor.plans')},
    {id: 'how', label: t('anchor.how')},
    {id: 'company', label: t('anchor.company')},
    {id: 'faq', label: t('anchor.faq')},
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Rimal Studio Booking',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: `${BASE}/${locale}/pricing`,
    inLanguage: ['ar', 'en'],
    author: {'@type': 'Organization', name: 'OneTech Solutions', url: 'https://onetech-site.onrender.com'},
    offers: [
      {'@type': 'AggregateOffer', name: 'Local build (Level 1)', lowPrice: '100', highPrice: '300', priceCurrency: 'USD'},
      {'@type': 'AggregateOffer', name: 'International build (Level 1)', lowPrice: '300', highPrice: '800', priceCurrency: 'USD'},
      {'@type': 'Offer', name: 'Local subscription', priceSpecification: {'@type': 'UnitPriceSpecification', price: '30', priceCurrency: 'USD', unitText: 'MONTH'}},
      {'@type': 'Offer', name: 'International retainer', priceSpecification: {'@type': 'UnitPriceSpecification', price: '100', priceCurrency: 'USD', unitText: 'MONTH'}},
    ],
  };

  return (
    <div className="bg-souk-ivory text-souk-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}} />

      <nav aria-label={t('anchor.label')} className="sticky top-[60px] sm:top-[68px] z-30 bg-souk-ivory/95 backdrop-blur border-b border-souk-sand/60">
        <div className="max-w-6xl mx-auto px-4 flex gap-1 overflow-x-auto text-[13px] sm:text-sm font-bold">
          {anchors.map((a) => (
            <a key={a.id} href={`#${a.id}`} className="whitespace-nowrap px-3 py-2.5 text-souk-emerald hover:bg-souk-sand/40 rounded-full transition-colors">
              {a.label}
            </a>
          ))}
        </div>
      </nav>

      <section className="bg-souk-emerald text-souk-ivory">
        <div className="max-w-6xl mx-auto px-4 py-16 sm:py-24 text-center space-y-6">
          <p className="text-souk-amber font-extrabold tracking-wide text-sm">{t('hero.eyebrow')}</p>
          <h1 className="text-3xl sm:text-5xl font-black leading-tight max-w-3xl mx-auto">{t('hero.title')}</h1>
          <p className="text-souk-sand text-lg sm:text-xl max-w-2xl mx-auto leading-relaxed">{t('hero.subtitle')}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a href="#plans" className="bg-souk-amber text-souk-emerald-deep font-extrabold rounded-full px-7 py-3 hover:bg-souk-honey active:scale-95 transition-all">
              {t('hero.ctaPlans')}
            </a>
            <a href="#features" className="border-2 border-souk-ivory/70 text-souk-ivory font-bold rounded-full px-7 py-3 hover:bg-souk-ivory hover:text-souk-emerald-deep active:scale-95 transition-all">
              {t('hero.ctaFeatures')}
            </a>
          </div>
        </div>
      </section>

      <section id="audience" className="max-w-6xl mx-auto px-4 py-16 sm:py-20 scroll-mt-28">
        <h2 className="text-2xl sm:text-3xl font-black text-souk-emerald-deep text-center">{t('audience.title')}</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {audience.map((item) => (
            <div key={item.title} className="bg-white rounded-2xl border border-souk-sand/70 p-6 shadow-sm hover:shadow-md transition-shadow">
              <p className="text-lg font-extrabold text-souk-emerald">{item.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-souk-ink/80">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="bg-souk-sand/30 scroll-mt-28">
        <div className="max-w-6xl mx-auto px-4 py-16 sm:py-20">
          <h2 className="text-2xl sm:text-3xl font-black text-souk-emerald-deep text-center">{t('features.title')}</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((item) => (
              <div key={item.title} className="bg-white rounded-2xl border border-souk-sand/70 p-6 shadow-sm">
                <span aria-hidden className="inline-block w-2.5 h-2.5 rounded-full bg-souk-amber mb-3" />
                <p className="font-extrabold text-souk-emerald">{item.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-souk-ink/80">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="plans" className="max-w-6xl mx-auto px-4 py-16 sm:py-20 scroll-mt-28">
        <h2 className="text-2xl sm:text-3xl font-black text-souk-emerald-deep text-center">{t('plans.title')}</h2>
        <p className="mt-3 text-center text-sm text-souk-ink/60">{t('plans.note')}</p>

        <h3 className="mt-12 text-lg font-black text-souk-emerald text-center">{t('plans.buildTitle')}</h3>
        <div className="mt-6 grid gap-6 md:grid-cols-2 max-w-4xl mx-auto">
          {(['local', 'international'] as const).map((key) => (
            <div key={key} className="bg-white rounded-3xl border border-souk-sand/70 p-8 shadow-sm flex flex-col">
              <p className="text-xl font-extrabold text-souk-emerald">{t(`plans.${key}.name`)}</p>
              <p className="mt-4"><span className="text-4xl font-black text-souk-emerald-deep">{t(`plans.${key}.price`)}</span></p>
              <p className="mt-2 text-sm text-souk-ink/70 flex-1">{t(`plans.${key}.tagline`)}</p>
              <a href="mailto:onetechmena@proton.me" className="mt-8 text-center border-2 border-souk-emerald text-souk-emerald font-extrabold rounded-full px-6 py-3 hover:bg-souk-emerald hover:text-souk-ivory active:scale-95 transition-all">
                {t('plans.cta')}
              </a>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-4xl mx-auto text-center text-sm font-bold text-souk-emerald bg-souk-sand/40 rounded-2xl px-6 py-4">{t('plans.pilot')}</p>

        <h3 className="mt-14 text-lg font-black text-souk-emerald text-center">{t('plans.subsTitle')}</h3>
        <div className="mt-6 grid gap-6 md:grid-cols-2 max-w-4xl mx-auto">
          <div className="bg-souk-emerald text-souk-ivory rounded-3xl p-8 shadow-lg flex flex-col">
            <p className="text-xl font-extrabold">{t('plans.subLocal.name')}</p>
            <p className="mt-4 flex items-baseline gap-2">
              <span className="text-sm font-bold text-souk-sand">{t('plans.subLocal.from')}</span>
              <span className="text-5xl font-black">{t('plans.subLocal.price')}</span>
              <span className="text-souk-sand font-bold">{t('plans.subLocal.period')}</span>
            </p>
            <p className="mt-2 text-sm text-souk-sand">{t('plans.subLocal.tagline')}</p>
            <ul className="mt-6 space-y-3 text-sm leading-relaxed flex-1">
              {subLocalFeatures.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <span aria-hidden className="mt-1.5 w-2 h-2 rounded-full bg-souk-amber shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <a href="mailto:onetechmena@proton.me" className="mt-8 text-center bg-souk-amber text-souk-emerald-deep font-extrabold rounded-full px-6 py-3 hover:bg-souk-honey active:scale-95 transition-all">
              {t('plans.cta')}
            </a>
          </div>
          <div className="bg-souk-emerald-deep text-souk-ivory rounded-3xl p-8 shadow-lg flex flex-col">
            <p className="text-xl font-extrabold">{t('plans.subIntl.name')}</p>
            <p className="mt-4 flex items-baseline gap-2">
              <span className="text-sm font-bold text-souk-sand">{t('plans.subIntl.from')}</span>
              <span className="text-5xl font-black">{t('plans.subIntl.price')}</span>
              <span className="text-souk-sand font-bold">{t('plans.subIntl.period')}</span>
            </p>
            <p className="mt-2 text-sm text-souk-sand">{t('plans.subIntl.tagline')}</p>
            <ul className="mt-6 space-y-3 text-sm leading-relaxed flex-1">
              {subIntlFeatures.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <span aria-hidden className="mt-1.5 w-2 h-2 rounded-full bg-souk-amber shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <a href="mailto:onetechmena@proton.me" className="mt-8 text-center bg-souk-amber text-souk-emerald-deep font-extrabold rounded-full px-6 py-3 hover:bg-souk-honey active:scale-95 transition-all">
              {t('plans.cta')}
            </a>
          </div>
        </div>
      </section>

      <section id="how" className="bg-souk-sand/30 scroll-mt-28">
        <div className="max-w-6xl mx-auto px-4 py-16 sm:py-20">
          <h2 className="text-2xl sm:text-3xl font-black text-souk-emerald-deep text-center">{t('how.title')}</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-3 max-w-4xl mx-auto">
            {howSteps.map((step, i) => (
              <div key={step.title} className="bg-white rounded-2xl border border-souk-sand/70 p-6 shadow-sm text-center">
                <span aria-hidden className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-souk-emerald text-souk-ivory font-black">{i + 1}</span>
                <p className="mt-4 font-extrabold text-souk-emerald">{step.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-souk-ink/80">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="company" className="max-w-6xl mx-auto px-4 py-16 sm:py-20 scroll-mt-28">
        <div className="bg-white rounded-3xl border border-souk-sand/70 p-8 sm:p-10 shadow-sm max-w-3xl mx-auto text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-black text-souk-emerald-deep">{t('company.title')}</h2>
          <p className="leading-relaxed text-souk-ink/80">{t('company.text')}</p>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-bold text-souk-emerald pt-2">
            <a href="mailto:onetechmena@proton.me" className="hover:text-souk-amber transition-colors" dir="ltr">onetechmena@proton.me</a>
            <a href="tel:+963995263075" className="hover:text-souk-amber transition-colors" dir="ltr">+963 99 526 3075</a>
            <a href="https://onetech-site.onrender.com" target="_blank" rel="noopener" className="hover:text-souk-amber transition-colors">onetech-site.onrender.com</a>
          </div>
        </div>
      </section>

      <section id="faq" className="bg-souk-sand/30 scroll-mt-28">
        <div className="max-w-3xl mx-auto px-4 py-16 sm:py-20">
          <h2 className="text-2xl sm:text-3xl font-black text-souk-emerald-deep text-center">{t('faq.title')}</h2>
          <div className="mt-10 space-y-4">
            {faqItems.map((item) => (
              <details key={item.q} className="group bg-white rounded-2xl border border-souk-sand/70 p-5 shadow-sm">
                <summary className="cursor-pointer font-extrabold text-souk-emerald list-none flex items-center justify-between gap-3">
                  {item.q}
                  <span aria-hidden className="text-souk-amber text-xl transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-souk-ink/80">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
