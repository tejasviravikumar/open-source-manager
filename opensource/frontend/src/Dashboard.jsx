import { useEffect, useState } from 'react';

const STATUSES = ['PLANNED', 'IN_PROGRESS', 'PR_OPEN', 'COMPLETED', 'ABANDONED'];

function Bars({ title, rows, onPick }) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return <section><h3>{title}</h3>{rows.map(([label, n]) =>
    <div key={label} onClick={onPick && (() => onPick(label))} style={{ display: 'flex', gap: 8 }}>
      {onPick ? <button style={{ width: '10rem' }}>{label}</button> : <span style={{ width: '10rem' }}>{label}</span>}
      <span style={{ width: `${n / max * 50}%`, background: 'steelblue' }} />{n}
    </div>)}</section>;
}

export default function Dashboard({ api, open }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/api/dashboard').then(setD).catch(e => setError(e.message)); }, []);
  if (error) return <p role="alert">{error}</p>;
  if (!d) return <p>Loading…</p>;
  const c = d.cards, s = d.statuses;
  const mine = status => open('mine', { status });
  const cards = [
    ['Tracked repositories', c.repositories, () => open('repos')],
    ['Tracked issues', c.issues, () => open('mine')],
    ['In progress', s.IN_PROGRESS || 0, () => mine('IN_PROGRESS')],
    ['Completed', s.COMPLETED || 0, () => mine('COMPLETED')],
    ['Pull requests', c.pulls, () => open('pulls')],
    ['Open PRs', c.open, () => open('pulls')],
    ['Merged PRs', c.merged, () => open('pulls')],
    ['Awaiting review', c.awaitingReview, () => open('pulls')]
  ];
  return <div>
    <p>{cards.map(([t, n, go]) => <button key={t} onClick={go} style={{ margin: 4, padding: 12 }}>
      <strong>{n}</strong><br />{t}</button>)}</p>
    <Bars title="By status" rows={STATUSES.map(x => [x, s[x] || 0])} onPick={mine} />
    <Bars title="By repository (tracked issues)" rows={d.repositories.map(r => [r.name, r.issues])} />
    <h3>Monthly activity</h3>
    <table><thead><tr><th>Month</th><th>Tracked</th><th>Completed</th><th>PRs opened</th><th>PRs merged</th></tr></thead>
      <tbody>{d.monthly.map(m => <tr key={m.month}><td>{m.month}</td><td>{m.tracked}</td>
        <td>{m.completed}</td><td>{m.opened}</td><td>{m.merged}</td></tr>)}</tbody></table>
    <Bars title="Completed over time" rows={d.monthly.map(m => [m.month, m.completed])} />
    <h3>Repositories</h3>
    {!d.repositories.length && <p>No tracked repositories yet.</p>}
    {d.repositories.map(r => <p key={r.id}>
      <button onClick={() => open('issues', { repo: r.id })}>{r.name}</button> by {r.owner}. {r.description}
      <br />{r.issues} tracked issues · {r.pulls} PRs · {r.activity} events · last sync {r.lastSync ? new Date(r.lastSync).toLocaleString() : 'never'}
    </p>)}
    <h3>Recent activity</h3>
    {!d.activity.length && <p>No activity yet.</p>}
    <ul>{d.activity.map((a, i) => <li key={i}>{new Date(a.at).toLocaleString()}: {a.kind} {a.detail}{' '}
      <a href={a.url} target="_blank" rel="noreferrer">{a.repository} #{a.number}</a></li>)}</ul>
  </div>;
}
