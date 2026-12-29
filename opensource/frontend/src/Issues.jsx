import { useEffect, useState } from 'react';

const STATUSES = ['PLANNED', 'IN_PROGRESS', 'PR_OPEN', 'COMPLETED', 'ABANDONED'];

export default function Issues({ api, repos, mine, status = '', repo = 0 }) {
  const [filters, setFilters] = useState({ repositoryId: repo, q: '', label: '', assignee: '', status, state: mine ? 'all' : 'open' });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let stale = false;
    setResult(null);
    api(`/api/issues?${new URLSearchParams({ ...filters, mine: !!mine, page })}`)
      .then(r => { if (!stale) setResult(r); })
      .catch(e => { if (!stale) setError(e.message); });
    return () => { stale = true; };
  }, [filters, page, version]);

  async function act(action) {
    setBusy(true);
    setError('');
    try { await action(); setVersion(v => v + 1); }
    catch (e) { setError(e.message); }
    setBusy(false);
  }
  const sync = () => act(async () => {
    for (const r of repos.filter(r => !+filters.repositoryId || r.id === +filters.repositoryId))
      await api(`/api/issues/sync?repositoryId=${r.id}`, 'POST');
  });
  const setStatus = (i, status) => act(() => api(`/api/contributions/${i.repository_id}/${i.number}`,
    status ? 'PUT' : 'DELETE', status ? { status } : undefined));
  function search(e) {
    e.preventDefault();
    setFilters(Object.fromEntries(new FormData(e.target)));
    setPage(1);
    setError('');
  }

  return (
    <section>
      <h2>{mine ? 'My issues' : 'Discover issues'}</h2>
      <form onSubmit={search}>
        <select name="repositoryId" defaultValue={repo}><option value="0">All repositories</option>
          {repos.map(r => <option key={r.id} value={r.id}>{r.full_name}</option>)}</select>
        <input name="q" placeholder="Search" />
        <input name="label" placeholder="Label" />
        <input name="assignee" placeholder="Assignee" />
        <select name="status" defaultValue={filters.status}>
          <option value="">Any contribution status</option>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
        <select name="state" defaultValue={filters.state}>
          <option>open</option><option>closed</option><option>all</option></select>
        <button>Apply</button>
      </form>
      {!mine && <button disabled={busy} onClick={sync}>{busy ? 'Working…' : 'Sync from GitHub'}</button>}
      {error && <p role="alert">{error}</p>}
      {!result && !error && <p>Loading…</p>}
      {result?.total === 0 && <p>No issues found.{!mine && ' Track a repository, then sync.'}</p>}
      {result?.items.map(i => (
        <article key={`${i.repository_id}-${i.number}`}>
          <details>
            <summary>{i.repository} #{i.number}: {i.title} ({i.state})</summary>
            <p>By {i.author} · created {new Date(i.created_at).toLocaleDateString()} · updated {new Date(i.updated_at).toLocaleDateString()}</p>
            <p>Labels: {i.labels.join(', ') || 'none'} · Assignees: {i.assignees.join(', ') || 'none'}</p>
            <p style={{ whiteSpace: 'pre-wrap' }}>{i.body || 'No description.'}</p>
            <a href={i.html_url} target="_blank" rel="noreferrer">Open on GitHub</a>
          </details>
          <select disabled={busy} value={i.status || ''} onChange={e => setStatus(i, e.target.value)}>
            <option value="">Not tracked</option>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </article>
      ))}
      {result && <p>
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button> Page {page}{' '}
        <button disabled={page * 20 >= result.total} onClick={() => setPage(page + 1)}>Next</button>
      </p>}
    </section>
  );
}
