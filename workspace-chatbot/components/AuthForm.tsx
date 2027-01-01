'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { z } from 'zod';
import { createBrowserClient } from '@/lib/supabase-browser';
import { Brand } from './Brand';

type Mode = 'login' | 'signup' | 'forgot' | 'reset';
const headings = { login: 'Sign in', signup: 'Create your account', forgot: 'Reset your password', reset: 'Choose a new password' };
export default function AuthForm({ mode, notice }: { mode: Mode; notice?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(''); setMessage('');
    const emailValid = z.string().email().safeParse(email).success;
    if (mode !== 'reset' && !emailValid) { setError('Enter a valid email address.'); return; }
    if (mode !== 'forgot' && password.length < 8) { setError('Use at least 8 characters for your password.'); return; }
    if ((mode === 'signup' || mode === 'reset') && password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try {
      const auth = createBrowserClient().auth;
      if (mode === 'forgot') {
        const { error: e } = await auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/auth/callback?next=/reset-password' });
        if (e) throw e;
        setMessage('If an account exists for this address, a reset link has been sent.');
      } else if (mode === 'reset') {
        const { error: e } = await auth.updateUser({ password });
        if (e) throw e;
        setMessage('Password updated. You can open your workspace.');
        router.refresh();
      } else if (mode === 'signup') {
        const { data, error: e } = await auth.signUp({ email, password,
          options: { emailRedirectTo: window.location.origin + '/auth/callback?next=/app' } });
        if (e) throw e;
        if (!data.session) setMessage('Check your email to confirm your account before signing in.');
        else { await fetch('/api/demo/exit', { method: 'POST' }); router.push('/app'); router.refresh(); }
      } else {
        const { error: e } = await auth.signInWithPassword({ email, password });
        if (e) throw e;
        await fetch('/api/demo/exit', { method: 'POST' });
        router.push('/app'); router.refresh();
      }
    } catch {
      setError(mode === 'login' ? 'Sign-in failed. Check your details or try again later.' :
        mode === 'reset' ? 'The recovery session may have expired. Request a new link.' : 'The request could not be completed. Please try again.');
    } finally { setBusy(false); }
  }
  return <main className="auth-page"><div className="auth-card">
    <Brand/><h1>{headings[mode]}</h1>
    <p className="subtle">{mode === 'login' ? 'Open your knowledge workspace.' : mode === 'signup' ? 'Create a private workspace for your documents.' : mode === 'forgot' ? 'Request a secure recovery link.' : 'Set a new password for your account.'}</p>
    {notice && <p className="inline-error" role="alert">{notice}</p>}
    <form onSubmit={submit} className="form-stack">
      {mode !== 'reset' && <label>Email address<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)}/></label>}
      {mode !== 'forgot' && <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} value={password} onChange={e => setPassword(e.target.value)}/></label>}
      {(mode === 'signup' || mode === 'reset') && <label>Confirm password<input type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)}/></label>}
      {error && <p className="inline-error" role="alert">{error}</p>}
      {message && <p className="success-message" role="status">{message}</p>}
      <button className="button primary" disabled={busy}>{busy ? 'Please wait…' : headings[mode]}</button>
    </form>
    {mode === 'reset' && message && <Link className="text-link" href="/app">Open workspace →</Link>}
    <div className="auth-links">
      {mode === 'login' ? <><Link href="/forgot-password">Forgot password?</Link><Link href="/signup">Create account</Link></>
        : <Link href="/login">Back to sign in</Link>}
    </div>
  </div></main>;
}
