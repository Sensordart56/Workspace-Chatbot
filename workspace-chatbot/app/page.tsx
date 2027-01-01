import Link from 'next/link';
import Image from 'next/image';
import { Brand } from '@/components/Brand';
import DemoButton from '@/components/DemoButton';

function ProductPreview() {
  return <figure className="product-preview">
    <Image src="/dashboard-preview.webp" width={1440} height={900} priority unoptimized
      alt="ContextDesk workspace showing a fictional leave-policy answer and its cited sources"/>
    <figcaption>Workspace example · fictional data</figcaption>
  </figure>;
}

export default function Home() {
  return <div className="landing">
    <header className="site-header"><div className="header-inner">
      <Brand/><nav aria-label="Main navigation"><a href="#how-it-works">How it works</a>
        <a href="https://github.com/Sensordart56/Workspace-Chatbot" target="_blank" rel="noreferrer">GitHub ↗</a>
        <Link className="button secondary small" href="/login">Sign in</Link></nav>
    </div></header>
    <main>
      <section className="hero wrap">
        <div className="hero-copy"><div className="eyebrow"><span className="status-dot"/> MULTI-WORKSPACE KNOWLEDGE</div>
          <h1>Ask your documents.<br/><em>Verify every answer.</em></h1>
          <p>ContextDesk brings document-grounded answers, source citations and practical actions into an isolated workspace.</p>
          <div className="hero-actions"><DemoButton/><Link className="button secondary" href="/signup">Create account</Link></div>
          <div className="hero-note">Explore a private demo workspace without signing up.</div>
        </div>
        <ProductPreview/>
      </section>
      <section className="feature-section" id="how-it-works"><div className="wrap">
        <div className="section-intro"><div className="eyebrow">HOW IT WORKS</div><h2>From documents to decisions</h2></div>
        <div className="feature-grid">
          <article><span className="feature-number">01</span><h3>Organise by workspace</h3>
            <p>Keep documents, conversations and tasks scoped to the workspace that owns them.</p></article>
          <article><span className="feature-number">02</span><h3>Ask with evidence</h3>
            <p>Retrieve relevant passages and inspect the supporting excerpt for each citation.</p></article>
          <article><span className="feature-number">03</span><h3>Turn answers into action</h3>
            <p>Create and manage tasks, or review a summary before any authorised external send.</p></article>
        </div>
        <div className="walkthrough-link"><span>Prefer a guided tour?</span> <Link href="/walkthrough">View the 90-second walkthrough →</Link></div>
      </div></section>
    </main>
    <footer className="site-footer wrap"><Brand compact/><span>Multi-Workspace AI Knowledge Assistant</span></footer>
  </div>;
}
