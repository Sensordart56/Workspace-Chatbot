import Link from 'next/link';
import { Brand } from '@/components/Brand';
import DemoButton from '@/components/DemoButton';
export default function DemoPage() {
  return <div className="landing"><header className="site-header"><div className="header-inner"><Brand/>
    <nav><Link href="/walkthrough">Guided walkthrough</Link><Link className="button secondary small" href="/login">Sign in</Link></nav></div></header>
    <main className="walkthrough wrap"><div className="eyebrow">RECRUITER DEMO</div><h1>Explore a private workspace</h1>
      <p className="lead">Start a disposable session with two fictional organisations. No account or API key is required.</p>
      <div className="hero-actions"><DemoButton/><Link className="button secondary" href="/walkthrough">View recorded walkthrough</Link></div>
      <p className="hero-note">Sessions expire after one hour. External sends are simulated.</p></main></div>;
}
