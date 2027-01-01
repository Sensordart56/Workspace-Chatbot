'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, json } from '@/lib/api-client';
import type { Workspace } from '@/types';
import { Brand } from './Brand';
import Modal from './Modal';
import WorkspaceView from './WorkspaceView';

type Action = 'create' | 'rename' | 'delete';
export default function Dashboard() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeId, setActiveId] = useState('');
  const [demo, setDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [activity, setActivity] = useState(0);
  const onActivity = useCallback(() => setActivity(v => v + 1), []);
  const active = workspaces.find(w => w.id === activeId);
  type WorkspaceResponse = { workspaces: Workspace[]; isDemo: boolean };
  const applyWorkspaces = useCallback((data: WorkspaceResponse, preferred?: string) => {
    setWorkspaces(data.workspaces); setDemo(data.isDemo);
    const saved = preferred || localStorage.getItem('contextdesk_workspace') || '';
    const id = data.workspaces.some(w => w.id === saved) ? saved : data.workspaces[0]?.id ?? '';
    setActiveId(id);
    if (id) localStorage.setItem('contextdesk_workspace', id);
    else localStorage.removeItem('contextdesk_workspace');
    setError('');
  }, []);
  const refresh = useCallback(async (preferred?: string) => {
    try { applyWorkspaces(await api<WorkspaceResponse>('/api/workspaces'), preferred); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to load workspaces.'); }
    finally { setLoading(false); }
  }, [applyWorkspaces]);
  useEffect(() => {
    const controller = new AbortController();
    api<WorkspaceResponse>('/api/workspaces', { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) applyWorkspaces(data); })
      .catch(err => { if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Unable to load workspaces.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [applyWorkspaces]);

  async function leave() {
    setBusy(true);
    try {
      if (demo) await api('/api/demo/exit', { method: 'POST' });
      else {
        const { createBrowserClient } = await import('@/lib/supabase-browser');
        const { error: e } = await createBrowserClient().auth.signOut();
        if (e) throw e;
      }
      localStorage.removeItem('contextdesk_workspace'); router.push('/'); router.refresh();
    } catch { setError('Unable to sign out. Please try again.'); }
    finally { setBusy(false); }
  }
  async function reset() {
    if (!window.confirm('Reset both demo workspaces and remove their conversations and tasks?')) return;
    setBusy(true);
    try { await api('/api/demo/reset', { method: 'POST' }); await refresh(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to reset demo.'); }
    finally { setBusy(false); }
  }
  async function change(name: string) {
    setBusy(true);
    try {
      if (action === 'delete' && active) {
        await api('/api/workspaces/' + active.id, { method: 'DELETE' }); await refresh();
      } else if (action === 'rename' && active) {
        await api('/api/workspaces/' + active.id, json('PATCH', { name })); await refresh(active.id);
      } else if (action === 'create') {
        const data = await api<{ workspace: Workspace }>('/api/workspaces', json('POST', { name }));
        await refresh(data.workspace.id);
      }
      setAction(null);
    } catch (err) { setError(err instanceof Error ? err.message : 'Workspace change failed.'); }
    finally { setBusy(false); }
  }
  return <div className="app-shell">
    <header className="app-header"><Brand/><div className="app-header-actions">
      {demo && <><span className="demo-badge">Demo session</span><Link className="quiet-button" href="/signup">Create account</Link><button className="quiet-button" disabled={busy} onClick={reset}>Reset demo</button></>}
      <button className="button secondary small" disabled={busy} onClick={leave}>{demo ? 'Exit demo' : 'Sign out'}</button>
    </div></header>
    {error && <div className="app-alert" role="alert">{error} <button className="quiet-button" onClick={() => refresh()}>Retry</button></div>}
    <div className="app-grid">
      <aside className="workspace-nav">
        <div className="eyebrow">WORKSPACE</div>
        {loading ? <p className="subtle">Loading workspaces…</p> : <>
          <label className="sr-only" htmlFor="workspace-select">Select workspace</label>
          <select id="workspace-select" value={activeId} onChange={e => {
            setActiveId(e.target.value); localStorage.setItem('contextdesk_workspace', e.target.value);
          }} disabled={!workspaces.length}>
            {!workspaces.length && <option value="">No workspaces</option>}
            {workspaces.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          {!demo && <div className="workspace-actions">
            <button className="quiet-button" onClick={() => setAction('create')}>+ New</button>
            {active && <><button className="quiet-button" onClick={() => setAction('rename')}>Rename</button>
              <button className="quiet-button danger-text" onClick={() => setAction('delete')}>Delete</button></>}
          </div>}
        </>}
        {active && <WorkspaceView key={active.id} workspaceId={active.id} workspaceName={active.name} demo={demo} activity={activity} onActivity={onActivity} sidebarOnly/>}
      </aside>
      {active ? <WorkspaceView key={'main-' + active.id} workspaceId={active.id} workspaceName={active.name} demo={demo} activity={activity} onActivity={onActivity}/>
        : <main className="workspace-empty"><h1>{loading ? 'Opening workspace…' : 'No workspace selected'}</h1>
          {!loading && !demo && <button className="button primary" onClick={() => setAction('create')}>Create workspace</button>}</main>}
    </div>
    {action && <WorkspaceModal key={action + (active?.id ?? '')} action={action} current={active?.name ?? ''} busy={busy}
      onClose={() => setAction(null)} onSubmit={change}/>}
  </div>;
}

function WorkspaceModal({ action, current, busy, onClose, onSubmit }: {
  action: Action; current: string; busy: boolean; onClose: () => void; onSubmit: (name: string) => void;
}) {
  const [name, setName] = useState(action === 'rename' ? current : '');
  return <Modal title={action === 'create' ? 'New workspace' : action === 'rename' ? 'Rename workspace' : 'Delete workspace'} onClose={onClose}>
    <form className="form-stack" onSubmit={e => { e.preventDefault(); onSubmit(name.trim()); }}>
      {action === 'delete' ? <p>Delete <strong>{current}</strong> and its documents, conversations and tasks? This cannot be undone.</p>
        : <label>Workspace name<input autoFocus maxLength={100} required value={name} onChange={e => setName(e.target.value)}/></label>}
      <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button>
        <button className={'button ' + (action === 'delete' ? 'danger' : 'primary')} disabled={busy || (action !== 'delete' && !name.trim())}>
          {busy ? 'Working…' : action === 'delete' ? 'Delete workspace' : 'Save workspace'}</button></div>
    </form>
  </Modal>;
}
