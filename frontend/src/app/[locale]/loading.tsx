export default function Loading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-16 space-y-6">
      <div className="h-10 w-64 rounded-2xl bg-souk-sand/70 animate-pulse" />
      <div className="grid gap-6 sm:grid-cols-3">
        {Array.from({length: 6}).map((_, index) => (
          <div key={index} className="h-48 rounded-3xl bg-souk-sand/50 animate-pulse" />
        ))}
      </div>
    </div>
  );
}
