import { useEffect, useState } from 'react';

export default function Sync({ api, onSynced }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => api('/api/sync').then(setRows).catch(e => setError(e.message));
  useEffect(() => { load(); const timer = setInterval(load, 10000); return () => clearInterval(timer); }, []);
  const latest = rows?.map(r => r.last_success_at || '').sort().at(-1);
  useEffect(() => { if (latest) onSynced(); }, [latest]);

  async function run(id) {
    setBusy(true);
    setError('');
    try { await api(`/api/sync?repositoryId=${id}`, 'POST'); }
    catch (e) { setError(e.message); }
    await load();
    setBusy(false);
  }
  return (
    <section>
      {error && <p role="alert">{error}</p>}
      {!rows && !error && <p>Loading…</p>}
      {rows?.length === 0 && <p>Track a repository to sync.</p>}
      {[...new Map(rows?.map(r => [r.id, r.full_name]))].map(([id, name]) => <details key={id}>
        <summary>{name} <button disabled={busy} onClick={() => run(id)}>{busy ? 'Syncing…' : 'Sync now'}</button></summary>
        {rows.filter(r => r.id === id).map(r => <p key={r.job}>
          {r.job || 'Never synced'} {r.status}
          {r.last_success_at && ` · last ${new Date(r.last_success_at).toLocaleString()}`} {r.error}
        </p>)}
      </details>)}
    </section>
  );
}
