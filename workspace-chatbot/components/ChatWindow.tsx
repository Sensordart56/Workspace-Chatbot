'use client';
import { useEffect, useRef, useState } from 'react';
import { api, json } from '@/lib/api-client';
import type { ChatMessage, Citation } from '@/types';
import { suggestedQuestions } from '@/lib/demo-content';
import RichText from './RichText';

type Source = { document_id: string; filename: string; chunk_index: number; similarity: number; preview: string };
type Tool = { name: string; status: 'success' | 'error'; result: Record<string, unknown> };
type Reply = { answer: string; citations: Citation[]; toolCalls: Tool[]; retrieval: { chunks: Source[] } };
type Message = { role: 'user' | 'assistant'; content: string; citations?: Citation[] | null; tools?: Tool[] };

export default function ChatWindow({ workspaceId, workspaceName, onActivity, onSource, onRetrieval }: {
  workspaceId: string; workspaceName: string; onActivity: () => void; onSource: (c: Citation) => void; onRetrieval: (s: Source[]) => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<number | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    api<{ messages: ChatMessage[] }>('/api/chat/history?workspaceId=' + workspaceId, { signal: controller.signal })
      .then(data => { setMessages(data.messages); setLoading(false); })
      .catch(() => { if (!controller.signal.aborted) { setError('Unable to load conversation history.'); setLoading(false); } });
    return () => controller.abort();
  }, [workspaceId]);
  useEffect(() => { if (messages.length) end.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy]);

  async function send(event: React.FormEvent) {
    event.preventDefault(); const message = input.trim();
    if (!message || busy) return;
    setInput(''); setError(''); setBusy(true);
    setMessages(old => [...old, { role: 'user', content: message }]);
    try {
      const data = await api<Reply>('/api/chat', json('POST', { workspaceId, message }));
      setMessages(old => [...old, { role: 'assistant', content: data.answer, citations: data.citations, tools: data.toolCalls }]);
      onRetrieval(data.retrieval.chunks); onActivity();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to answer.'); }
    finally { setBusy(false); }
  }
  async function confirmSummary(summary: string) {
    try {
      await api('/api/summaries/send', json('POST', { workspaceId, summary, confirm: true }));
      setError('Summary confirmed. Check the activity log for its status.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to send summary.'); }
  }
  async function copy(text: string, index: number) {
    try { await navigator.clipboard.writeText(text); setCopied(index); }
    catch { setError('Copy is unavailable in this browser.'); }
  }
  return <section className="chat-panel">
    <div className="panel-title"><div><div className="eyebrow workspace-label">{workspaceName}</div><h2>Ask your workspace</h2></div><span className="live-label"><i/> Workspace scoped</span></div>
    <div className="chat-scroll">
      {loading && <p className="subtle">Loading conversation…</p>}
      {!loading && !messages.length && <div className="chat-empty">
        <div className="empty-mark" aria-hidden="true">✳</div><h3>Start with a question</h3>
        <p>Ask about your documents, then inspect the sources behind each answer.</p>
        <div className="suggestions">{suggestedQuestions.map(q => <button key={q} onClick={() => setInput(q)}>{q} <span>↗</span></button>)}</div>
      </div>}
      {messages.map((m, i) => <article className={'message ' + m.role} key={i}>
        <div className="message-label">{m.role === 'user' ? 'You' : 'ContextDesk'}</div>
        {m.role === 'user' ? <p className="user-text">{m.content}</p> : <>
          <RichText text={m.content} citations={m.citations ?? []} onSource={onSource}/>
          {m.citations?.length ? <div className="source-chips">{m.citations.map(c =>
            <button key={c.n} className="source-chip" onClick={() => onSource(c)}>▤ {c.filename} [{c.n}]</button>)}</div> : null}
          {m.tools?.map((tool, j) => <div className="tool-result" key={j}>
            <strong>{tool.name === 'save_task' ? 'Task action' : 'Summary preview'}</strong>
            {tool.status === 'error' ? <p>{String(tool.result.error ?? 'Action failed.')}</p>
              : tool.result.requiresConfirmation ? <><p>{String(tool.result.preview)}</p>
                {tool.result.simulated ? <small>Simulated in demo mode. No message was sent.</small>
                  : <button className="button secondary small" onClick={() => confirmSummary(String(tool.result.preview))}>Confirm send</button>}</>
              : <p>Task saved to this workspace.</p>}
          </div>)}
          <button className="quiet-button" onClick={() => copy(m.content, i)}>{copied === i ? 'Copied' : 'Copy answer'}</button>
        </>}
      </article>)}
      {busy && <p className="subtle" role="status">Retrieving sources and preparing an answer…</p>}
      <div ref={end}/>
    </div>
    <form className="composer" onSubmit={send}>
      {error && <p className="inline-error" role="alert">{error}</p>}
      <label className="sr-only" htmlFor="question">Ask a question</label>
      <textarea id="question" value={input} onChange={e => setInput(e.target.value)} placeholder="Ask a question about your documents…" maxLength={4000} rows={2}/>
      <div className="composer-bottom"><span>Answers use the active workspace</span><button className="button primary small" disabled={busy || !input.trim()}>{busy ? 'Working…' : 'Send ↑'}</button></div>
    </form>
  </section>;
}
