import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { api } from './api';
const paths = {
    grid: _jsxs(_Fragment, { children: [_jsx("rect", { x: "3", y: "3", width: "7", height: "7", rx: "1" }), _jsx("rect", { x: "14", y: "3", width: "7", height: "7", rx: "1" }), _jsx("rect", { x: "3", y: "14", width: "7", height: "7", rx: "1" }), _jsx("rect", { x: "14", y: "14", width: "7", height: "7", rx: "1" })] }),
    compass: _jsxs(_Fragment, { children: [_jsx("circle", { cx: "12", cy: "12", r: "9" }), _jsx("path", { d: "m15.5 8.5-2 5-5 2 2-5 5-2Z" })] }),
    folder: _jsx("path", { d: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" }),
    issue: _jsxs(_Fragment, { children: [_jsx("circle", { cx: "12", cy: "12", r: "9" }), _jsx("path", { d: "M12 8v4m0 4h.01" })] }),
    pull: _jsxs(_Fragment, { children: [_jsx("circle", { cx: "6", cy: "5", r: "2" }), _jsx("circle", { cx: "6", cy: "19", r: "2" }), _jsx("circle", { cx: "18", cy: "19", r: "2" }), _jsx("path", { d: "M6 7v10m12 0V9a4 4 0 0 0-4-4h-3m2-2-2 2 2 2" })] }),
    activity: _jsx("path", { d: "M2 12h5l3-7 4 14 3-7h5" }),
    search: _jsxs(_Fragment, { children: [_jsx("circle", { cx: "10.5", cy: "10.5", r: "6.5" }), _jsx("path", { d: "m16 16 4 4" })] }),
    bell: _jsx(_Fragment, { children: _jsx("path", { d: "M18 8a6 6 0 0 0-12 0c0 7-2 7-2 9h16c0-2-2-2-2-9m-8 12a2 2 0 0 0 4 0" }) }),
    down: _jsx("path", { d: "m6 9 6 6 6-6" }),
    arrow: _jsx("path", { d: "M4 12h15m-6-6 6 6-6 6" }),
    up: _jsx("path", { d: "M6 18 18 6M8 6h10v10" }),
    calendar: _jsxs(_Fragment, { children: [_jsx("rect", { x: "3", y: "5", width: "18", height: "16", rx: "2" }), _jsx("path", { d: "M16 3v4M8 3v4M3 10h18" })] }),
    star: _jsx("path", { d: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9L12 3Z" }),
    bookmark: _jsx("path", { d: "M6 5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15l-6-4-6 4V5Z" }),
    menu: _jsx("path", { d: "M4 6h16M4 12h16M4 18h16" }),
    close: _jsx("path", { d: "m6 6 12 12M18 6 6 18" }),
    bolt: _jsx("path", { d: "m13 2-9 12h7l-1 8 10-12h-7l1-8Z" }),
    check: _jsx("path", { d: "m5 12 4 4L19 6" }),
    code: _jsx("path", { d: "m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18" }),
    help: _jsxs(_Fragment, { children: [_jsx("circle", { cx: "12", cy: "12", r: "9" }), _jsx("path", { d: "M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1.2-1 2.2m0 3h.01" })] }),
};
export function Icon({ name, size = 20 }) {
    return _jsx("svg", { "aria-hidden": "true", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", className: "shrink-0", children: paths[name] });
}
const nav = [
    { name: 'Overview', icon: 'grid' }, { name: 'Discover', icon: 'compass' }, { name: 'My projects', icon: 'folder' },
    { name: 'Issues', icon: 'issue' }, { name: 'Pull requests', icon: 'pull' }, { name: 'Activity', icon: 'activity' },
];
const repoVM = (repo) => {
    const name = repo.full_name.split('/').at(-1) || repo.full_name;
    return { id: repo.full_name, dbId: repo.id, title: name, description: repo.description || (repo.is_private ? 'Private repository' : 'Open source repository'), language: repo.language || (repo.is_private ? 'Private' : 'Not specified'), color: repo.is_private ? '#b7a0ff' : '#55dde0', stars: '', mark: 'generic', htmlUrl: repo.html_url || `https://github.com/${repo.full_name}` };
};
const issueVM = (issue) => ({ repository_id: issue.repository_id, repo: issue.repository, number: issue.number, title: issue.title, label: issue.labels?.[0] || issue.status || issue.state, age: Math.max(0, Math.floor((Date.now() - Date.parse(issue.updated_at)) / 86400000)), url: issue.html_url, status: issue.status });
const pullVM = (pull) => ({ repo: pull.repository, number: pull.number, title: pull.title, label: pull.state.toUpperCase() === 'MERGED' ? 'Merged' : pull.draft ? 'Draft' : pull.review_status || pull.state, age: Math.max(0, Math.floor((Date.now() - Date.parse(pull.updated_at)) / 86400000)), url: pull.html_url });
const dateAt = (ago) => {
    const date = new Date();
    date.setDate(date.getDate() - ago);
    return date;
};
const agoText = (ago) => ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : `${ago} days ago`;
const neutral = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm font-medium hover:border-muted hover:bg-white/5';
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-limepop px-4 text-sm font-bold text-base hover:bg-[#e6ff64]';
const panel = 'rounded-2xl border border-line bg-panel';
function CountUp({ value }) {
    const [n, setN] = useState(0);
    const from = useRef(0);
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setN(value);
            return;
        }
        const start = performance.now(), a = from.current;
        let raf = 0;
        const tick = (t) => {
            const k = Math.min(1, (t - start) / 900);
            setN(Math.round(a + (value - a) * (1 - Math.pow(1 - k, 3))));
            if (k < 1)
                raf = requestAnimationFrame(tick);
            else
                from.current = value;
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [value]);
    return _jsx(_Fragment, { children: n });
}
function Skeleton() {
    return _jsx("div", { "aria-busy": "true", "aria-label": "Loading", className: "grid gap-4 lg:grid-cols-2 2xl:grid-cols-3", children: [0, 1, 2, 3, 4, 5].map(i => _jsx("div", { className: "skeleton h-40 rounded-2xl border border-line" }, i)) });
}
export function FlowMark({ size = 37 }) {
    return _jsxs("svg", { "aria-hidden": "true", width: size, height: size, viewBox: "0 0 40 40", className: "shrink-0", children: [_jsx("rect", { width: "40", height: "40", rx: "10", fill: "#d7ff00" }), _jsx("path", { d: "M12 28V16m0 8c0-5 4-7 8-7 4 0 7-2 7-6", fill: "none", stroke: "#171717", strokeWidth: "2.5", strokeLinecap: "round" }), _jsx("circle", { cx: "12", cy: "29", r: "3", fill: "#d7ff00", stroke: "#171717", strokeWidth: "2.5" }), _jsx("circle", { cx: "27", cy: "11", r: "3", fill: "#d7ff00", stroke: "#171717", strokeWidth: "2.5" }), _jsx("circle", { cx: "12", cy: "13", r: "3", fill: "#d7ff00", stroke: "#171717", strokeWidth: "2.5" })] });
}
export function Avatar() {
    return _jsxs("svg", { "aria-hidden": "true", viewBox: "0 0 36 36", width: "34", height: "34", className: "shrink-0 rounded-full", children: [_jsx("rect", { width: "36", height: "36", fill: "#ffb182" }), _jsx("path", { d: "M4 37c0-8 6-11 14-11s14 3 15 11", fill: "#6c49af" }), _jsx("path", { d: "M10 17c-2-8 1-12 9-12 7 0 10 6 8 13l-2 7H12Z", fill: "#34211f" }), _jsx("path", { d: "M12 15c3 0 5-2 6-4 2 3 5 4 7 4v5c0 5-3 8-7 8s-7-3-7-8Z", fill: "#a25436" }), _jsx("path", { d: "M15 18h.1m5.9 0h.1m-5 4c1 1 2 1 3 0", stroke: "#241813", strokeWidth: "1.5", strokeLinecap: "round" })] });
}
function HeroArt() {
    return _jsxs("svg", { "aria-hidden": "true", viewBox: "0 0 540 285", className: "pointer-events-none absolute right-0 top-0 hidden h-full w-[55%] lg:block", preserveAspectRatio: "xMaxYMid slice", children: [_jsxs("defs", { children: [_jsx("pattern", { id: "hero-grid", width: "23", height: "23", patternUnits: "userSpaceOnUse", children: _jsx("path", { d: "M23 0H0v23", fill: "none", stroke: "#171717", strokeOpacity: ".18", strokeWidth: "1" }) }), _jsx("pattern", { id: "hero-lines", width: "6", height: "6", patternUnits: "userSpaceOnUse", patternTransform: "rotate(38)", children: _jsx("path", { d: "M0 0v6", stroke: "#171717", strokeWidth: "2" }) })] }), _jsx("path", { d: "M89 0h451v285H89z", fill: "url(#hero-grid)" }), _jsx("circle", { cx: "500", cy: "249", r: "93", fill: "url(#hero-lines)", opacity: ".35" }), _jsx("path", { d: "M416-55 492 15 432 67 362 3Z", fill: "#ff8a3d", stroke: "#171717", strokeWidth: "2" }), _jsx("path", { d: "m431 0 31 30m-45-17 30 30m-43-17 29 29", stroke: "#171717", strokeWidth: "2" }), _jsx("path", { d: "m179 34 6 16 16 6-16 6-6 16-6-16-16-6 16-6Z", fill: "#fff", stroke: "#171717", strokeWidth: "2" }), _jsx("path", { d: "m467 169 8 22 22 8-22 7-8 23-8-23-22-7 22-8Z", fill: "#ff4d6d", stroke: "#171717", strokeWidth: "2" }), _jsx("path", { d: "M117 212h36m-18-18v36M481 86h19m-9-10v20", stroke: "#171717", strokeWidth: "2" }), _jsx("ellipse", { cx: "313", cy: "143", rx: "186", ry: "49", transform: "rotate(-21 313 143)", fill: "none", stroke: "#171717", strokeWidth: "2", strokeDasharray: "4 6" }), _jsx("circle", { cx: "309", cy: "139", r: "105", fill: "#171717", stroke: "#171717", strokeWidth: "2" }), _jsx("circle", { cx: "304", cy: "133", r: "105", fill: "#242424", stroke: "#171717", strokeWidth: "3" }), [96, 88, 80, 72, 64].map(r => _jsx("circle", { cx: "304", cy: "133", r: r, fill: "none", stroke: "#555", strokeWidth: "1" }, r)), _jsx("path", { d: "M224 87a91 91 0 0 1 64-44m61 166a90 90 0 0 0 36-42", fill: "none", stroke: "#797979", strokeWidth: "1.5", strokeLinecap: "round" }), _jsx("circle", { cx: "304", cy: "133", r: "49", fill: "#d7ff00", stroke: "#171717", strokeWidth: "2" }), _jsx("g", { transform: "rotate(-13 304 133)", fill: "none", stroke: "#171717", strokeWidth: "5", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("path", { d: "m287 122-12 11 12 11m34-22 12 11-12 11m-11-28-12 34" }) }), _jsx("path", { d: "M167 179c6 17 79 11 163-13 81-23 145-57 144-75", fill: "none", stroke: "#171717", strokeWidth: "17", strokeLinecap: "round" }), _jsx("path", { d: "M167 179c6 17 79 11 163-13 81-23 145-57 144-75", fill: "none", stroke: "#d7ff00", strokeWidth: "13", strokeLinecap: "round" }), _jsx("circle", { cx: "164", cy: "170", r: "10", fill: "#d7ff00", stroke: "#171717", strokeWidth: "2" }), _jsx("path", { d: "m208 225 5 13 13 5-13 5-5 13-5-13-13-5 13-5Z", fill: "#fff", stroke: "#171717", strokeWidth: "2" }), _jsx("circle", { cx: "428", cy: "100", r: "5", fill: "#55dde0", stroke: "#171717", strokeWidth: "2" }), _jsx("path", { d: "m391 248 37-10m-34 17 22-6", stroke: "#171717", strokeWidth: "2", strokeLinecap: "round" })] });
}
function RepoMark({ mark }) {
    const marks = {
        generic: _jsx("path", { d: "M4 5h16v14H4zM8 9l2 2-2 2m5 2h3", fill: "none", stroke: "#d7ff00", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round" }),
        vite: _jsxs(_Fragment, { children: [_jsx("defs", { children: _jsxs("linearGradient", { id: "vite-mark", x2: "1", y2: "1", children: [_jsx("stop", { stopColor: "#55dde0" }), _jsx("stop", { offset: "1", stopColor: "#a451f6" })] }) }), _jsx("path", { d: "M2 5l11 15L23 4 13 6Z", fill: "url(#vite-mark)" }), _jsx("path", { d: "m13 2-3 10 4-1-2 7 7-10-5 1 2-7Z", fill: "#ffe35a" })] }),
        astro: _jsxs(_Fragment, { children: [_jsx("path", { d: "m9 3-5 13 4-1 4-9 4 9 4 1-5-13Z", fill: "#fff" }), _jsx("path", { d: "M9 17c3 2 5 2 7-1 0 5-3 4-4 7-2-1-3-3-3-6Z", fill: "#ff4d6d" })] }),
        ui: _jsx("path", { d: "m5 18 13-13m-8 15L20 10", stroke: "white", strokeWidth: "2.2", strokeLinecap: "round" }),
        vue: _jsx("path", { d: "M2 5h5l5 8 5-8h5L12 22Z", fill: "#55dde0" }),
        py: _jsxs(_Fragment, { children: [_jsx("path", { d: "M5 5h12v7H5z", fill: "#55dde0" }), _jsx("path", { d: "M7 12h12v7H7z", fill: "#d7ff00" })] }),
        ruff: _jsx("path", { d: "m13 1-9 13h7l-1 9L21 9h-8l2-8Z", fill: "#ff8a3d" }),
        pretty: _jsx("path", { d: "M3 5h15M6 10h15M3 15h15M6 20h15", stroke: "#b7a0ff", strokeWidth: "2.4", strokeLinecap: "round" }),
        svelte: _jsx("path", { d: "M15 3 8 7c-6 4-3 9 1 9m0 5 7-4c6-4 3-9-1-9m-5 6 4-3", fill: "none", stroke: "#ff8a3d", strokeWidth: "3", strokeLinecap: "round" }),
    };
    return _jsx("span", { className: "grid size-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-base", children: _jsx("svg", { "aria-hidden": "true", width: "25", height: "25", viewBox: "0 0 24 24", children: marks[mark] }) });
}
function Modal({ title, onClose, children }) {
    const ref = useRef(null);
    useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close(); }, []);
    return _jsxs("dialog", { ref: ref, "aria-label": title, onCancel: event => { event.preventDefault(); onClose(); }, onClick: event => { if (event.target === event.currentTarget)
            onClose(); }, className: "fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-auto rounded-2xl border border-line bg-panel p-5 text-white shadow-2xl backdrop:bg-black/70 sm:p-6", children: [_jsxs("div", { className: "mb-4 flex items-center justify-between gap-3", children: [_jsx("h2", { className: "text-2xl font-bold", children: title }), _jsx("button", { className: neutral, "aria-label": "Close dialog", onClick: onClose, children: _jsx(Icon, { name: "close" }) })] }), children] });
}
function Chart({ expanded = false, history }) {
    const [range, setRange] = useState(12);
    const [selected, setSelected] = useState(null);
    const points = history.slice(-range).map((value, index, values) => { const date = new Date(); date.setMonth(date.getMonth() - (values.length - 1 - index)); return { value, date }; });
    return _jsxs("section", { className: `${panel} min-w-0 p-5 sm:p-6`, "aria-label": "Contribution activity chart", children: [_jsxs("div", { className: "flex flex-wrap items-start justify-between gap-3", children: [_jsxs("div", { children: [_jsx("h2", { className: "text-[23px] font-bold leading-tight tracking-tight", children: "Contribution activity" }), _jsx("p", { className: "mt-1 text-sm text-muted", children: "Your contribution activity by month." })] }), _jsxs("label", { className: "relative", children: [_jsx("span", { className: "sr-only", children: "Activity date range" }), _jsxs("select", { value: range, onChange: event => { setRange(Number(event.target.value)); setSelected(null); }, className: "min-h-11 appearance-none rounded-lg border border-line bg-base py-2 pr-8 pl-3 text-sm", children: [_jsx("option", { value: 3, children: "Last 3 months" }), _jsx("option", { value: 6, children: "Last 6 months" }), _jsx("option", { value: 12, children: "Last 12 months" })] }), _jsx("span", { className: "pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-muted", children: _jsx(Icon, { name: "down", size: 15 }) })] })] }), _jsxs("div", { className: `mt-5 grid grid-cols-[24px_minmax(0,1fr)] ${expanded ? 'h-[260px]' : 'h-[156px]'}`, children: [_jsx("div", { "aria-hidden": "true", className: "relative mr-2 mb-7 font-display text-xs text-muted", children: [8, 6, 4, 2, 0].map(tick => _jsx("span", { className: "absolute right-0 -translate-y-1/2", style: { top: `${(8 - tick) * 12.5}%` }, children: tick }, tick)) }), _jsxs("div", { className: "relative min-w-0", children: [_jsx("div", { "aria-hidden": "true", className: "pointer-events-none absolute inset-x-0 top-0 bottom-7", children: [0, 25, 50, 75, 100].map(tick => _jsx("div", { className: "absolute w-full border-t border-dashed border-[#505050]", style: { top: `${tick}%` } }, tick)) }), _jsx("div", { className: "relative grid h-full min-w-0", style: { gridTemplateColumns: `repeat(${range}, minmax(0, 1fr))` }, children: points.map(({ value, date }, i) => {
                                    const day = date.toLocaleDateString(undefined, { month: 'short' });
                                    const fullDate = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                                    return _jsxs("div", { className: "flex min-w-0 flex-col items-center", children: [_jsx("button", { type: "button", title: `${fullDate}: ${value} contributions`, "aria-label": `${fullDate}: ${value} contributions`, "aria-pressed": selected === i, onClick: () => setSelected(selected === i ? null : i), className: "group relative flex w-full flex-1 items-end justify-center rounded", children: _jsx("span", { className: `w-2/3 max-w-9 rounded-t-[5px] group-hover:bg-white ${selected === i || value === 7 ? 'bg-limepop' : i % 3 === 0 ? 'bg-[#9a7eef]' : 'bg-lilac'}`, style: { height: `${value / 8 * 100}%` } }) }), _jsx("span", { "aria-hidden": "true", className: "flex h-7 items-end whitespace-nowrap text-xs text-muted", children: range <= 6 ? day : i % 2 === 0 ? day : '' })] }, i);
                                }) })] })] }), _jsxs("p", { "aria-live": "polite", className: "mt-3 flex min-h-5 items-center gap-2 text-sm text-muted", children: [_jsx("span", { className: "size-2 rounded-full bg-lilac" }), selected === null ? `${points.reduce((total, day) => total + day.value, 0)} contribution events in this period` : `${points[selected].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}: ${points[selected].value} contributions`] })] });
}
export default function Workspace({ user, onExit, onReset }) {
    const [page, setPage] = useState('Overview');
    const [repos, setRepos] = useState([]);
    const [projects, setProjects] = useState([]);
    const [issues, setIssues] = useState([]);
    const [pulls, setPulls] = useState([]);
    const [dashboard, setDashboard] = useState(null);
    const [modal, setModal] = useState(null);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('All');
    const [query, setQuery] = useState('');
    const [mobile, setMobile] = useState(false);
    const [notice, setNotice] = useState('');
    const [unread, setUnread] = useState(true);
    const [loading, setLoading] = useState(true);
    const [repoName, setRepoName] = useState('');
    const history = (dashboard?.monthly || []).slice(-12).map(item => item.tracked + item.completed + (item.merged || 0));
    const initialSyncStarted = useRef(false);
    const reload = async () => {
        const [repoLists, issueData, pullData, dash] = await Promise.all([api.repos(), api.issues(), api.pulls(), api.dashboard()]);
        const [authorized, trackedRepos] = repoLists;
        const allRepos = new Map();
        [...authorized, ...trackedRepos].forEach(repo => allRepos.set(repo.id, repo));
        setRepos([...allRepos.values()].map(repoVM));
        setProjects(trackedRepos.map(repo => repo.full_name));
        setIssues(issueData.items.map(issueVM));
        setPulls(pullData.items.map(pullVM));
        setDashboard(dash);
    };
    useEffect(() => {
        if (initialSyncStarted.current)
            return;
        initialSyncStarted.current = true;
        const loadAndSync = async () => {
            const failures = [];
            try {
                await api.refreshGithub();
                const [, trackedRepos] = await api.repos();
                for (const repo of trackedRepos) {
                    try {
                        await api.sync(repo.id);
                    } catch (error) {
                        failures.push(`${repo.full_name}: ${error.message}`);
                    }
                }
            } catch (error) {
                failures.push(`GitHub access refresh: ${error.message}`);
            }
            try {
                await reload();
                if (failures.length)
                    setNotice(`Sync failed — ${failures.slice(0, 2).join('; ')}`);
            }
            catch (error) {
                setNotice(error.message || 'Could not load workspace data');
            }
            finally {
                setLoading(false);
            }
        };
        void loadAndSync();
    }, []);
    useEffect(() => { if (!notice)
        return; const t = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(t); }, [notice]);
    const first = user.name.split(' ')[0];
    const main = useRef(null);
    const go = (next) => { setPage(next); setQuery(''); setFilter('All'); setMobile(false); setModal(null); window.scrollTo(0, 0); requestAnimationFrame(() => main.current?.focus({ preventScroll: true })); };
    useEffect(() => {
        const handler = (event) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            setSearch('');
            setModal('search');
        } };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);
    const toggleProject = async (id) => {
        const repo = repos.find(item => item.id === id);
        if (!repo)
            return;
        try {
            if (projects.includes(id)) {
                await api.untrackRepo(repo.dbId);
                setProjects(list => list.filter(value => value !== id));
                setNotice(`Stopped tracking ${id}.`);
            }
            else {
                await api.trackRepo(id);
                setProjects(list => [...list, id]);
                let syncMessage = '';
                try {
                    await api.sync(repo.dbId);
                }
                catch {
                    syncMessage = ' Sync is pending; refresh in a moment.';
                }
                await reload();
                setNotice(`Now tracking ${id}.${syncMessage}`);
            }
        }
        catch (error) {
            setNotice(error instanceof Error ? error.message : 'Could not update tracked repositories');
        }
    };
    const toggleIssue = async (item) => {
        const status = item.status ? null : 'PLANNED';
        try {
            await api.setIssueStatus(item, status);
            setIssues(list => list.map(issue => issue.repository_id === item.repository_id && issue.number === item.number ? { ...issue, status } : issue));
            setNotice(status ? `Added #${item.number} to your contributions.` : `Removed #${item.number} from your contributions.`);
            await reload();
        }
        catch (error) {
            setNotice(error instanceof Error ? error.message : 'Could not update issue status');
        }
    };
    const summary = [
        { label: 'Contributions', value: history.reduce((total, value) => total + value, 0), icon: 'activity', color: 'bg-limepop', caption: 'Tracked in recent months', page: 'Activity' },
        { label: 'Projects tracked', value: dashboard?.cards.repositories ?? projects.length, icon: 'folder', color: 'bg-lilac', caption: 'In your workspace', page: 'My projects' },
        { label: 'Issues watched', value: dashboard?.cards.issues || 0, icon: 'issue', color: 'bg-tangerine', caption: 'On your contribution list', page: 'Issues' },
        { label: 'Merged PRs', value: dashboard?.cards.merged || 0, icon: 'pull', color: 'bg-coral', caption: 'Across tracked projects', page: 'Pull requests' },
    ];
    const matches = (value) => value.toLowerCase().includes(query.trim().toLowerCase());
    const repoResults = repos.filter(repo => (page !== 'My projects' || projects.includes(repo.id)) && (filter === 'All' || repo.language === filter) && matches(`${repo.title} ${repo.id} ${repo.description}`));
    const isIssue = page === 'Issues';
    const work = (isIssue ? issues : pulls).filter(item => (filter === 'All' || (filter === 'Watching' ? ('status' in item && !!item.status) : item.label === filter)) && matches(`${item.repo} ${item.number} ${item.title}`));
    const searchTerm = search.trim().toLowerCase();
    const searchRepos = repos.filter(repo => `${repo.id} ${repo.title}`.toLowerCase().includes(searchTerm));
    const searchWork = [...issues.map(item => ({ ...item, kind: 'Issues' })), ...pulls.map(item => ({ ...item, kind: 'Pull requests' }))].filter(item => `${item.title} ${item.repo} ${item.number}`.toLowerCase().includes(searchTerm));
    async function trackRepository(event) {
        event.preventDefault();
        const fullName = repoName.trim();
        try {
            await api.trackRepo(fullName);
            setRepoName('');
            const [, trackedRepos] = await api.repos();
            const trackedRepo = trackedRepos.find(repo => repo.full_name.toLowerCase() === fullName.toLowerCase());
            let syncMessage = '';
            if (trackedRepo) {
                try {
                    await api.sync(trackedRepo.id);
                }
                catch {
                    syncMessage = ' Sync is pending; refresh in a moment.';
                }
            }
            await reload();
            setNotice(`Repository added.${syncMessage}`);
        }
        catch (error) {
            setNotice(error instanceof Error ? error.message : 'Could not track repository');
        }
    }
    function saveButton(repo) {
        const active = projects.includes(repo.id);
        return _jsx("button", { type: "button", title: active ? 'Stop tracking project' : 'Track project', "aria-label": `${active ? 'Stop tracking' : 'Track'} ${repo.title}`, "aria-pressed": active, onClick: () => void toggleProject(repo.id), className: `grid size-11 shrink-0 place-items-center rounded-lg border border-transparent hover:border-line hover:bg-base ${active ? 'text-limepop' : 'text-muted'}`, children: _jsx(Icon, { name: "bookmark", size: 19 }) });
    }
    function repoCard(repo) {
        return _jsxs("article", { className: `${panel} page-enter flex min-w-0 flex-col p-5 hover:-translate-y-1 hover:border-muted hover:shadow-lg hover:shadow-black/40`, children: [_jsxs("div", { className: "flex items-start gap-3", children: [_jsx(RepoMark, { mark: repo.mark }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsx("h2", { className: "text-xl font-bold", children: repo.title }), _jsx("p", { className: "break-all text-sm text-muted", children: repo.id })] }), saveButton(repo)] }), _jsx("p", { className: "my-4 flex-1 text-sm leading-relaxed text-muted", children: repo.description }), _jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [_jsxs("span", { className: "flex items-center gap-2 text-sm", children: [_jsx("span", { className: "size-2 rounded-full", style: { background: repo.color } }), repo.language] }), _jsxs("a", { className: neutral, href: repo.htmlUrl, target: "_blank", rel: "noreferrer", children: ["GitHub ", _jsx(Icon, { name: "up", size: 15 }), _jsx("span", { className: "sr-only", children: " (opens in a new tab)" })] })] })] }, repo.id);
    }
    function workRow(item, issue) {
        const active = issue && 'status' in item && !!item.status;
        const url = item.url;
        return _jsxs("article", { className: "page-enter flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-0 sm:gap-4 sm:px-5", children: [_jsx("span", { className: `grid size-11 shrink-0 place-items-center rounded-xl bg-base ${issue ? 'text-tangerine' : 'text-coral'}`, children: _jsx(Icon, { name: issue ? 'issue' : 'pull' }) }), _jsxs("div", { className: "min-w-[155px] flex-1", children: [_jsx("a", { href: url, target: "_blank", rel: "noreferrer", className: "font-display text-lg font-bold hover:text-limepop", children: item.title }), _jsxs("p", { className: "text-sm text-muted", children: [item.repo, " | #", item.number, " | ", agoText(item.age)] })] }), _jsx("span", { className: `rounded-full bg-base px-3 py-1 text-sm ${item.label === 'Merged' ? 'text-lilac' : 'text-aqua'}`, children: item.label }), issue ? _jsxs("button", { type: "button", "aria-pressed": active, "aria-label": `${active ? 'Remove' : 'Track'} ${item.title}`, className: `${neutral} ${active ? 'text-limepop' : ''}`, onClick: () => void toggleIssue(item), children: [_jsx(Icon, { name: active ? 'check' : 'bookmark', size: 16 }), active ? 'Watching' : 'Track'] }) : _jsxs("a", { href: url, target: "_blank", rel: "noreferrer", className: neutral, children: ["Open PR ", _jsx(Icon, { name: "up", size: 15 })] })] }, `${item.repo}-${item.number}`);
    }
    const filterBar = (labels, placeholder) => _jsxs("div", { className: "mb-5 flex flex-wrap items-center gap-3", children: [_jsxs("label", { className: "flex min-h-11 w-full items-center gap-2 rounded-lg border border-line bg-panel px-3 sm:max-w-72", children: [_jsx(Icon, { name: "search", size: 18 }), _jsx("span", { className: "sr-only", children: placeholder }), _jsx("input", { value: query, onChange: event => setQuery(event.target.value), className: "min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted", placeholder: placeholder })] }), _jsxs("label", { className: "flex items-center gap-2 text-sm text-muted", children: ["Filter ", _jsx("select", { className: `${neutral} bg-panel text-white`, value: filter, onChange: event => setFilter(event.target.value), children: ['All', ...labels].map(label => _jsx("option", { children: label }, label)) })] })] });
    return _jsxs("div", { className: "min-h-screen", children: [_jsxs("aside", { className: `${mobile ? 'block' : 'hidden'} fixed inset-x-0 top-16 z-30 max-h-[calc(100dvh-4rem)] overflow-auto border-b border-line bg-[#1e1e1e] px-4 py-4 md:inset-x-auto md:inset-y-0 md:flex md:h-dvh md:max-h-none md:w-[224px] md:flex-col md:border-r md:border-b-0 md:px-4 md:py-5 xl:w-[238px]`, children: [_jsxs("button", { onClick: () => go('Overview'), className: "mb-9 hidden min-h-11 items-center gap-2.5 rounded-lg px-2 text-left md:flex", children: [_jsx(FlowMark, {}), _jsxs("span", { className: "font-display text-[23px] font-bold tracking-[-0.055em]", children: ["Contrib", _jsx("span", { className: "text-limepop", children: "Flow" })] })] }), _jsx("p", { className: "mb-2 px-3 text-xs font-semibold tracking-[.15em] text-muted uppercase", children: "Workspace" }), _jsx("nav", { "aria-label": "Main navigation", className: "grid gap-1", children: nav.map(({ name, icon }) => _jsxs("button", { onClick: () => go(name), "aria-current": page === name ? 'page' : undefined, className: `flex min-h-11 items-center gap-3 rounded-lg px-3 text-left text-sm font-semibold ${page === name ? 'bg-limepop text-base' : 'text-muted hover:bg-panel hover:text-white'}`, children: [_jsx(Icon, { name: icon, size: 19 }), name] }, name)) }), _jsxs("div", { className: "mt-5 space-y-3 md:mt-auto md:pt-10", children: [_jsxs("div", { className: "relative overflow-hidden rounded-xl border border-[#4b4262] bg-[#2b2538] p-3.5", children: [_jsx("span", { "aria-hidden": "true", className: "absolute -top-4 -right-5 size-20 rounded-full border border-lilac/35 ring-1 ring-lilac/15 ring-offset-8 ring-offset-[#2b2538]" }), _jsxs("div", { className: "relative mb-2 flex items-center gap-2 text-lilac", children: [_jsx(Icon, { name: "bolt", size: 17 }), _jsx("span", { className: "text-xs font-bold tracking-[.12em] uppercase", children: "Quick start" })] }), _jsx("p", { className: "relative font-display text-lg leading-tight font-bold", children: "Find your flow." }), _jsxs("button", { onClick: () => setModal('guide'), className: "relative mt-1 flex min-h-11 items-center gap-1.5 rounded text-sm font-medium text-lilac hover:text-white", children: ["Explore the guide ", _jsx(Icon, { name: "arrow", size: 15 })] })] }), _jsxs("div", { className: "flex items-center gap-2 px-2 py-1 text-sm text-muted", children: [_jsx("span", { className: "size-2 rounded-full bg-aqua" }), " Demo workspace"] })] })] }), _jsxs("div", { className: "md:ml-[224px] xl:ml-[238px]", children: [_jsxs("header", { className: "sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-base px-4 sm:px-6 lg:px-8", children: [_jsxs("div", { className: "flex min-w-0 items-center gap-2 md:hidden", children: [_jsx("button", { className: "grid size-11 shrink-0 place-items-center rounded-lg hover:bg-panel", "aria-label": mobile ? 'Close navigation' : 'Open navigation', "aria-expanded": mobile, onClick: () => setMobile(!mobile), children: _jsx(Icon, { name: mobile ? 'close' : 'menu' }) }), _jsx("button", { onClick: () => go('Overview'), "aria-label": "ContribFlow overview", className: "grid min-h-11 min-w-11 place-items-center rounded-lg", children: _jsx(FlowMark, { size: 32 }) }), _jsx("span", { className: "hidden font-display text-lg font-bold min-[385px]:inline", children: "ContribFlow" })] }), _jsxs("div", { className: "hidden items-center gap-2 text-sm text-muted md:flex", children: [_jsx("span", { children: "Workspace" }), _jsx("span", { "aria-hidden": "true", children: "/" }), _jsx("span", { className: "font-semibold text-white", children: page })] }), _jsxs("div", { className: "flex shrink-0 items-center gap-1.5 sm:gap-3", children: [_jsxs("button", { className: "flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-line bg-[#202020] px-2.5 text-sm text-muted hover:text-white", onClick: () => { setSearch(''); setModal('search'); }, "aria-label": "Search workspace", children: [_jsx(Icon, { name: "search", size: 17 }), _jsx("span", { className: "hidden lg:inline", children: "Search anything\u2026" }), _jsx("kbd", { className: "ml-5 hidden rounded border border-line px-1.5 font-sans text-xs lg:inline", children: "Ctrl K" })] }), _jsxs("button", { className: "relative grid size-11 place-items-center rounded-lg text-muted hover:bg-panel hover:text-white", "aria-label": unread ? 'Notifications, unread updates' : 'Notifications', onClick: () => setModal('notifications'), children: [_jsx(Icon, { name: "bell", size: 20 }), unread && _jsx("span", { className: "absolute top-2 right-2.5 size-2 rounded-full bg-limepop ring-2 ring-base" })] }), _jsx("div", { className: "hidden h-7 w-px bg-line sm:block" }), _jsxs("div", { className: "flex items-center gap-2.5", children: [user.avatar ? _jsx("img", { src: user.avatar, alt: "", className: "size-[34px] shrink-0 rounded-full" }) : _jsx(Avatar, {}), _jsx("span", { className: "hidden text-sm font-semibold xl:inline", children: user.name }), _jsx("button", { onClick: () => setModal('account'), "aria-label": "Account menu", className: "grid size-9 place-items-center rounded-lg text-muted hover:bg-panel hover:text-white", children: _jsx(Icon, { name: "down", size: 16 }) })] })] })] }), _jsx("main", { id: "main", tabIndex: -1, ref: main, className: "mx-auto max-w-[1510px] px-4 pt-6 pb-10 focus:outline-none sm:px-6 lg:px-8", children: _jsxs("div", { className: "page-enter", children: [_jsxs("div", { className: "mb-5 flex flex-wrap items-end justify-between gap-3", children: [_jsxs("div", { children: [_jsx("p", { className: "mb-1.5 font-display text-xs font-bold tracking-[.18em] text-limepop uppercase", children: page === 'Overview' ? '●  THE OPEN SOURCE WORKSPACE' : '●  YOUR WORKSPACE' }), _jsx("h1", { className: "font-display text-[34px] leading-[1.05] font-bold tracking-[-.045em] sm:text-[41px]", children: page === 'Overview' ? `Good to see you, ${first}.` : page === 'Discover' ? 'Find your next project.' : page }), page !== 'Overview' && _jsx("p", { className: "mt-2 text-sm text-muted", children: { Discover: 'Explore open source repositories and make a shortlist.', 'My projects': 'Your shortlist of repositories to come back to.', Issues: 'Keep track of conversations you want to contribute to.', 'Pull requests': 'Follow changes from first review to merge.', Activity: 'See how your contributions add up over time.' }[page] })] }), page === 'Overview' && _jsxs("div", { className: "flex items-center gap-2 pb-0.5 text-sm text-muted", children: [_jsx(Icon, { name: "calendar", size: 17 }), _jsx("time", { children: new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) })] })] }), page === 'Overview' && _jsxs(_Fragment, { children: [_jsxs("section", { "aria-labelledby": "hero-title", className: "relative isolate min-h-[252px] overflow-hidden rounded-[18px] bg-lilac text-base", children: [_jsx(HeroArt, {}), _jsx("div", { "aria-hidden": "true", className: "absolute -right-6 -bottom-12 size-44 rounded-full border-[22px] border-base/10 sm:size-64 lg:hidden" }), _jsxs("div", { className: "relative px-5 py-6 sm:px-8 lg:px-9", children: [_jsxs("div", { className: "inline-flex items-center gap-1.5 rounded-full border border-base/60 bg-lilac px-2.5 py-1 font-display text-xs font-bold tracking-[.1em] uppercase", children: [_jsx(Icon, { name: "bolt", size: 13 }), " Made for contributors"] }), _jsxs("h2", { id: "hero-title", className: "mt-2.5 text-[clamp(2.6rem,5vw,4.1rem)] leading-[.92] font-bold tracking-[-.075em]", children: ["Small commits.", _jsx("br", {}), "Big impact."] }), _jsx("p", { className: "mt-3 max-w-[365px] text-sm leading-relaxed font-medium", children: "Find your next project and make open source a habit." }), _jsxs("button", { onClick: () => go('Discover'), className: `${primary} mt-4 border border-base`, children: ["Discover repositories ", _jsx(Icon, { name: "arrow", size: 17 })] })] })] }), _jsx("section", { "aria-label": "Workspace stats", className: "my-5 grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4", children: summary.map(stat => _jsxs("button", { onClick: () => go(stat.page), className: `${panel} group relative min-w-0 p-3.5 text-left hover:-translate-y-1 hover:border-muted hover:shadow-lg hover:shadow-black/40 sm:p-4`, children: [_jsxs("div", { className: "flex items-center justify-between gap-1", children: [_jsx("span", { className: `grid size-9 place-items-center rounded-lg text-base ${stat.color}`, children: _jsx(Icon, { name: stat.icon, size: 19 }) }), _jsx("span", { className: "text-muted group-hover:text-white", children: _jsx(Icon, { name: "up", size: 16 }) })] }), _jsx("div", { className: "mt-2.5 font-display text-[35px] leading-none font-bold tracking-[-.06em]", children: _jsx(CountUp, { value: stat.value }) }), _jsx("div", { className: "mt-1 text-sm font-semibold", children: stat.label }), _jsx("div", { className: "mt-1 text-sm leading-tight text-muted", children: stat.caption })] }, stat.label)) }), _jsxs("div", { className: "grid items-start gap-4 xl:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]", children: [_jsx(Chart, { history: history }), _jsxs("section", { className: `${panel} min-w-0 p-5 sm:p-6`, children: [_jsxs("div", { className: "flex flex-wrap items-start justify-between gap-x-2 gap-y-1", children: [_jsxs("div", { children: [_jsx("h2", { className: "text-[23px] leading-tight font-bold tracking-tight", children: "On your radar" }), _jsx("p", { className: "mt-1 text-sm text-muted", children: "Open source picks to check out." })] }), _jsxs("button", { onClick: () => go('Discover'), className: "flex min-h-11 items-center gap-1.5 rounded text-sm font-semibold text-limepop hover:text-white", children: ["Explore ", _jsx(Icon, { name: "arrow", size: 15 })] })] }), _jsx("div", { className: "mt-2 divide-y divide-line", children: repos.slice(0, 3).map(repo => _jsxs("article", { className: "flex items-center gap-2.5 py-2", children: [_jsx(RepoMark, { mark: repo.mark }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsxs("a", { href: repo.htmlUrl, className: "font-display text-base font-bold hover:text-limepop", target: "_blank", rel: "noreferrer", children: [repo.title, _jsx("span", { className: "sr-only", children: " on GitHub (opens in a new tab)" })] }), _jsxs("p", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted", children: [_jsxs("span", { className: "inline-flex items-center gap-1.5", children: [_jsx("span", { className: "size-2 rounded-full", style: { background: repo.color } }), repo.language] }), _jsx("span", { className: "inline-flex items-center gap-1" })] })] }), saveButton(repo)] }, repo.id)) })] })] })] }), loading && ['Discover', 'My projects', 'Issues', 'Pull requests'].includes(page) && _jsx(Skeleton, {}), !loading && (page === 'Discover' || page === 'My projects') && _jsxs(_Fragment, { children: [filterBar(['TypeScript', 'JavaScript', 'Python', 'Rust'], 'Find a repository…'), _jsxs("p", { className: "mb-3 text-sm text-muted", "aria-live": "polite", children: [repoResults.length, " ", repoResults.length === 1 ? 'repository' : 'repositories'] }), repoResults.length ? _jsx("div", { className: "grid gap-4 lg:grid-cols-2 2xl:grid-cols-3", children: repoResults.map(repoCard) }) : _jsxs("div", { className: `${panel} p-6`, children: [_jsx("h2", { className: "text-xl font-bold", children: "No repositories here yet." }), _jsx("p", { className: "my-2 text-sm text-muted", children: "Try another search or explore the repository catalog." }), _jsx("button", { className: primary, onClick: () => page === 'My projects' ? go('Discover') : (setFilter('All'), setQuery('')), children: page === 'My projects' ? 'Discover repositories' : 'Clear filters' })] })] }), !loading && (page === 'Issues' || page === 'Pull requests') && _jsxs(_Fragment, { children: [filterBar(isIssue ? ['Watching', 'PLANNED', 'IN_PROGRESS', 'COMPLETED'] : ['Open', 'Draft', 'Merged'], isIssue ? 'Find an issue…' : 'Find a pull request…'), _jsxs("p", { className: "mb-3 text-sm text-muted", "aria-live": "polite", children: [work.length, isIssue ? ' issues' : ' pull requests', " | ", isIssue ? issues.filter(item => item.status).length : pulls.length, isIssue ? ' tracked' : ' total'] }), work.length ? _jsx("div", { className: panel, children: work.map(item => workRow(item, isIssue)) }) : _jsxs("div", { className: `${panel} p-6`, children: [_jsx("h2", { className: "text-xl font-bold", children: "No matching results." }), _jsx("button", { className: `${neutral} mt-3`, onClick: () => { setFilter('All'); setQuery(''); }, children: "Clear filters" })] })] }), page === 'Activity' && _jsxs("div", { className: "grid gap-5", children: [_jsx(Chart, { expanded: true, history: history }), _jsxs("section", { className: `${panel} p-5`, children: [_jsx("h2", { className: "text-2xl font-bold", children: "Recent milestones" }), _jsx("div", { className: "mt-2", children: pulls.filter(item => item.label === 'Merged').map(item => workRow(item, false)) })] })] })] }, page) })] }), _jsx("div", { "aria-live": "polite", role: "status", className: "pointer-events-none fixed right-4 bottom-4 z-50 left-4 flex justify-center sm:left-auto sm:justify-end", children: notice && _jsxs("p", { className: "toast flex items-center gap-2 rounded-xl border border-line bg-panel px-4 py-3 text-sm font-semibold shadow-2xl", children: [_jsx("span", { className: "grid size-6 place-items-center rounded-full bg-limepop text-base", children: _jsx(Icon, { name: "check", size: 14 }) }), notice] }, notice) }), modal === 'search' && _jsxs(Modal, { title: "Search workspace", onClose: () => setModal(null), children: [_jsxs("label", { className: "mb-4 flex min-h-11 items-center gap-2 rounded-lg border border-line bg-base px-3", children: [_jsx(Icon, { name: "search", size: 18 }), _jsx("span", { className: "sr-only", children: "Search repositories, issues, and pull requests" }), _jsx("input", { autoFocus: true, value: search, onChange: event => setSearch(event.target.value), placeholder: "Repositories, issues, or pull requests\u2026", className: "w-full min-w-0 bg-transparent text-sm placeholder:text-muted" })] }), !searchTerm && _jsx("p", { className: "mb-2 text-sm text-muted", children: "Jump to a page or start typing to find something specific." }), !searchTerm ? nav.map(({ name, icon }) => _jsxs("button", { className: "flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm hover:bg-base", onClick: () => go(name), children: [_jsx(Icon, { name: icon, size: 17 }), name] }, name)) : _jsxs(_Fragment, { children: [searchRepos.slice(0, 5).map(repo => _jsxs("button", { className: "flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm hover:bg-base", onClick: () => { go('Discover'); setQuery(repo.id); }, children: [_jsx(Icon, { name: "folder", size: 17 }), repo.id] }, repo.id)), searchWork.slice(0, 8).map(item => _jsxs("button", { className: "flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm hover:bg-base", onClick: () => { go(item.kind); setQuery(String(item.number)); }, children: [_jsx(Icon, { name: item.kind === 'Issues' ? 'issue' : 'pull', size: 17 }), _jsxs("span", { children: [item.title, " ", _jsxs("span", { className: "text-muted", children: ["#", item.number] })] })] }, `${item.kind}-${item.number}`)), !searchRepos.length && !searchWork.length && _jsx("p", { className: "text-sm text-muted", children: "No matches. Try a repository name or issue number." })] })] }), modal === 'notifications' && _jsx(Modal, { title: "Notifications", onClose: () => setModal(null), children: unread && pulls.length ? _jsxs(_Fragment, { children: [_jsxs("div", { className: "mb-4 flex gap-3 rounded-lg bg-base p-4", children: [_jsx("span", { className: "text-coral", children: _jsx(Icon, { name: "pull" }) }), _jsxs("div", { children: [_jsx("p", { className: "font-semibold", children: "Latest pull request" }), _jsxs("p", { className: "mt-1 text-sm text-muted", children: [pulls[0].repo, " \u00B7 ", pulls[0].title, " \u00B7 Today"] })] })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx("button", { className: primary, onClick: () => { setUnread(false); go('Pull requests'); setQuery(String(pulls[0]?.number || '')); }, children: "View pull request" }), _jsx("button", { className: neutral, onClick: () => setUnread(false), children: "Mark as read" })] })] }) : _jsx("p", { className: "text-sm text-muted", children: "You\u2019re all caught up. No unread updates." }) }), modal === 'account' && _jsxs(Modal, { title: "Account", onClose: () => setModal(null), children: [_jsxs("div", { className: "mb-4 flex items-center gap-3", children: [user.avatar ? _jsx("img", { src: user.avatar, alt: "", className: "size-12 rounded-full" }) : _jsx(Avatar, {}), _jsxs("div", { children: [_jsx("p", { className: "font-semibold", children: user.name }), _jsx("p", { className: "text-sm text-muted", children: user.interests.length ? user.interests.join(', ') : 'No language interests set' })] })] }), _jsxs("div", { className: "grid gap-2", children: [_jsx("button", { className: neutral, onClick: onExit, children: "Open GitHub profile" }), _jsx("button", { className: neutral, onClick: onReset, children: "Sign out of GitHub" })] }), _jsx("p", { className: "mt-3 text-sm text-muted", children: "Signed in with GitHub." })] }), modal === 'guide' && _jsxs(Modal, { title: "Find your flow.", onClose: () => setModal(null), children: [_jsx("p", { className: "mb-4 text-sm text-muted", children: "ContribFlow connects your GitHub repositories, issues, pull requests, and contribution status in one workspace." }), _jsx("ol", { className: "grid gap-2", children: [{ name: 'Discover', text: 'Find a repository that matches your interests.' }, { name: 'My projects', text: 'Bookmark projects to build your shortlist.' }, { name: 'Issues', text: 'Browse good first issues and watch the ones you like.' }].map(({ name, text }, i) => _jsxs("li", { className: "flex items-center gap-3 rounded-lg bg-base p-3 text-sm", children: [_jsx("span", { className: "grid size-7 shrink-0 place-items-center rounded-full bg-lilac font-bold text-base", children: i + 1 }), text] }, name)) }), _jsxs("button", { className: `${primary} mt-4`, onClick: () => go('Discover'), children: ["Find a project ", _jsx(Icon, { name: "arrow", size: 17 })] })] })] });
}
