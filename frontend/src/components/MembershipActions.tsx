'use client';

import {useRouter} from 'next/navigation';
import {useState} from 'react';

export function SubscribeButton({planId, label, signedIn, loginHref}: {planId: string; label: string; signedIn: boolean; loginHref: string}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!signedIn) {
          router.push(loginHref);
          return;
        }
        setBusy(true);
        try {
          await fetch('/api/memberships/subscribe', {
            method: 'POST',
            headers: {'content-type': 'application/json'},
            body: JSON.stringify({planId}),
          });
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
      className="w-full bg-souk-emerald text-souk-ivory rounded-full px-6 py-3 font-extrabold hover:bg-souk-emerald-deep active:scale-95 transition-all disabled:opacity-40"
    >
      {label}
    </button>
  );
}

export function CancelMembershipButton({membershipId, label}: {membershipId: string; label: string}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await fetch(`/api/memberships/${membershipId}/cancel`, {method: 'POST'});
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
      className="w-full rounded-full border-2 border-red-300 text-red-700 px-6 py-3 font-extrabold hover:bg-red-50 active:scale-95 transition-all disabled:opacity-40"
    >
      {label}
    </button>
  );
}
