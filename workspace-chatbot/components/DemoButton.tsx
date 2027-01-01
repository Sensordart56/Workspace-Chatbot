'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export default function DemoButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function start() {
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/demo/start', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Demo unavailable.');
      router.push('/app'); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : 'Demo unavailable.'); }
    finally { setBusy(false); }
  }
  return <div className="demo-action">
    <button className="button primary" onClick={start} disabled={busy}>{busy ? 'Preparing your workspace…' : 'Try demo'} <span aria-hidden="true">→</span></button>
    {error && <p className="inline-error" role="alert">{error} <a href="/walkthrough">View guided walkthrough</a></p>}
  </div>;
}
