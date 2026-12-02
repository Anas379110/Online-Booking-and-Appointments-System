import ServiceArt from './ServiceArt';

export default function EmptyState({title, hint, ctaHref, ctaLabel}: {title: string; hint: string; ctaHref?: string; ctaLabel?: string}) {
  return (
    <div className="bg-white rounded-[2rem] shadow-card px-8 py-16 text-center space-y-6 max-w-xl mx-auto">
      <div className="mx-auto w-40 rounded-[2rem] overflow-hidden">
        <ServiceArt kind="candle" className="w-full h-32" />
      </div>
      <div className="space-y-2">
        <p className="text-2xl font-extrabold">{title}</p>
        {hint ? <p className="text-souk-ink/60 font-semibold">{hint}</p> : null}
      </div>
      {ctaHref && ctaLabel ? (
        <a href={ctaHref} className="inline-block bg-souk-emerald text-souk-ivory font-extrabold rounded-full px-8 py-3.5 hover:bg-souk-emerald-deep active:scale-95 transition-all">
          {ctaLabel}
        </a>
      ) : null}
    </div>
  );
}
