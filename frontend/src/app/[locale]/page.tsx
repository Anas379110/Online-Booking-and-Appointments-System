import {getTranslations} from 'next-intl/server';
import {Link} from '../../i18n/navigation';
import EmptyState from '../../components/EmptyState';
import SectionHeading from '../../components/SectionHeading';
import ServiceArt, {kindFor} from '../../components/ServiceArt';
import {api, formatPrice} from '../../lib/api';

export default async function HomePage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const [services, staff] = await Promise.all([api.services(), api.staff()]);
  const name = (item: {name: string; nameAr: string}) => (locale === 'ar' ? item.nameAr : item.name);
  const text = (item: {description: string; descriptionAr: string}) => (locale === 'ar' ? item.descriptionAr : item.description).replace(/\.$/, '');
  const featured = (services ?? []).slice(0, 3);

  return (
    <div className="space-y-24 pb-4">
      <section className="bg-souk-emerald text-souk-ivory overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 py-20 sm:py-24 grid gap-14 lg:grid-cols-2 items-center">
          <div className="space-y-8">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 ring-1 ring-white/20 px-4 py-1.5 text-sm font-bold text-souk-sand">
              <span aria-hidden className="w-2 h-2 rounded-full bg-souk-amber" />
              {t('hero.eyebrow')}
            </p>
            <h1 className="text-4xl sm:text-6xl font-black leading-[1.15]">{t('hero.title')}</h1>
            <p className="text-lg sm:text-xl text-souk-ivory/80 max-w-xl leading-relaxed font-semibold">{t('hero.subtitle')}</p>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 pt-2">
              <Link
                href="/book"
                className="bg-souk-amber text-souk-ink font-extrabold rounded-full px-8 py-4 text-lg shadow-[0_16px_40px_-12px_rgba(201,138,45,0.55)] hover:bg-souk-sand active:scale-95 transition-all"
              >
                {t('hero.cta')}
              </Link>
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-souk-ivory/85">
                {(t.raw('hero.trust') as string[]).map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span aria-hidden className="w-1.5 h-1.5 rounded-full bg-souk-amber" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="relative h-72 sm:h-96 hidden md:block" aria-hidden>
            <div className="absolute top-2 start-4 w-48 sm:w-56 rotate-[-7deg] rounded-[2rem] p-4 shadow-lift bg-souk-rose">
              <ServiceArt kind="drop" className="rounded-3xl h-36 sm:h-44 overflow-hidden" />
            </div>
            <div className="absolute top-16 start-40 sm:start-52 w-48 sm:w-56 rotate-[5deg] rounded-[2rem] p-4 shadow-lift bg-souk-sage z-10">
              <ServiceArt kind="stones" className="rounded-3xl h-36 sm:h-44 overflow-hidden" />
            </div>
            <div className="absolute top-36 start-20 sm:start-24 w-48 sm:w-56 rotate-[-3deg] rounded-[2rem] p-4 shadow-lift bg-souk-honey z-20">
              <ServiceArt kind="bottle" className="rounded-3xl h-36 sm:h-44 overflow-hidden" />
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 space-y-10">
        <SectionHeading title={t('sections.services')} subtitle={t('sections.servicesSubtitle')} />
        {services && services.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <div
                key={service.id}
                className="group bg-white rounded-[2rem] overflow-hidden shadow-card hover:shadow-lift hover:-translate-y-1 transition-all flex flex-col"
              >
                <div className="h-44 overflow-hidden">
                  <ServiceArt kind={kindFor(service.slug)} className="w-full h-full group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div className="p-7 flex flex-col gap-4 flex-1">
                  <h3 className="text-xl font-extrabold">{name(service)}</h3>
                  <p className="text-souk-ink/65 leading-relaxed flex-1 font-semibold">{text(service)}</p>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-souk-ivory ring-1 ring-souk-sand px-3.5 py-1.5 text-sm font-bold text-souk-ink/70">
                      {service.durationMin} {t('services.minutes')}
                    </span>
                    <span className="text-souk-emerald text-lg font-black">
                      {service.priceCents === 0 ? t('services.free') : formatPrice(service.priceCents, locale)}
                    </span>
                  </div>
                  <Link
                    href={`/book?service=${service.id}`}
                    className="mt-1 text-center bg-souk-emerald text-souk-ivory rounded-full px-6 py-3 font-extrabold hover:bg-souk-emerald-deep active:scale-95 transition-all"
                  >
                    {t('services.book')}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title={t(services === null ? 'services.unavailable' : 'services.empty')}
            hint={services === null ? t('catalogue.retryHint') : ''}
          />
        )}
      </section>

      <section className="max-w-6xl mx-auto px-4 space-y-10">
        <SectionHeading title={t('sections.how')} subtitle={t('sections.howSubtitle')} />
        <div className="grid gap-6 sm:grid-cols-3">
          {(t.raw('how.steps') as {title: string; text: string}[]).map((step, index) => (
            <div key={step.title} className="relative bg-white rounded-[2rem] p-8 shadow-card space-y-4">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-souk-emerald text-souk-ivory text-lg font-black shadow-[0_10px_24px_-8px_rgba(13,92,77,0.5)]">
                {index + 1}
              </span>
              <h3 className="text-xl font-extrabold">{step.title}</h3>
              <p className="text-souk-ink/65 leading-relaxed font-semibold">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 space-y-10">
        <SectionHeading title={t('sections.team')} subtitle={t('sections.teamSubtitle')} />
        {staff && staff.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-3">
            {staff.map((member) => (
              <div key={member.id} className="bg-white rounded-[2rem] p-8 shadow-card space-y-4 text-center">
                <span className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full bg-souk-sage text-souk-emerald-deep text-2xl font-black ring-4 ring-souk-ivory">
                  {name(member).trim().charAt(0)}
                </span>
                <div className="space-y-1">
                  <h3 className="text-xl font-extrabold">{name(member)}</h3>
                  <p className="text-souk-amber font-extrabold text-sm">{locale === 'ar' ? member.titleAr : member.title}</p>
                </div>
                <p className="text-souk-ink/65 leading-relaxed font-semibold">{locale === 'ar' ? member.bioAr : member.bio}</p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title={t(staff === null ? 'team.unavailable' : 'team.empty')}
            hint={staff === null ? t('catalogue.retryHint') : ''}
          />
        )}
      </section>

      <section className="max-w-6xl mx-auto px-4">
        <div className="relative overflow-hidden bg-souk-emerald text-souk-ivory rounded-[2.5rem] px-8 py-14 sm:px-14 grid gap-10 md:grid-cols-[1fr_auto] items-center shadow-lift">
          <div className="space-y-6">
            <h2 className="text-3xl sm:text-4xl font-black leading-snug">{t('cta.title')}</h2>
            <p className="text-souk-ivory/80 text-lg font-semibold max-w-xl leading-relaxed">{t('cta.text')}</p>
            <Link
              href="/book"
              className="inline-block bg-souk-amber text-souk-ink font-extrabold rounded-full px-8 py-4 text-lg hover:bg-souk-sand active:scale-95 transition-all"
            >
              {t('hero.cta')}
            </Link>
          </div>
          <div className="hidden md:block w-52 rotate-3 rounded-[2rem] bg-souk-rose p-4 shadow-lift" aria-hidden>
            <ServiceArt kind="candle" className="rounded-3xl h-40 overflow-hidden" />
          </div>
        </div>
      </section>
    </div>
  );
}
