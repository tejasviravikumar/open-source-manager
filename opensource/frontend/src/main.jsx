import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Issues from './Issues.jsx';
import Pulls from './Pulls.jsx';
import Sync from './Sync.jsx';
import Dashboard from './Dashboard.jsx';

async function api(path, method = 'GET', body) {
  const headers = {};
  if (method !== 'GET') {
    const csrf = await (await fetch('/api/auth/csrf')).json();
    headers[csrf.headerName] = csrf.token;
    if (body) headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(path, { method, headers, body: body && JSON.stringify(body) });
  if (!res.ok) {
    throw new Error(res.status === 401 ? 'Please sign in.' : `Request failed (${res.status})`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

function App() {
  const [data, setData] = useState({ installations: [], authorized: [], tracked: [] });
  const [name, setName] = useState('');
  const [tab, setTab] = useState('home');
  const [filter, setFilter] = useState({});
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState('Loading…');

  async function load() {
    const [installations, authorized, tracked] = await Promise.all([
      api('/api/github/installations'),
      api('/api/repositories/authorized'),
      api('/api/repositories/tracked'),
    ]);
    setData({ installations, authorized, tracked });
  }

  async function run(action) {
    try {
      if (action) await action();
      await load();
      setMessage('');
    } catch (error) {
      setMessage(error.message);
    }
  }

  const sync = () => run(() => api('/api/github/sync', 'POST'));
  useEffect(() => {
    sync();
  }, []);

  const trackedIds = new Set(data.tracked.map((repo) => repo.id));
  const open = (nextTab, nextFilter = {}) => { setFilter(nextFilter); setTab(nextTab); };
  const track = (fullName) => run(() => api('/api/repositories/tracked', 'POST', { fullName }));
  const untrack = (id) => run(() => api(`/api/repositories/tracked/${id}`, 'DELETE'));

  return (
    <main>
      <h1>ContribFlow</h1>
      <nav>{[['home', 'Dashboard'], ['repos', 'Repositories'], ['issues', 'Issues'], ['mine', 'My issues'], ['pulls', 'Pull requests']].map(([k, t]) =>
        <button key={k} onClick={() => open(k)}>{t}</button>)}</nav>
      {tab === 'home' && <Dashboard key={version} api={api} open={open} />}
      <Sync api={api} onSynced={() => setVersion(v => v + 1)} />
      {(tab === 'issues' || tab === 'mine') && <Issues key={tab + version + JSON.stringify(filter)} api={api} repos={data.tracked} mine={tab === 'mine'} {...filter} />}
      {tab === 'pulls' && <Pulls key={version} api={api} repos={data.tracked} />}
      <div hidden={tab !== 'repos'}>
      <p>
        <a href="/oauth2/authorization/github">Sign in</a>{' '}
        <button onClick={async () => { await api('/api/auth/logout', 'POST'); location.reload(); }}>Sign out</button>{' '} ·{' '}
        <a href="/api/github/install">Connect GitHub App</a> ·{' '}
        <button onClick={sync}>Refresh</button>
      </p>
      {message && <p role="alert">{message}</p>}

      <h2>Installations</h2>
      <ul>
        {data.installations.map((installation) => (
          <li key={installation.id}>
            {installation.account_login} ({installation.account_type})
            {installation.suspended && ' – suspended'}
          </li>
        ))}
      </ul>
      <a href="https://github.com/settings/installations">Manage on GitHub</a>

      <h2>Accessible repositories</h2>
      <ul>
        {data.authorized.map((repo) => (
          <li key={`${repo.installation_id}-${repo.id}`}>
            {repo.full_name}{' '}
            <button disabled={trackedIds.has(repo.id)} onClick={() => track(repo.full_name)}>
              Track
            </button>
          </li>
        ))}
      </ul>

      <h2>Tracked repositories</h2>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="owner/repository"
      />{' '}
      <button onClick={() => track(name.trim())}>Track public repository</button>
      <ul>
        {data.tracked.map((repo) => (
          <li key={repo.id}>
            <a href={repo.html_url}>{repo.full_name}</a>{' '}
            <button onClick={() => untrack(repo.id)}>Untrack</button>
          </li>
        ))}
      </ul>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
