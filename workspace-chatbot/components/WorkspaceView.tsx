'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, json } from '@/lib/api-client';
import type { Citation, Document, Task, ToolCall } from '@/types';
import ChatWindow from './ChatWindow';
import Modal from './Modal';

type Source = { document_id: string; filename: string; chunk_index: number; similarity: number; preview: string };
type Data = { documents: Document[]; tasks: Task[]; toolCalls: ToolCall[] };
export default function WorkspaceView({ workspaceId, workspaceName, demo, activity, onActivity, sidebarOnly = false }: {
  workspaceId: string; workspaceName: string; demo: boolean; activity: number; onActivity: () => void; sidebarOnly?: boolean;
}) {
  if (sidebarOnly) return <Sidebar workspaceId={workspaceId} demo={demo} activity={activity}/>;
  return <MainWorkspace workspaceId={workspaceId} workspaceName={workspaceName} activity={activity} onActivity={onActivity}/>;
}
function useWorkspaceData(workspaceId: string, activity: number) {
  const [data, setData] = useState<Data>({ documents: [], tasks: [], toolCalls: [] });
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(v => v + 1), []);
  useEffect(() => {
    const controller = new AbortController(), query = '?workspaceId=' + workspaceId;
    Promise.all([
      api<{ documents: Document[] }>('/api/documents' + query, { signal: controller.signal }),
      api<{ tasks: Task[] }>('/api/tasks' + query, { signal: controller.signal }),
      api<{ toolCalls: ToolCall[] }>('/api/tool-calls' + query, { signal: controller.signal }),
    ]).then(([docs, tasks, calls]) => { setData({ ...docs, ...tasks, ...calls }); setError(''); })
      .catch(err => { if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Unable to load workspace.'); });
    return () => controller.abort();
  }, [workspaceId, version, activity]);
  const updateTask = useCallback((id: string, completedAt: string | null) => {
    setData(current => ({ ...current, tasks: current.tasks.map(t => t.id === id ? { ...t, completed_at: completedAt } : t) }));
  }, []);
  return { data, error, refresh, updateTask };
}
function Sidebar({ workspaceId, demo, activity }: { workspaceId: string; demo: boolean; activity: number }) {
  const { data, error, refresh, updateTask } = useWorkspaceData(workspaceId, activity);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  async function upload(file: File) {
    setBusy(true); setNotice('');
    try {
      const form = new FormData(); form.append('workspaceId', workspaceId); form.append('file', file);
      const result = await api<{ duplicate: boolean }>('/api/upload', { method: 'POST', body: form });
      setNotice(result.duplicate ? 'This document already exists.' : 'Document added.'); refresh();
    } catch (err) { setNotice(err instanceof Error ? err.message : 'Upload failed.'); }
    finally { setBusy(false); }
  }
  async function removeDocument(doc: Document) {
    if (!window.confirm('Delete ' + doc.filename + ' and its indexed text?')) return;
    try { await api('/api/documents/' + doc.id + '?workspaceId=' + workspaceId, { method: 'DELETE' }); refresh(); }
    catch (err) { setNotice(err instanceof Error ? err.message : 'Deletion failed.'); }
  }
  async function taskAction(task: Task, action: 'toggle' | 'delete') {
    if (action === 'delete' && !window.confirm('Delete this task?')) return;
    if (action === 'toggle') updateTask(task.id, task.completed_at ? null : new Date().toISOString());
    try {
      await api('/api/tasks/' + task.id + (action === 'delete' ? '?workspaceId=' + workspaceId : ''),
        action === 'delete' ? { method: 'DELETE' } : json('PATCH', { workspaceId, completed: !task.completed_at }));
      refresh();
    } catch (err) {
      if (action === 'toggle') updateTask(task.id, task.completed_at ?? null);
      setNotice(err instanceof Error ? err.message : 'Task update failed.');
    }
  }
  return <>
    <button className="mobile-panel-toggle" aria-expanded={expanded} aria-controls="workspace-details" onClick={() => setExpanded(!expanded)}>Documents &amp; tasks <span>{expanded ? "−" : "+"}</span></button>
    <div id="workspace-details" className={"mobile-collapsible" + (expanded ? " is-open" : "")}>
    <div className="nav-section"><div className="nav-heading"><span>Documents</span><span className="count">{data.documents.length}</span></div>
      {!demo && <label className="upload-button">{busy ? 'Uploading…' : '+ Upload document'}
        <input type="file" accept=".pdf,.txt,.md" disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ''; }}/></label>}
      {!data.documents.length && <p className="subtle">No documents yet.</p>}
      <ul className="nav-list">{data.documents.map(d => <li key={d.id}><span className="file-icon">▤</span><span className="truncate" title={d.filename}>{d.filename}</span>
        {!demo && <button className="icon-button" onClick={() => removeDocument(d)} aria-label={'Delete ' + d.filename}>×</button>}</li>)}</ul>
    </div>
    <div className="nav-section"><div className="nav-heading"><span>Tasks</span><span className="count">{data.tasks.length}</span></div>
      {!data.tasks.length && <p className="subtle">Ask ContextDesk to create a task.</p>}
      <ul className="nav-list task-list">{data.tasks.map(t => <li key={t.id}>
        <input type="checkbox" checked={Boolean(t.completed_at)} onChange={() => taskAction(t, 'toggle')} aria-label={'Complete ' + t.title}/>
        <span className={t.completed_at ? 'completed' : ''}>{t.title}</span>
        <button className="icon-button" onClick={() => taskAction(t, 'delete')} aria-label={'Delete ' + t.title}>×</button>
      </li>)}</ul>
    </div>
    {(notice || error) && <p className="inline-error" role="status">{notice || error}</p>}
    </div>
  </>;
}
function MainWorkspace({ workspaceId, workspaceName, activity, onActivity }: { workspaceId: string; workspaceName: string; activity: number; onActivity: () => void }) {
  const [sources, setSources] = useState<Source[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState<Citation | null>(null);
  const [sourceText, setSourceText] = useState('');
  const [sourceError, setSourceError] = useState('');
  const [calls, setCalls] = useState<ToolCall[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    api<{ toolCalls: ToolCall[] }>('/api/tool-calls?workspaceId=' + workspaceId, { signal: controller.signal })
      .then(d => setCalls(d.toolCalls)).catch(() => {});
    return () => controller.abort();
  }, [workspaceId, activity]);
  async function openSource(c: Citation) {
    setSelected(c); setSourceText(c.excerpt ?? ''); setSourceError('');
    if (c.excerpt) return;
    try {
      const data = await api<{ content: string }>('/api/documents/' + c.document_id + '/source?workspaceId=' + workspaceId + '&index=' + c.chunk_index);
      setSourceText(data.content);
    } catch { setSourceError('This source is no longer available.'); }
  }
  return <><main className="workspace-main"><ChatWindow workspaceId={workspaceId} workspaceName={workspaceName} onActivity={onActivity} onSource={openSource} onRetrieval={setSources}/></main>
    <aside className="source-panel"><div className="eyebrow">EVIDENCE</div><h2>Sources &amp; activity</h2>
      <button className="mobile-panel-toggle" aria-expanded={expanded} aria-controls="source-details" onClick={() => setExpanded(!expanded)}>{expanded ? "Hide evidence" : "Show evidence"} <span>{expanded ? "−" : "+"}</span></button>
      <div id="source-details" className={"mobile-collapsible" + (expanded ? " is-open" : "")}>
      <p className="subtle">Inspect the passages used for the latest answer.</p>
      {!sources.length ? <div className="empty-source">Sources appear after you ask a question.</div>
        : sources.map((s, i) => <button key={s.document_id + '-' + s.chunk_index} className="source-card"
          onClick={() => openSource({ n: i + 1, document_id: s.document_id, filename: s.filename, chunk_index: s.chunk_index, excerpt: s.preview })}>
          <strong>[{i + 1}] {s.filename}</strong><span>{s.preview}</span><small>Similarity {s.similarity.toFixed(3)}</small>
        </button>)}
      <div className="activity-list"><div className="eyebrow">TOOL ACTIVITY</div>
        {!calls.length ? <p className="subtle">No tool activity yet.</p> : calls.slice(0, 12).map(c =>
          <div key={c.id} className="activity-row"><span>{c.tool_name.replaceAll('_', ' ')}</span><small>{c.status}</small></div>)}
      </div>
      </div>
    </aside>
    {selected && <Modal title={selected.filename} onClose={() => setSelected(null)}>
      <div className="source-detail"><div className="eyebrow">SUPPORTING EXCERPT · CHUNK {selected.chunk_index + 1}</div>
        <p>{sourceError || sourceText || 'Loading source…'}</p></div>
    </Modal>}
  </>;
}
