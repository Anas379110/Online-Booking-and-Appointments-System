export default function Loading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-16 space-y-10">
      <div className="h-10 w-56 rounded-2xl bg-souk-sand/60 animate-pulse" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({length: 6}).map((_, index) => (
          <div key={index} className="bg-white rounded-[2rem] overflow-hidden shadow-card">
            <div className="h-40 bg-souk-sand/50 animate-pulse" />
            <div className="p-7 space-y-4">
              <div className="h-6 w-2/3 rounded-xl bg-souk-sand/60 animate-pulse" />
              <div className="h-4 w-full rounded-xl bg-souk-sand/40 animate-pulse" />
              <div className="h-4 w-5/6 rounded-xl bg-souk-sand/40 animate-pulse" />
              <div className="h-11 w-full rounded-full bg-souk-sand/60 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
