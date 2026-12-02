export default function EmptyState({title, hint}: {title: string; hint: string}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
      <svg viewBox="0 0 96 96" className="w-20 h-20 text-souk-sand" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 30 L48 14 L76 30 L76 66 L48 82 L20 66 Z" />
        <path d="M20 30 L48 46 L76 30 M48 46 L48 82" />
      </svg>
      <p className="font-extrabold text-xl text-souk-ink/70">{title}</p>
      <p className="text-souk-ink/50">{hint}</p>
    </div>
  );
}
