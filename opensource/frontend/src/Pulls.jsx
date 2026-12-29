import { useEffect, useState } from 'react';

export default function Pulls({ api, repos }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api(`/api/pulls?page=${page}`).then(setData).catch(e => setMessage(e.message));
  useEffect(() => { load(); }, [page]);

  async function sync() {
    setBusy(true);
    setMessage('');
    try {
      for (const r of repos) await api(`/api/pulls/sync?repositoryId=${r.id}`, 'POST');
    } catch (e) { setMessage(e.message); }
    await load();
    setBusy(false);
  }

  return (
    <section>
      <h2>Pull requests</h2>
      <button disabled={busy} onClick={sync}>{busy ? 'Syncing…' : 'Sync from GitHub'}</button>
      {message && <p role="alert">{message}</p>}
      {!data && !message && <p>Loading…</p>}
      {data?.total === 0 && <p>No pull requests yet. Sync to fetch them.</p>}
      {data?.total > 0 && <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Pull request</th><th>Author</th><th>State</th><th>Review</th><th>CI</th></tr></thead>
        <tbody>{data.items.map(p => <tr key={`${p.repository_id}-${p.number}`}>
          <td><a href={p.html_url} target="_blank" rel="noreferrer">{p.repository} #{p.number}</a>
            <details><summary>{p.title}</summary>
              <p>Branch {p.branch} · created {new Date(p.created_at).toLocaleDateString()} · updated {new Date(p.updated_at).toLocaleDateString()}</p>
              <p style={{ whiteSpace: 'pre-wrap' }}>{p.body}</p>
              {p.issues?.map(i => <p key={i.number}>Issue #{i.number}: {i.status || 'not tracked'}</p>)}
              {p.feedback?.map(f => <p key={f.kind + f.id}>{f.author} ({f.state || 'comment'}, {new Date(f.submitted_at).toLocaleDateString()}): {f.body}</p>)}
            </details></td>
          <td>{p.author}</td><td>{p.state}{p.draft && ' (draft)'}</td>
          <td>{p.review_status}</td><td>{p.ci_status}</td>
        </tr>)}</tbody>
      </table></div>}
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
      <button disabled={!data || page * 20 >= data.total} onClick={() => setPage(page + 1)}>Next</button>
    </section>
  );
}
