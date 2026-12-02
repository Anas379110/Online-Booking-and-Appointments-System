export type ArtKind = 'stones' | 'lotus' | 'bottle' | 'candle' | 'scissors' | 'drop';

const TONE: Record<ArtKind, string> = {
  stones: 'bg-souk-sage',
  lotus: 'bg-souk-lilac',
  bottle: 'bg-souk-honey',
  candle: 'bg-souk-rose',
  scissors: 'bg-souk-sky',
  drop: 'bg-souk-rose',
};

export function kindFor(slug: string): ArtKind {
  const s = slug.toLowerCase();
  if (/massage|stone|body/.test(s)) return 'stones';
  if (/yoga|lotus|meditation|class/.test(s)) return 'lotus';
  if (/hair|cut|barber|style/.test(s)) return 'scissors';
  if (/facial|glow|skin|drop/.test(s)) return 'drop';
  if (/manicure|nail|hand|pedicure/.test(s)) return 'bottle';
  return 'candle';
}

function Stones() {
  return (
    <svg viewBox="0 0 200 160" className="w-full h-full" role="img" aria-hidden>
      <defs>
        <linearGradient id="st1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f8a75"/><stop offset="1" stopColor="#0d5c4d"/></linearGradient>
        <linearGradient id="st2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6fae9c"/><stop offset="1" stopColor="#2e7a67"/></linearGradient>
        <linearGradient id="st3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a9cabc"/><stop offset="1" stopColor="#5f9c87"/></linearGradient>
      </defs>
      <ellipse cx="100" cy="132" rx="62" ry="10" fill="#0d5c4d" opacity="0.12"/>
      <ellipse cx="100" cy="118" rx="58" ry="18" fill="url(#st1)"/>
      <ellipse cx="100" cy="94" rx="42" ry="15" fill="url(#st2)"/>
      <ellipse cx="100" cy="74" rx="27" ry="12" fill="url(#st3)"/>
      <ellipse cx="91" cy="70" rx="9" ry="3.4" fill="#ffffff" opacity="0.35"/>
    </svg>
  );
}

function Lotus() {
  return (
    <svg viewBox="0 0 200 160" className="w-full h-full" role="img" aria-hidden>
      <defs>
        <linearGradient id="lt1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9b3dd"/><stop offset="1" stopColor="#8d6fb0"/></linearGradient>
        <linearGradient id="lt2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b39bd0"/><stop offset="1" stopColor="#74579b"/></linearGradient>
      </defs>
      <ellipse cx="100" cy="126" rx="64" ry="10" fill="#4a3570" opacity="0.10"/>
      <path d="M100 118 C 86 96 84 70 100 44 C 116 70 114 96 100 118 Z" fill="url(#lt1)"/>
      <path d="M100 118 C 74 108 56 88 52 58 C 80 66 96 90 100 118 Z" fill="url(#lt2)"/>
      <path d="M100 118 C 126 108 144 88 148 58 C 120 66 104 90 100 118 Z" fill="url(#lt2)"/>
      <path d="M100 120 C 66 118 40 104 30 80 C 62 80 90 96 100 120 Z" fill="#8d6fb0"/>
      <path d="M100 120 C 134 118 160 104 170 80 C 138 80 110 96 100 120 Z" fill="#8d6fb0"/>
      <ellipse cx="100" cy="122" rx="30" ry="8" fill="#68498f"/>
    </svg>
  );
}

function Bottle() {
  return (
    <svg viewBox="0 0 200 160" className="w-full h-full" role="img" aria-hidden>
      <defs>
        <linearGradient id="bt1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e5b95f"/><stop offset="1" stopColor="#c98a2d"/></linearGradient>
      </defs>
      <ellipse cx="100" cy="132" rx="52" ry="9" fill="#7a5410" opacity="0.10"/>
      <rect x="88" y="28" width="24" height="16" rx="4" fill="#8a6420"/>
      <rect x="82" y="44" width="36" height="12" rx="5" fill="#a87c2a"/>
      <rect x="70" y="56" width="60" height="72" rx="18" fill="url(#bt1)"/>
      <rect x="70" y="56" width="60" height="72" rx="18" fill="#ffffff" opacity="0.14"/>
      <path d="M100 76 C 92 88 88 94 88 102 a12 12 0 0 0 24 0 C 112 94 108 88 100 76 Z" fill="#faf7f2" opacity="0.85"/>
      <rect x="80" y="66" width="10" height="52" rx="5" fill="#ffffff" opacity="0.25"/>
    </svg>
  );
}

function Candle() {
  return (
    <svg viewBox="0 0 200 160" className="w-full h-full" role="img" aria-hidden>
      <defs>
        <linearGradient id="cd1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6ede4"/><stop offset="1" stopColor="#e5cfc0"/></linearGradient>
        <linearGradient id="cd2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2b64b"/><stop offset="1" stopColor="#d97f22"/></linearGradient>
      </defs>
      <ellipse cx="100" cy="132" rx="56" ry="9" fill="#6b4a2f" opacity="0.10"/>
      <ellipse cx="100" cy="58" rx="17" ry="24" fill="#f6c453" opacity="0.30"/>
      <path d="M100 34 C 108 46 108 56 100 64 C 92 56 92 46 100 34 Z" fill="url(#cd2)"/>
      <path d="M100 44 C 104 50 104 55 100 59 C 96 55 96 50 100 44 Z" fill="#fdf1dc"/>
      <rect x="76" y="70" width="48" height="58" rx="10" fill="url(#cd1)"/>
      <ellipse cx="100" cy="70" rx="24" ry="7" fill="#fdf8f2"/>
      <ellipse cx="100" cy="70" rx="24" ry="7" fill="none" stroke="#d8bcaa" strokeWidth="1.5"/>
    </svg>
  );
}

function Scissors() {
  return (
    <svg viewBox="0 0 200 160" className="w-full h-full" role="img" aria-hidden>
      <defs>
        <linearGradient id="sc1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9db9c4"/><stop offset="1" stopColor="#5d8595"/></linearGradient>
      </defs>
      <ellipse cx="100" cy="128" rx="60" ry="9" fill="#33555f" opacity="0.10"/>
      <g transform="rotate(-24 100 84)">
        <rect x="96" y="24" width="8" height="74" rx="4" fill="url(#sc1)"/>
        <circle cx="100" cy="112" r="15" fill="none" stroke="#0d5c4d" strokeWidth="7"/>
      </g>
      <g transform="rotate(24 100 84)">
        <rect x="96" y="24" width="8" height="74" rx="4" fill="#7fa3b1"/>
        <circle cx="100" cy="112" r="15" fill="none" stroke="#c98a2d" strokeWidth="7"/>
      </g>
      <circle cx="100" cy="84" r="6" fill="#084238"/>
    </svg>
  );
}

function Drop() {
  return (
    <svg viewBox="0 0 200 160" className="w-full h-full" role="img" aria-hidden>
      <defs>
        <linearGradient id="dr1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8a98f"/><stop offset="1" stopColor="#c9714f"/></linearGradient>
        <linearGradient id="dr2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fbf9f"/><stop offset="1" stopColor="#4f8a68"/></linearGradient>
      </defs>
      <ellipse cx="100" cy="130" rx="58" ry="9" fill="#6b3a26" opacity="0.10"/>
      <path d="M96 40 C 80 68 68 84 68 102 a28 28 0 0 0 56 0 C 124 84 112 68 96 40 Z" fill="url(#dr1)"/>
      <ellipse cx="86" cy="98" rx="8" ry="13" fill="#ffffff" opacity="0.30" transform="rotate(-14 86 98)"/>
      <path d="M138 96 C 154 84 162 66 158 48 C 140 56 130 74 138 96 Z" fill="url(#dr2)"/>
      <path d="M138 96 C 146 78 152 62 157 52" stroke="#3c6e52" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
    </svg>
  );
}

const ART: Record<ArtKind, () => React.ReactElement> = {
  stones: Stones,
  lotus: Lotus,
  bottle: Bottle,
  candle: Candle,
  scissors: Scissors,
  drop: Drop,
};

export function artTone(kind: ArtKind) {
  return TONE[kind];
}

export default function ServiceArt({kind, className = ''}: {kind: ArtKind; className?: string}) {
  const Art = ART[kind];
  return (
    <div className={`${TONE[kind]} ${className}`}>
      <Art />
    </div>
  );
}
