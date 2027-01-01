import Link from 'next/link';
import { Brand } from '@/components/Brand';
import DemoButton from '@/components/DemoButton';

function ProductPreview() {
  return <div className="product-preview" aria-label="Illustrative ContextDesk workspace preview">
    <div className="preview-top"><span className="preview-dots"><i/><i/><i/></span><span>ContextDesk / Workspace</span><span className="preview-live">Preview</span></div>
    <div className="preview-body">
      <div className="preview-side"><div className="preview-label">WORKSPACES</div>
        <div className="preview-selected"><span className="mini-square">A</span> Acme Technologies</div>
        <div className="preview-other"><span className="mini-square muted">N</span> Nova Industries</div>
        <div className="preview-label lower">DOCUMENTS</div>
        <div className="preview-file">▤ &nbsp; Leave policy</div><div className="preview-file">▤ &nbsp; Remote work</div>
        <div className="preview-file">▤ &nbsp; Expenses</div>
      </div>
      <div className="preview-chat"><div className="preview-heading">Workspace conversation</div>
        <div className="preview-question">How many annual leave days am I entitled to?</div>
        <div className="preview-answer"><span className="answer-label">CONTEXTDESK</span>
          Acme employees receive <strong>24 annual leave days</strong> per calendar year. <span className="citation-pill">[1]</span>
        </div>
        <div className="preview-source">▤ &nbsp; Leave and Attendance Policy</div>
        <div className="preview-input">Ask about your documents <span>↑</span></div>
      </div>
    </div>
  </div>;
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
