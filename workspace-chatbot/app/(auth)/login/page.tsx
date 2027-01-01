import AuthForm from '@/components/AuthForm';
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ link?: string; expired?: string }> }) {
  const query = await searchParams;
  const notice = query.link === 'expired' ? 'This authentication link is invalid or expired. Request a new one.'
    : query.expired ? 'Your session has expired. Please sign in again.' : undefined;
  return <AuthForm mode="login" notice={notice}/>;
}
