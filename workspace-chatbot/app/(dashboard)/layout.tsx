import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAuthedUser } from '@/lib/auth';
import { UnauthorizedError } from '@/lib/errors';
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  try { await getAuthedUser(); }
  catch (error) {
    if (error instanceof UnauthorizedError) redirect('/login?expired=1');
    return <main className="notice-page"><h1>Workspace temporarily unavailable</h1>
      <p>We couldn’t verify your session. Please try again.</p><Link className="button primary" href="/app">Retry</Link>
      <Link className="text-link" href="/">Return home</Link></main>;
  }
  return children;
}
