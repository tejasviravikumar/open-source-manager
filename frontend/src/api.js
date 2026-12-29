async function request(path, init = {}) {
    const headers = new Headers(init.headers);
    if (init.method && init.method !== 'GET') {
        const csrf = await fetch('/api/auth/csrf', { credentials: 'same-origin' }).then(r => { if (!r.ok)
            throw new Error('Could not get CSRF token'); return r.json(); });
        headers.set(csrf.headerName, csrf.token);
    }
    if (init.body)
        headers.set('Content-Type', 'application/json');
    const response = await fetch(path, { ...init, headers, credentials: 'same-origin' });
    if (!response.ok)
        throw new Error((await response.text()) || `Request failed (${response.status})`);
    if (response.status === 204 || !response.headers.get('content-type')?.includes('application/json'))
        return undefined;
    return response.json();
}
export const api = {
    request,
    me: () => request('/api/auth/me'),
    dashboard: () => request('/api/dashboard'),
    repos: () => Promise.all([request('/api/repositories/authorized'), request('/api/repositories/tracked')]),
    installations: () => request('/api/github/installations'),
    refreshGithub: () => request('/api/github/sync', { method: 'POST' }),
    trackRepo: (fullName) => request('/api/repositories/tracked', { method: 'POST', body: JSON.stringify({ fullName }) }),
    untrackRepo: (id) => request(`/api/repositories/tracked/${id}`, { method: 'DELETE' }),
    issues: () => request('/api/issues?state=all&page=1&size=100'),
    pulls: () => request('/api/pulls?page=1'),
    setIssueStatus: (issue, status) => status
        ? request(`/api/contributions/${issue.repository_id}/${issue.number}`, { method: 'PUT', body: JSON.stringify({ status }) })
        : request(`/api/contributions/${issue.repository_id}/${issue.number}`, { method: 'DELETE' }),
    sync: (repositoryId) => request(`/api/sync?repositoryId=${repositoryId}`, { method: 'POST' }),
    logout: () => request('/api/auth/logout', { method: 'POST' }),
};
