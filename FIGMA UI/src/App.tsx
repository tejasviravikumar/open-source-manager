import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

const paths = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/></>,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>,
  issue: <><circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/></>,
  pull: <><circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/><path d="M6 7v10m12 0V9a4 4 0 0 0-4-4h-3m2-2-2 2 2 2"/></>,
  activity: <path d="M2 12h5l3-7 4 14 3-7h5"/>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-2 7-2 9h16c0-2-2-2-2-9m-8 12a2 2 0 0 0 4 0"/></>,
  down: <path d="m6 9 6 6 6-6"/>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  up: <path d="M6 18 18 6M8 6h10v10"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9L12 3Z"/>,
  bookmark: <path d="M6 5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15l-6-4-6 4V5Z"/>,
  menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  bolt: <path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  code: <path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>,
  help: <><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1.2-1 2.2m0 3h.01"/></>,
}
export type IconName = keyof typeof paths
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">{paths[name]}</svg>
}

const nav = [
  { name: 'Overview', icon: 'grid' }, { name: 'Discover', icon: 'compass' }, { name: 'My projects', icon: 'folder' },
  { name: 'Issues', icon: 'issue' }, { name: 'Pull requests', icon: 'pull' }, { name: 'Activity', icon: 'activity' },
] as const
type Page = typeof nav[number]['name']
const repos = [
  { id: 'vitejs/vite', title: 'Vite', description: 'Next generation frontend tooling.', language: 'TypeScript', color: '#b7a0ff', stars: '74.2k', mark: 'vite' },
  { id: 'withastro/astro', title: 'Astro', description: 'The web framework for content-driven sites.', language: 'TypeScript', color: '#b7a0ff', stars: '49.1k', mark: 'astro' },
  { id: 'shadcn-ui/ui', title: 'shadcn/ui', description: 'Beautifully designed components for your apps.', language: 'TypeScript', color: '#b7a0ff', stars: '83.4k', mark: 'ui' },
  { id: 'vuejs/core', title: 'Vue', description: 'The progressive JavaScript framework.', language: 'TypeScript', color: '#b7a0ff', stars: '49.7k', mark: 'vue' },
  { id: 'psf/requests', title: 'Requests', description: 'A simple HTTP library for Python.', language: 'Python', color: '#55dde0', stars: '52.7k', mark: 'py' },
  { id: 'astral-sh/ruff', title: 'Ruff', description: 'A fast Python linter and formatter, written in Rust.', language: 'Rust', color: '#ff8a3d', stars: '37.5k', mark: 'ruff' },
  { id: 'prettier/prettier', title: 'Prettier', description: 'An opinionated code formatter.', language: 'JavaScript', color: '#d7ff00', stars: '50.4k', mark: 'pretty' },
  { id: 'sveltejs/svelte', title: 'Svelte', description: 'A compiler for building fast web interfaces.', language: 'JavaScript', color: '#d7ff00', stars: '83.1k', mark: 'svelte' },
]
const issues = [
  { repo: 'vitejs/vite', number: 18451, title: 'Clarify configuration examples', label: 'Documentation', age: 1 },
  { repo: 'withastro/astro', number: 12833, title: 'Improve keyboard focus in starter templates', label: 'Good first issue', age: 2 },
  { repo: 'shadcn-ui/ui', number: 6632, title: 'Document responsive chart legends', label: 'Documentation', age: 3 },
  { repo: 'vuejs/core', number: 12104, title: 'Improve error messaging for invalid props', label: 'Good first issue', age: 5 },
  { repo: 'psf/requests', number: 6730, title: 'Add a session timeout example', label: 'Help wanted', age: 6 },
  { repo: 'astral-sh/ruff', number: 13628, title: 'Expand formatter examples', label: 'Help wanted', age: 7 },
  { repo: 'prettier/prettier', number: 16898, title: 'Add examples for embedded languages', label: 'Documentation', age: 8 },
  { repo: 'sveltejs/svelte', number: 15148, title: 'Add a minimal transition example', label: 'Good first issue', age: 9 },
]
const pulls = [
  { repo: 'vitejs/vite', number: 18504, title: 'Update the plugin guide', label: 'Merged', age: 0 },
  { repo: 'withastro/astro', number: 13009, title: 'Add examples for content collections', label: 'Merged', age: 1 },
  { repo: 'shadcn-ui/ui', number: 6801, title: 'Improve accessible names in examples', label: 'Merged', age: 3 },
  { repo: 'vuejs/core', number: 12301, title: 'Add tests for scoped slots', label: 'Merged', age: 4 },
  { repo: 'sveltejs/svelte', number: 15212, title: 'Clarify data loading in starter docs', label: 'Merged', age: 5 },
  { repo: 'astral-sh/ruff', number: 13801, title: 'Polish command-line help examples', label: 'Merged', age: 6 },
  { repo: 'prettier/prettier', number: 17001, title: 'Update playground examples', label: 'In review', age: 2 },
  { repo: 'psf/requests', number: 6804, title: 'Improve timeout documentation', label: 'Open', age: 5 },
]
const history = [1, 3, 2, 4, 0, 2, 3, 1, 4, 3, 2, 1, 3, 5, 2, 4, 2, 3, 2, 4, 5, 2, 5, 3, 7, 4, 6, 1]
const dateAt = (ago: number) => {
  const date = new Date()
  date.setDate(date.getDate() - ago)
  return date
}
const agoText = (ago: number) => ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : `${ago} days ago`
const neutral = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm font-medium hover:border-muted hover:bg-white/5'
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-limepop px-4 text-sm font-bold text-base hover:bg-[#e6ff64]'
const panel = 'rounded-2xl border border-line bg-panel'

function CountUp({ value }: { value: number }) {
  const [n, setN] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(value); return }
    const start = performance.now(), a = from.current
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 900)
      setN(Math.round(a + (value - a) * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <>{n}</>
}

function Skeleton() {
  return <div aria-busy="true" aria-label="Loading" className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="skeleton h-40 rounded-2xl border border-line"/>)}</div>
}

export function FlowMark({ size = 37 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40" className="shrink-0"><rect width="40" height="40" rx="10" fill="#d7ff00"/><path d="M12 28V16m0 8c0-5 4-7 8-7 4 0 7-2 7-6" fill="none" stroke="#171717" strokeWidth="2.5" strokeLinecap="round"/><circle cx="12" cy="29" r="3" fill="#d7ff00" stroke="#171717" strokeWidth="2.5"/><circle cx="27" cy="11" r="3" fill="#d7ff00" stroke="#171717" strokeWidth="2.5"/><circle cx="12" cy="13" r="3" fill="#d7ff00" stroke="#171717" strokeWidth="2.5"/></svg>
}

export function Avatar() {
  return <svg aria-hidden="true" viewBox="0 0 36 36" width="34" height="34" className="shrink-0 rounded-full"><rect width="36" height="36" fill="#ffb182"/><path d="M4 37c0-8 6-11 14-11s14 3 15 11" fill="#6c49af"/><path d="M10 17c-2-8 1-12 9-12 7 0 10 6 8 13l-2 7H12Z" fill="#34211f"/><path d="M12 15c3 0 5-2 6-4 2 3 5 4 7 4v5c0 5-3 8-7 8s-7-3-7-8Z" fill="#a25436"/><path d="M15 18h.1m5.9 0h.1m-5 4c1 1 2 1 3 0" stroke="#241813" strokeWidth="1.5" strokeLinecap="round"/></svg>
}

function HeroArt() {
  return <svg aria-hidden="true" viewBox="0 0 540 285" className="pointer-events-none absolute right-0 top-0 hidden h-full w-[55%] lg:block" preserveAspectRatio="xMaxYMid slice">
    <defs>
      <pattern id="hero-grid" width="23" height="23" patternUnits="userSpaceOnUse"><path d="M23 0H0v23" fill="none" stroke="#171717" strokeOpacity=".18" strokeWidth="1"/></pattern>
      <pattern id="hero-lines" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0v6" stroke="#171717" strokeWidth="2"/></pattern>
    </defs>
    <path d="M89 0h451v285H89z" fill="url(#hero-grid)"/>
    <circle cx="500" cy="249" r="93" fill="url(#hero-lines)" opacity=".35"/>
    <path d="M416-55 492 15 432 67 362 3Z" fill="#ff8a3d" stroke="#171717" strokeWidth="2"/>
    <path d="m431 0 31 30m-45-17 30 30m-43-17 29 29" stroke="#171717" strokeWidth="2"/>
    <path d="m179 34 6 16 16 6-16 6-6 16-6-16-16-6 16-6Z" fill="#fff" stroke="#171717" strokeWidth="2"/>
    <path d="m467 169 8 22 22 8-22 7-8 23-8-23-22-7 22-8Z" fill="#ff4d6d" stroke="#171717" strokeWidth="2"/>
    <path d="M117 212h36m-18-18v36M481 86h19m-9-10v20" stroke="#171717" strokeWidth="2"/>
    <ellipse cx="313" cy="143" rx="186" ry="49" transform="rotate(-21 313 143)" fill="none" stroke="#171717" strokeWidth="2" strokeDasharray="4 6"/>
    <circle cx="309" cy="139" r="105" fill="#171717" stroke="#171717" strokeWidth="2"/>
    <circle cx="304" cy="133" r="105" fill="#242424" stroke="#171717" strokeWidth="3"/>
    {[96, 88, 80, 72, 64].map(r => <circle key={r} cx="304" cy="133" r={r} fill="none" stroke="#555" strokeWidth="1"/>)}
    <path d="M224 87a91 91 0 0 1 64-44m61 166a90 90 0 0 0 36-42" fill="none" stroke="#797979" strokeWidth="1.5" strokeLinecap="round"/>
    <circle cx="304" cy="133" r="49" fill="#d7ff00" stroke="#171717" strokeWidth="2"/>
    <g transform="rotate(-13 304 133)" fill="none" stroke="#171717" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="m287 122-12 11 12 11m34-22 12 11-12 11m-11-28-12 34"/></g>
    <path d="M167 179c6 17 79 11 163-13 81-23 145-57 144-75" fill="none" stroke="#171717" strokeWidth="17" strokeLinecap="round"/>
    <path d="M167 179c6 17 79 11 163-13 81-23 145-57 144-75" fill="none" stroke="#d7ff00" strokeWidth="13" strokeLinecap="round"/>
    <circle cx="164" cy="170" r="10" fill="#d7ff00" stroke="#171717" strokeWidth="2"/>
    <path d="m208 225 5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" fill="#fff" stroke="#171717" strokeWidth="2"/>
    <circle cx="428" cy="100" r="5" fill="#55dde0" stroke="#171717" strokeWidth="2"/>
    <path d="m391 248 37-10m-34 17 22-6" stroke="#171717" strokeWidth="2" strokeLinecap="round"/>
  </svg>
}

function RepoMark({ mark }: { mark: string }) {
  const marks: Record<string, ReactNode> = {
    vite: <><defs><linearGradient id="vite-mark" x2="1" y2="1"><stop stopColor="#55dde0"/><stop offset="1" stopColor="#a451f6"/></linearGradient></defs><path d="M2 5l11 15L23 4 13 6Z" fill="url(#vite-mark)"/><path d="m13 2-3 10 4-1-2 7 7-10-5 1 2-7Z" fill="#ffe35a"/></>,
    astro: <><path d="m9 3-5 13 4-1 4-9 4 9 4 1-5-13Z" fill="#fff"/><path d="M9 17c3 2 5 2 7-1 0 5-3 4-4 7-2-1-3-3-3-6Z" fill="#ff4d6d"/></>,
    ui: <path d="m5 18 13-13m-8 15L20 10" stroke="white" strokeWidth="2.2" strokeLinecap="round"/>,
    vue: <path d="M2 5h5l5 8 5-8h5L12 22Z" fill="#55dde0"/>,
    py: <><path d="M5 5h12v7H5z" fill="#55dde0"/><path d="M7 12h12v7H7z" fill="#d7ff00"/></>,
    ruff: <path d="m13 1-9 13h7l-1 9L21 9h-8l2-8Z" fill="#ff8a3d"/>,
    pretty: <path d="M3 5h15M6 10h15M3 15h15M6 20h15" stroke="#b7a0ff" strokeWidth="2.4" strokeLinecap="round"/>,
    svelte: <path d="M15 3 8 7c-6 4-3 9 1 9m0 5 7-4c6-4 3-9-1-9m-5 6 4-3" fill="none" stroke="#ff8a3d" strokeWidth="3" strokeLinecap="round"/>,
  }
  return <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-base"><svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24">{marks[mark]}</svg></span>
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close() }, [])
  return <dialog ref={ref} aria-label={title} onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === event.currentTarget) onClose() }} className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-auto rounded-2xl border border-line bg-panel p-5 text-white shadow-2xl backdrop:bg-black/70 sm:p-6">
    <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-2xl font-bold">{title}</h2><button className={neutral} aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button></div>
    {children}
  </dialog>
}

function Chart({ expanded = false }: { expanded?: boolean }) {
  const [range, setRange] = useState(7)
  const [selected, setSelected] = useState<number | null>(null)
  const points = history.slice(-range).map((value, index) => ({ value, date: dateAt(range - 1 - index) }))
  return <section className={`${panel} min-w-0 p-5 sm:p-6`} aria-label="Contribution activity chart">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-[23px] font-bold leading-tight tracking-tight">Contribution activity</h2><p className="mt-1 text-sm text-muted">Your open source rhythm, day by day.</p></div>
      <label className="relative"><span className="sr-only">Activity date range</span><select value={range} onChange={event => { setRange(Number(event.target.value)); setSelected(null) }} className="min-h-11 appearance-none rounded-lg border border-line bg-base py-2 pr-8 pl-3 text-sm"><option value={7}>Last 7 days</option><option value={14}>Last 14 days</option><option value={28}>Last 28 days</option></select><span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-muted"><Icon name="down" size={15}/></span></label>
    </div>
    <div className={`mt-5 grid grid-cols-[24px_minmax(0,1fr)] ${expanded ? 'h-[260px]' : 'h-[156px]'}`}>
      <div aria-hidden="true" className="relative mr-2 mb-7 font-display text-xs text-muted">{[8, 6, 4, 2, 0].map(tick => <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${(8 - tick) * 12.5}%` }}>{tick}</span>)}</div>
      <div className="relative min-w-0">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 bottom-7">{[0, 25, 50, 75, 100].map(tick => <div key={tick} className="absolute w-full border-t border-dashed border-[#505050]" style={{ top: `${tick}%` }}/>)}</div>
        <div className="relative grid h-full min-w-0" style={{ gridTemplateColumns: `repeat(${range}, minmax(0, 1fr))` }}>{points.map(({ value, date }, i) => {
          const day = date.toLocaleDateString(undefined, { weekday: 'short' })
          const fullDate = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
          return <div key={i} className="flex min-w-0 flex-col items-center"><button type="button" title={`${fullDate}: ${value} contributions`} aria-label={`${fullDate}: ${value} contributions`} aria-pressed={selected === i} onClick={() => setSelected(selected === i ? null : i)} className="group relative flex w-full flex-1 items-end justify-center rounded"><span className={`w-2/3 max-w-9 rounded-t-[5px] group-hover:bg-white ${selected === i || value === 7 ? 'bg-limepop' : i % 3 === 0 ? 'bg-[#9a7eef]' : 'bg-lilac'}`} style={{ height: `${value / 8 * 100}%` }}/></button><span aria-hidden="true" className="flex h-7 items-end whitespace-nowrap text-xs text-muted">{range === 7 ? day : i % (range === 14 ? 3 : 7) === 0 ? date.getDate() : ''}</span></div>
        })}</div>
      </div>
    </div>
    <p aria-live="polite" className="mt-3 flex min-h-5 items-center gap-2 text-sm text-muted"><span className="size-2 rounded-full bg-lilac"/>{selected === null ? `${points.reduce((total, day) => total + day.value, 0)} contributions in this period` : `${points[selected].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}: ${points[selected].value} contributions`}</p>
  </section>
}

export default function Workspace({ user, onExit, onReset }: { user: { name: string; avatar?: string; interests: string[] }; onExit: () => void; onReset: () => void }) {
  const [page, setPage] = useState<Page>('Overview')
  const [projects, setProjects] = useState(repos.slice(0, 3).map(repo => repo.id))
  const [tracked, setTracked] = useState(issues.map(issue => issue.number))
  const [following, setFollowing] = useState(pulls.filter(pull => pull.label !== 'Merged').map(pull => pull.number))
  const [modal, setModal] = useState<'search' | 'notifications' | 'guide' | 'account' | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [mobile, setMobile] = useState(false)
  const [unread, setUnread] = useState(true)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 2800); return () => clearTimeout(t) }, [notice])
  useEffect(() => { setLoading(true); const t = setTimeout(() => setLoading(false), 350); return () => clearTimeout(t) }, [page])
  const first = user.name.split(' ')[0]
  const main = useRef<HTMLElement>(null)
  const go = (next: Page) => {
    setPage(next); setQuery(''); setFilter('All'); setMobile(false); setModal(null)
    window.scrollTo(0, 0); requestAnimationFrame(() => main.current?.focus({ preventScroll: true }))
  }
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); setSearch(''); setModal('search')
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])
  const toggleProject = (id: string) => {
    const exists = projects.includes(id)
    setProjects(list => exists ? list.filter(p => p !== id) : [...list, id])
    setNotice(exists ? `Stopped tracking ${id}.` : `Now tracking ${id}.`)
  }
  const toggleItem = (isIssue: boolean, id: number) => {
    const list = isIssue ? tracked : following
    const setter = isIssue ? setTracked : setFollowing
    const exists = list.includes(id)
    setter(current => exists ? current.filter(number => number !== id) : [...current, id])
    setNotice(exists ? `Removed #${id} from your watchlist.` : `Added #${id} to your watchlist.`)
  }
  const summary: { label: string; value: number; icon: IconName; color: string; caption: string; page: Page }[] = [
    { label: 'Contributions', value: history.reduce((total, value) => total + value, 0), icon: 'activity', color: 'bg-limepop', caption: 'In the last 28 days', page: 'Activity' },
    { label: 'Projects tracked', value: projects.length, icon: 'folder', color: 'bg-lilac', caption: 'In your workspace', page: 'My projects' },
    { label: 'Issues watched', value: tracked.length, icon: 'issue', color: 'bg-tangerine', caption: 'On your watchlist', page: 'Issues' },
    { label: 'Merged PRs', value: pulls.filter(pull => pull.label === 'Merged').length, icon: 'pull', color: 'bg-coral', caption: 'Across all projects', page: 'Pull requests' },
  ]
  const matches = (value: string) => value.toLowerCase().includes(query.trim().toLowerCase())
  const repoResults = repos.filter(repo => (page !== 'My projects' || projects.includes(repo.id)) && (filter === 'All' || repo.language === filter) && matches(`${repo.title} ${repo.id} ${repo.description}`)).sort((a, b) => page === 'Discover' ? Number(user.interests.includes(b.language)) - Number(user.interests.includes(a.language)) : 0)
  const isIssue = page === 'Issues'
  const work = (isIssue ? issues : pulls).filter(item => (filter === 'All' || (filter === 'Watching' ? (isIssue ? tracked : following).includes(item.number) : item.label === filter)) && matches(`${item.repo} ${item.number} ${item.title}`))
  const searchTerm = search.trim().toLowerCase()
  const searchRepos = repos.filter(repo => `${repo.id} ${repo.title}`.toLowerCase().includes(searchTerm))
  const searchWork = [...issues.map(item => ({ ...item, kind: 'Issues' as const })), ...pulls.map(item => ({ ...item, kind: 'Pull requests' as const }))].filter(item => `${item.title} ${item.repo} ${item.number}`.toLowerCase().includes(searchTerm))

  function saveButton(repo: typeof repos[number]) {
    const active = projects.includes(repo.id)
    return <button type="button" title={active ? 'Stop tracking project' : 'Track project'} aria-label={`${active ? 'Stop tracking' : 'Track'} ${repo.title}`} aria-pressed={active} onClick={() => toggleProject(repo.id)} className={`grid size-11 shrink-0 place-items-center rounded-lg border border-transparent hover:border-line hover:bg-base ${active ? 'text-limepop' : 'text-muted'}`}><Icon name="bookmark" size={19}/></button>
  }
  function repoCard(repo: typeof repos[number]) {
    return <article key={repo.id} className={`${panel} page-enter flex min-w-0 flex-col p-5 hover:-translate-y-1 hover:border-muted hover:shadow-lg hover:shadow-black/40`}><div className="flex items-start gap-3"><RepoMark mark={repo.mark}/><div className="min-w-0 flex-1"><h2 className="text-xl font-bold">{repo.title}</h2><p className="break-all text-sm text-muted">{repo.id}</p></div>{saveButton(repo)}</div><p className="my-4 flex-1 text-sm leading-relaxed text-muted">{repo.description}</p><div className="flex flex-wrap items-center justify-between gap-2"><span className="flex items-center gap-2 text-sm"><span className="size-2 rounded-full" style={{ background: repo.color }}/>{repo.language}</span><a className={neutral} href={`https://github.com/${repo.id}`} target="_blank" rel="noreferrer">GitHub <Icon name="up" size={15}/><span className="sr-only"> (opens in a new tab)</span></a></div></article>
  }
  function workRow(item: typeof issues[number], issue: boolean) {
    const active = (issue ? tracked : following).includes(item.number)
    return <article key={item.number} className="page-enter flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-0 sm:gap-4 sm:px-5"><span className={`grid size-11 shrink-0 place-items-center rounded-xl bg-base ${issue ? 'text-tangerine' : 'text-coral'}`}><Icon name={issue ? 'issue' : 'pull'} /></span><div className="min-w-[155px] flex-1"><a href={`https://github.com/${item.repo}/${issue ? 'issues' : 'pull'}`} target="_blank" rel="noreferrer" title="Open the repository’s GitHub listing (new tab)" className="font-display text-lg font-bold hover:text-limepop">{item.title}</a><p className="text-sm text-muted">{item.repo} · #{item.number} · {agoText(item.age)}</p></div><span className={`rounded-full bg-base px-3 py-1 text-sm ${item.label === 'Merged' ? 'text-lilac' : 'text-aqua'}`}>{item.label}</span><button type="button" aria-pressed={active} aria-label={`${active ? 'Unwatch' : 'Watch'} ${item.title}`} className={`${neutral} ${active ? 'text-limepop' : ''}`} onClick={() => toggleItem(issue, item.number)}><Icon name={active ? 'check' : 'bookmark'} size={16}/>{active ? 'Watching' : 'Watch'}</button></article>
  }
  const filterBar = (labels: string[], placeholder: string) => <div className="mb-5 flex flex-wrap items-center gap-3"><label className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-line bg-panel px-3 sm:max-w-72"><Icon name="search" size={18}/><span className="sr-only">{placeholder}</span><input value={query} onChange={event => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted" placeholder={placeholder}/></label><label className="flex items-center gap-2 text-sm text-muted">Filter <select className={`${neutral} bg-panel text-white`} value={filter} onChange={event => setFilter(event.target.value)}>{['All', ...labels].map(label => <option key={label}>{label}</option>)}</select></label></div>

  return <div className="min-h-screen">
    <aside className={`${mobile ? 'block' : 'hidden'} fixed inset-x-0 top-16 z-30 max-h-[calc(100dvh-4rem)] overflow-auto border-b border-line bg-[#1e1e1e] px-4 py-4 md:inset-x-auto md:inset-y-0 md:flex md:h-dvh md:max-h-none md:w-[224px] md:flex-col md:border-r md:border-b-0 md:px-4 md:py-5 xl:w-[238px]`}>
      <button onClick={() => go('Overview')} className="mb-9 hidden min-h-11 items-center gap-2.5 rounded-lg px-2 text-left md:flex"><FlowMark/><span className="font-display text-[23px] font-bold tracking-[-0.055em]">Contrib<span className="text-limepop">Flow</span></span></button>
      <p className="mb-2 px-3 text-xs font-semibold tracking-[.15em] text-muted uppercase">Workspace</p>
      <nav aria-label="Main navigation" className="grid gap-1">{nav.map(({ name, icon }) => <button key={name} onClick={() => go(name)} aria-current={page === name ? 'page' : undefined} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-left text-sm font-semibold ${page === name ? 'bg-limepop text-base' : 'text-muted hover:bg-panel hover:text-white'}`}><Icon name={icon} size={19}/>{name}</button>)}</nav>
      <div className="mt-5 space-y-3 md:mt-auto md:pt-10">
        <div className="relative overflow-hidden rounded-xl border border-[#4b4262] bg-[#2b2538] p-3.5"><span aria-hidden="true" className="absolute -top-4 -right-5 size-20 rounded-full border border-lilac/35 ring-1 ring-lilac/15 ring-offset-8 ring-offset-[#2b2538]"/><div className="relative mb-2 flex items-center gap-2 text-lilac"><Icon name="bolt" size={17}/><span className="text-xs font-bold tracking-[.12em] uppercase">Quick start</span></div><p className="relative font-display text-lg leading-tight font-bold">Find your flow.</p><button onClick={() => setModal('guide')} className="relative mt-1 flex min-h-11 items-center gap-1.5 rounded text-sm font-medium text-lilac hover:text-white">Explore the guide <Icon name="arrow" size={15}/></button></div>
        <div className="flex items-center gap-2 px-2 py-1 text-sm text-muted"><span className="size-2 rounded-full bg-aqua"/> Demo workspace</div>
      </div>
    </aside>

    <div className="md:ml-[224px] xl:ml-[238px]">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-base px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 md:hidden"><button className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-panel" aria-label={mobile ? 'Close navigation' : 'Open navigation'} aria-expanded={mobile} onClick={() => setMobile(!mobile)}><Icon name={mobile ? 'close' : 'menu'}/></button><button onClick={() => go('Overview')} aria-label="ContribFlow overview" className="grid min-h-11 min-w-11 place-items-center rounded-lg"><FlowMark size={32}/></button><span className="hidden font-display text-lg font-bold min-[385px]:inline">ContribFlow</span></div>
        <div className="hidden items-center gap-2 text-sm text-muted md:flex"><span>Workspace</span><span aria-hidden="true">/</span><span className="font-semibold text-white">{page}</span></div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <button className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-line bg-[#202020] px-2.5 text-sm text-muted hover:text-white" onClick={() => { setSearch(''); setModal('search') }} aria-label="Search workspace"><Icon name="search" size={17}/><span className="hidden lg:inline">Search anything…</span><kbd className="ml-5 hidden rounded border border-line px-1.5 font-sans text-xs lg:inline">Ctrl K</kbd></button>
          <button className="relative grid size-11 place-items-center rounded-lg text-muted hover:bg-panel hover:text-white" aria-label={unread ? 'Notifications, unread updates' : 'Notifications'} onClick={() => setModal('notifications')}><Icon name="bell" size={20}/>{unread && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-limepop ring-2 ring-base"/>}</button>
          <div className="hidden h-7 w-px bg-line sm:block"/>
          <div className="flex items-center gap-2.5">{user.avatar ? <img src={user.avatar} alt="" className="size-[34px] shrink-0 rounded-full"/> : <Avatar/>}<span className="hidden text-sm font-semibold xl:inline">{user.name}</span><button onClick={() => setModal('account')} aria-label="Account menu" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-panel hover:text-white"><Icon name="down" size={16}/></button></div>
        </div>
      </header>
      <main id="main" tabIndex={-1} ref={main} className="mx-auto max-w-[1510px] px-4 pt-6 pb-10 focus:outline-none sm:px-6 lg:px-8"><div key={page} className="page-enter">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><p className="mb-1.5 font-display text-xs font-bold tracking-[.18em] text-limepop uppercase">{page === 'Overview' ? '●  THE OPEN SOURCE WORKSPACE' : '●  YOUR WORKSPACE'}</p><h1 className="font-display text-[34px] leading-[1.05] font-bold tracking-[-.045em] sm:text-[41px]">{page === 'Overview' ? 'Good to see you, {first}.' : page === 'Discover' ? 'Find your next project.' : page}</h1>{page !== 'Overview' && <p className="mt-2 text-sm text-muted">{{ Discover: 'Explore open source repositories and make a shortlist.', 'My projects': 'Your shortlist of repositories to come back to.', Issues: 'Keep track of conversations you want to contribute to.', 'Pull requests': 'Follow changes from first review to merge.', Activity: 'See how your contributions add up over time.' }[page]}</p>}</div>
          {page === 'Overview' && <div className="flex items-center gap-2 pb-0.5 text-sm text-muted"><Icon name="calendar" size={17}/><time>{new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</time></div>}
        </div>

        {page === 'Overview' && <>
          <section aria-labelledby="hero-title" className="relative isolate min-h-[252px] overflow-hidden rounded-[18px] bg-lilac text-base">
            <HeroArt/>
            <div aria-hidden="true" className="absolute -right-6 -bottom-12 size-44 rounded-full border-[22px] border-base/10 sm:size-64 lg:hidden"/>
            <div className="relative px-5 py-6 sm:px-8 lg:px-9">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-base/60 bg-lilac px-2.5 py-1 font-display text-xs font-bold tracking-[.1em] uppercase"><Icon name="bolt" size={13}/> Made for contributors</div>
              <h2 id="hero-title" className="mt-2.5 text-[clamp(2.6rem,5vw,4.1rem)] leading-[.92] font-bold tracking-[-.075em]">Small commits.<br/>Big impact.</h2>
              <p className="mt-3 max-w-[365px] text-sm leading-relaxed font-medium">Find your next project and make open source a habit.</p>
              <button onClick={() => go('Discover')} className={`${primary} mt-4 border border-base`}>Discover repositories <Icon name="arrow" size={17}/></button>
            </div>
          </section>

          <section aria-label="Workspace stats" className="my-5 grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
            {summary.map(stat => <button key={stat.label} onClick={() => go(stat.page)} className={`${panel} group relative min-w-0 p-3.5 text-left hover:-translate-y-1 hover:border-muted hover:shadow-lg hover:shadow-black/40 sm:p-4`}>
              <div className="flex items-center justify-between gap-1"><span className={`grid size-9 place-items-center rounded-lg text-base ${stat.color}`}><Icon name={stat.icon} size={19}/></span><span className="text-muted group-hover:text-white"><Icon name="up" size={16}/></span></div>
              <div className="mt-2.5 font-display text-[35px] leading-none font-bold tracking-[-.06em]"><CountUp value={stat.value}/></div><div className="mt-1 text-sm font-semibold">{stat.label}</div><div className="mt-1 text-sm leading-tight text-muted">{stat.caption}</div>
            </button>)}
          </section>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]">
            <Chart/>
            <section className={`${panel} min-w-0 p-5 sm:p-6`}><div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1"><div><h2 className="text-[23px] leading-tight font-bold tracking-tight">On your radar</h2><p className="mt-1 text-sm text-muted">Open source picks to check out.</p></div><button onClick={() => go('Discover')} className="flex min-h-11 items-center gap-1.5 rounded text-sm font-semibold text-limepop hover:text-white">Explore <Icon name="arrow" size={15}/></button></div>
              <div className="mt-2 divide-y divide-line">{repos.slice(0, 3).map(repo => <article key={repo.id} className="flex items-center gap-2.5 py-2"><RepoMark mark={repo.mark}/><div className="min-w-0 flex-1"><a href={`https://github.com/${repo.id}`} className="font-display text-base font-bold hover:text-limepop" target="_blank" rel="noreferrer">{repo.title}<span className="sr-only"> on GitHub (opens in a new tab)</span></a><p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted"><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: repo.color }}/>{repo.language}</span><span className="inline-flex items-center gap-1"><Icon name="star" size={13}/>{repo.stars}</span></p></div>{saveButton(repo)}</article>)}</div>
            </section>
          </div>
        </>}

        {loading && ['Discover', 'My projects', 'Issues', 'Pull requests'].includes(page) && <Skeleton/>}
        {!loading && (page === 'Discover' || page === 'My projects') && <>
          {filterBar(['TypeScript', 'JavaScript', 'Python', 'Rust'], 'Find a repository…')}
          <p className="mb-3 text-sm text-muted" aria-live="polite">{repoResults.length} {repoResults.length === 1 ? 'repository' : 'repositories'}</p>
          {repoResults.length ? <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">{repoResults.map(repoCard)}</div> : <div className={`${panel} p-6`}><h2 className="text-xl font-bold">No repositories here yet.</h2><p className="my-2 text-sm text-muted">Try another search or explore the repository catalog.</p><button className={primary} onClick={() => page === 'My projects' ? go('Discover') : (setFilter('All'), setQuery(''))}>{page === 'My projects' ? 'Discover repositories' : 'Clear filters'}</button></div>}
        </>}

        {!loading && (page === 'Issues' || page === 'Pull requests') && <>
          {filterBar(isIssue ? ['Watching', 'Good first issue', 'Documentation', 'Help wanted'] : ['Watching', 'Open', 'In review', 'Merged'], isIssue ? 'Find an issue…' : 'Find a pull request…')}
          <p className="mb-3 text-sm text-muted" aria-live="polite">{work.length} results · {(isIssue ? tracked : following).length} watching</p>
          {work.length ? <div className={panel}>{work.map(item => workRow(item, isIssue))}</div> : <div className={`${panel} p-6`}><h2 className="text-xl font-bold">No matching results.</h2><button className={`${neutral} mt-3`} onClick={() => { setFilter('All'); setQuery('') }}>Clear filters</button></div>}
        </>}

        {page === 'Activity' && <div className="grid gap-5"><Chart expanded/><section className={`${panel} p-5`}><h2 className="text-2xl font-bold">Recent milestones</h2><div className="mt-2">{pulls.filter(item => item.label === 'Merged').map(item => workRow(item, false))}</div></section></div>}
      </div></main>
    </div>
    <div aria-live="polite" role="status" className="pointer-events-none fixed right-4 bottom-4 z-50 left-4 flex justify-center sm:left-auto sm:justify-end">{notice && <p key={notice} className="toast flex items-center gap-2 rounded-xl border border-line bg-panel px-4 py-3 text-sm font-semibold shadow-2xl"><span className="grid size-6 place-items-center rounded-full bg-limepop text-base"><Icon name="check" size={14}/></span>{notice}</p>}</div>

    {modal === 'search' && <Modal title="Search workspace" onClose={() => setModal(null)}><label className="mb-4 flex min-h-11 items-center gap-2 rounded-lg border border-line bg-base px-3"><Icon name="search" size={18}/><span className="sr-only">Search repositories, issues, and pull requests</span><input autoFocus value={search} onChange={event => setSearch(event.target.value)} placeholder="Repositories, issues, or pull requests…" className="w-full min-w-0 bg-transparent text-sm placeholder:text-muted"/></label>
      {!searchTerm && <p className="mb-2 text-sm text-muted">Jump to a page or start typing to find something specific.</p>}
      {!searchTerm ? nav.map(({ name, icon }) => <button key={name} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm hover:bg-base" onClick={() => go(name)}><Icon name={icon} size={17}/>{name}</button>) : <>
        {searchRepos.slice(0, 5).map(repo => <button key={repo.id} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm hover:bg-base" onClick={() => { go('Discover'); setQuery(repo.id) }}><Icon name="folder" size={17}/>{repo.id}</button>)}
        {searchWork.slice(0, 8).map(item => <button key={`${item.kind}-${item.number}`} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm hover:bg-base" onClick={() => { go(item.kind); setQuery(String(item.number)) }}><Icon name={item.kind === 'Issues' ? 'issue' : 'pull'} size={17}/><span>{item.title} <span className="text-muted">#{item.number}</span></span></button>)}
        {!searchRepos.length && !searchWork.length && <p className="text-sm text-muted">No matches. Try a repository name or issue number.</p>}
      </>}
    </Modal>}
    {modal === 'notifications' && <Modal title="Notifications" onClose={() => setModal(null)}>{unread ? <><div className="mb-4 flex gap-3 rounded-lg bg-base p-4"><span className="text-coral"><Icon name="pull"/></span><div><p className="font-semibold">A pull request was merged</p><p className="mt-1 text-sm text-muted">{pulls[0].repo} · {pulls[0].title} · Today</p></div></div><div className="flex flex-wrap gap-2"><button className={primary} onClick={() => { setUnread(false); go('Pull requests'); setQuery(String(pulls[0].number)) }}>View pull request</button><button className={neutral} onClick={() => setUnread(false)}>Mark as read</button></div></> : <p className="text-sm text-muted">You’re all caught up. No unread updates.</p>}</Modal>}
    {modal === 'account' && <Modal title="Account" onClose={() => setModal(null)}><div className="mb-4 flex items-center gap-3">{user.avatar ? <img src={user.avatar} alt="" className="size-12 rounded-full"/> : <Avatar/>}<div><p className="font-semibold">{user.name}</p><p className="text-sm text-muted">{user.interests.length ? user.interests.join(', ') : 'No language interests set'}</p></div></div><div className="grid gap-2"><button className={neutral} onClick={onExit}>Back to home page</button><button className={neutral} onClick={onReset}>Sign out and reset onboarding</button></div><p className="mt-3 text-sm text-muted">Your profile is stored only in this browser.</p></Modal>}
    {modal === 'guide' && <Modal title="Find your flow." onClose={() => setModal(null)}><p className="mb-4 text-sm text-muted">ContribFlow is your open source workspace. This demo uses sample activity, and changes last until you reload.</p><ol className="grid gap-2">{[{ name: 'Discover', text: 'Find a repository that matches your interests.' }, { name: 'My projects', text: 'Bookmark projects to build your shortlist.' }, { name: 'Issues', text: 'Browse good first issues and watch the ones you like.' }].map(({ name, text }, i) => <li key={name} className="flex items-center gap-3 rounded-lg bg-base p-3 text-sm"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-lilac font-bold text-base">{i + 1}</span>{text}</li>)}</ol><button className={`${primary} mt-4`} onClick={() => go('Discover')}>Find a project <Icon name="arrow" size={17}/></button></Modal>}
  </div>
}
