import Link from 'next/link';
import { Brand } from '@/components/Brand';
import DemoButton from '@/components/DemoButton';

const steps = [
  { title: 'Choose a workspace', text: 'The demo opens two independent fictional organisations. Switch between them using the workspace selector. Each has its own documents, conversations and tasks.' },
  { title: 'Ask a question', text: 'Try “How many annual leave days do Acme employees receive?” ContextDesk retrieves passages from the selected workspace and answers using those passages.' },
  { title: 'Inspect the evidence', text: 'Open a numbered citation or a source in the evidence panel to read the supporting excerpt. The source panel also shows retrieval and tool activity.' },
  { title: 'Create a task', text: 'Ask “Create a task to review the leave policy.” The task appears in the workspace sidebar, where you can complete or delete it.' },
  { title: 'Explore safely', text: 'Guest sessions expire after one hour and have usage limits. Summary sends are simulated in the demo. Reset restores the fictional data.' },
];
export default function Walkthrough() {
  return <div className="landing"><header className="site-header"><div className="header-inner"><Brand/>
    <nav><Link href="/">Home</Link><Link className="button secondary small" href="/login">Sign in</Link></nav></div></header>
    <main className="walkthrough wrap"><div className="eyebrow">GUIDED WALKTHROUGH</div>
      <h1>Explore ContextDesk</h1><p className="lead">A quick tour of the workspace, evidence and action workflow.</p>
      <section className="recorded-example"><div className="eyebrow">RECORDED EXAMPLE · FICTIONAL DATA</div>
        <h2>How an answer is verified</h2><p><strong>Question</strong> · How many annual leave days do Acme employees receive?</p>
        <p><strong>Example answer</strong> · Acme employees receive 24 annual leave days per calendar year.</p>
        <details><summary>Read the supporting excerpt</summary><p>Leave and Attendance Policy — Acme employees receive 24 annual leave days per calendar year. Submit planned leave in the People Portal at least five working days ahead.</p></details>
        <small>This is a recorded illustration. The live demo generates answers using the configured AI service.</small></section>
      <div className="tour-steps">{steps.map((step, index) => <article key={step.title}>
        <span className="feature-number">{String(index + 1).padStart(2, '0')}</span>
        <div><h2>{step.title}</h2><p>{step.text}</p></div>
      </article>)}</div><DemoButton/>
    </main></div>;
}
