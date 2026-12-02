export default function SectionHeading({title, subtitle}: {title: string; subtitle?: string}) {
  return (
    <div className="space-y-3">
      <h2 className="flex items-center gap-3 text-2xl sm:text-3xl font-extrabold">
        <span aria-hidden className="inline-block w-2 h-8 rounded-full bg-souk-amber shrink-0" />
        {title}
      </h2>
      {subtitle ? <p className="text-souk-ink/60 font-semibold ps-5 max-w-2xl leading-relaxed">{subtitle}</p> : null}
    </div>
  );
}
