import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { FlowMark, Icon } from './App'
import type { IconName } from './App'

export function Star({ className = '', color = '#d7ff00', size = 40, style }: { className?: string; color?: string; size?: number; style?: React.CSSProperties }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40" className={className} style={style}><path d="m20 2 4.5 13.5L38 20l-13.5 4.5L20 38l-4.5-13.5L2 20l13.5-4.5Z" fill={color}/></svg>
}

const features: { title: string; text: string; icon: IconName; bg: string }[] = [
  { title: 'Repository Discovery', text: 'Browse projects by language and find the ones worth your time.', icon: 'compass', bg: 'bg-limepop' },
  { title: 'Repository Tracking', text: 'Bookmark projects and keep your shortlist in one place.', icon: 'folder', bg: 'bg-lilac' },
  { title: 'Issue Management', text: 'Watch good first issues and help-wanted threads.', icon: 'issue', bg: 'bg-tangerine' },
  { title: 'Pull Request Tracking', text: 'Follow every change from first review to merge.', icon: 'pull', bg: 'bg-coral' },
  { title: 'GitHub Integration', text: 'Start from your public GitHub profile and jump straight to repositories.', icon: 'code', bg: 'bg-aqua' },
  { title: 'Contribution Analytics', text: 'See your open source rhythm day by day.', icon: 'activity', bg: 'bg-lilac' },
]

function StepArt({ n }: { n: number }) {
  return <svg aria-hidden="true" viewBox="0 0 160 100" className="h-28 w-full">
    {n === 0 && <><path d="M45 50h70" stroke="#d7ff00" strokeWidth="3" strokeDasharray="6 6" className="dash"/><circle cx="35" cy="50" r="18" fill="#b7a0ff"/><circle cx="125" cy="50" r="18" fill="#d7ff00"/><circle cx="125" cy="50" r="18" fill="none" stroke="#d7ff00" style={{ transformOrigin: '125px 50px', animation: 'pulse-ring 1.8s ease-out infinite' }}/><path d="m117 50 6 6 11-12" stroke="#171717" strokeWidth="3" fill="none" strokeLinecap="round"/><path d="M29 50h12m-6-6v12" stroke="#171717" strokeWidth="3" strokeLinecap="round"/></>}
    {n === 1 && <><g className="bob">{[0, 1, 2].map(i => <rect key={i} x={22 + i * 38} y={24 + i * 6} width="30" height="38" rx="6" fill={['#55dde0', '#b7a0ff', '#ff8a3d'][i]}/>)}</g><g className="float" style={{ '--d': '4s' } as React.CSSProperties}><circle cx="100" cy="62" r="16" fill="none" stroke="#fff" strokeWidth="4"/><path d="m112 74 14 14" stroke="#fff" strokeWidth="4" strokeLinecap="round"/></g></>}
    {n === 2 && <>{[30, 52, 40, 70, 88].map((h, i) => <rect key={i} className="grow" style={{ '--delay': `${i * .12}s` } as React.CSSProperties} x={20 + i * 26} y={92 - h} width="16" height={h} rx="4" fill={i === 4 ? '#d7ff00' : '#ff4d6d'}/>)}</>}
  </svg>
}

export default function Landing({ onStart, returning }: { onStart: () => void; returning: boolean }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const els = document.querySelectorAll('.reveal')
    const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .15 })
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])
  const links: [string, string][] = [['Features', '#features'], ['How it works', '#how'], ['About', '#about']]
  const cta = returning ? 'Open your workspace' : 'Get started with GitHub'
  const d = (s: number) => ({ '--delay': `${s}s` }) as React.CSSProperties
  const section = (id: string, children: ReactNode, cls = '') => <section id={id} className={`scroll-mt-20 px-4 py-20 sm:px-8 ${cls}`}><div className="mx-auto max-w-6xl">{children}</div></section>

  return <div className="relative overflow-x-clip bg-base">
    <header className="sticky top-0 z-30 border-b border-line bg-base/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
        <a href="#top" className="flex min-h-11 items-center gap-2.5"><FlowMark/><span className="font-display text-[23px] font-bold tracking-[-0.055em]">Contrib<span className="text-limepop">Flow</span></span></a>
        <nav aria-label="Landing" className="hidden items-center gap-1 md:flex">{links.map(([l, h]) => <a key={l} href={h} className="flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-muted hover:bg-panel hover:text-white">{l}</a>)}</nav>
        <div className="flex items-center gap-2">
          <button onClick={onStart} className="hidden min-h-11 rounded-lg px-3 text-sm font-semibold text-muted hover:text-white sm:block">Sign in</button>
          <button onClick={onStart} className="inline-flex min-h-11 items-center rounded-lg bg-limepop px-4 text-sm font-bold text-base hover:bg-[#e6ff64]">Get started</button>
          <button className="grid size-11 place-items-center rounded-lg hover:bg-panel md:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}><Icon name={open ? 'close' : 'menu'}/></button>
        </div>
      </div>
      {open && <div className="page-enter border-t border-line px-4 py-3 md:hidden">{[...links, ['Sign in', '']].map(([l, h]) => h ? <a key={l} href={h} onClick={() => setOpen(false)} className="flex min-h-11 items-center text-sm font-semibold">{l}</a> : <button key={l} onClick={onStart} className="flex min-h-11 items-center text-sm font-semibold">{l}</button>)}</div>}
    </header>

    <section id="top" className="relative px-4 pt-14 pb-20 sm:px-8 lg:pt-20">
      <Star className="float absolute top-10 left-[6%]" size={34} style={{ '--d': '6s' } as React.CSSProperties}/>
      <Star className="spin-slow absolute top-[38%] right-[4%] hidden sm:block" color="#ff4d6d" size={46}/>
      <Star className="float absolute bottom-24 left-[3%]" color="#55dde0" size={26} style={{ '--d': '8s' } as React.CSSProperties}/>
      <div aria-hidden="true" className="float absolute top-24 right-[8%] size-16 rotate-12 rounded-2xl bg-tangerine" style={{ '--r': '12deg', '--d': '9s' } as React.CSSProperties}/>
      <div aria-hidden="true" className="float absolute bottom-10 left-[44%] size-12 rounded-full border-[10px] border-lilac" style={{ '--d': '7s' } as React.CSSProperties}/>
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="rise mb-4 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 font-display text-xs font-bold tracking-[.16em] text-limepop uppercase"><Icon name="bolt" size={13}/> Open source, organised</p>
          <h1 className="rise font-display text-[clamp(2.7rem,7vw,5.2rem)] leading-[.92] font-bold tracking-[-.06em] uppercase" style={d(.08)}>Your code.<br/><span className="text-lilac">Your community.</span><br/><span className="text-limepop">Your contribution era.</span></h1>
          <p className="rise mt-6 max-w-lg text-lg leading-relaxed text-muted" style={d(.2)}>Discover open-source projects, track your repositories, manage pull requests and make your developer journey count.</p>
          <div className="rise mt-8 flex flex-wrap gap-3" style={d(.32)}>
            <button onClick={onStart} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-limepop px-5 font-bold text-base hover:-translate-y-0.5 hover:bg-[#e6ff64]"><Icon name="code" size={18}/>{cta}</button>
            <a href="#features" className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-line px-5 font-semibold hover:-translate-y-0.5 hover:border-muted hover:bg-white/5">Explore features <Icon name="down" size={16}/></a>
          </div>
        </div>
        <div className="rise relative" style={d(.25)} aria-hidden="true">
          <div className="float rounded-2xl border border-line bg-panel p-4 shadow-2xl shadow-black/50" style={{ '--d': '9s' } as React.CSSProperties}>
            <div className="mb-3 flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-coral"/><span className="size-2.5 rounded-full bg-tangerine"/><span className="size-2.5 rounded-full bg-limepop"/></div>
            <div className="relative mb-3 overflow-hidden rounded-xl bg-lilac p-4 text-base"><p className="font-display text-2xl leading-[.95] font-bold tracking-[-.06em]">Small commits.<br/>Big impact.</p><Star className="spin-slow absolute -top-2 right-3" color="#ff8a3d" size={44}/></div>
            <div className="mb-3 grid grid-cols-4 gap-2">{[['28', '#d7ff00'], ['3', '#b7a0ff'], ['8', '#ff8a3d'], ['6', '#ff4d6d']].map(([v, c]) => <div key={c} className="rounded-lg border border-line bg-base p-2"><span className="block size-4 rounded" style={{ background: c }}/><p className="mt-1 font-display text-xl font-bold">{v}</p></div>)}</div>
            <div className="flex h-24 items-end gap-2 rounded-xl border border-line bg-base p-3">{[3, 5, 2, 6, 4, 8, 5, 7].map((h, i) => <span key={i} className="grow flex-1 rounded-t" style={{ height: `${h * 11}%`, background: i === 5 ? '#d7ff00' : '#b7a0ff', '--delay': `${.5 + i * .08}s` } as React.CSSProperties}/>)}</div>
          </div>
          <div className="bob absolute -bottom-6 -left-4 flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2 text-sm font-semibold shadow-xl sm:-left-8"><span className="grid size-8 place-items-center rounded-lg bg-coral text-base"><Icon name="pull" size={17}/></span>PR merged</div>
          <div className="bob absolute -top-5 -right-2 flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2 text-sm font-semibold shadow-xl" style={{ animationDelay: '.8s' }}><span className="grid size-8 place-items-center rounded-lg bg-limepop text-base"><Icon name="code" size={17}/></span>&lt;/&gt; ship it</div>
        </div>
      </div>
    </section>

    {section('features', <>
      <div className="reveal mb-10 max-w-xl"><p className="font-display text-xs font-bold tracking-[.18em] text-limepop uppercase">● Features</p><h2 className="mt-2 font-display text-4xl font-bold tracking-[-.045em] sm:text-5xl">Everything for your contribution journey.</h2></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map((f, i) => <article key={f.title} style={d((i % 3) * .1)} className="reveal group rounded-2xl border border-line bg-panel p-6 hover:-translate-y-1.5 hover:border-muted hover:shadow-xl hover:shadow-black/40" ><span className={`grid size-12 place-items-center rounded-xl text-base transition-transform group-hover:rotate-6 group-hover:scale-110 ${f.bg}`}><Icon name={f.icon} size={24}/></span><h3 className="mt-5 text-xl font-bold">{f.title}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p></article>)}</div>
    </>)}

    {section('how', <>
      <div className="reveal mb-10"><p className="font-display text-xs font-bold tracking-[.18em] text-limepop uppercase">● How it works</p><h2 className="mt-2 font-display text-4xl font-bold tracking-[-.045em] sm:text-5xl">Three steps to your first contribution.</h2></div>
      <ol className="grid gap-4 md:grid-cols-3">{['Connect your GitHub account.', 'Discover and track repositories.', 'Manage your contributions.'].map((t, i) => <li key={t} style={d(i * .12)} className="reveal rounded-2xl p-6 text-base" ><div className={`rounded-2xl p-6 ${['bg-lilac', 'bg-aqua', 'bg-tangerine'][i]}`}><span className="font-display text-6xl font-bold tracking-[-.06em]">0{i + 1}</span><StepArt n={i}/><p className="font-display text-xl leading-tight font-bold">{t}</p></div></li>)}</ol>
    </>, 'bg-[#1e1e1e]')}

    {section('about', <div className="reveal grid items-center gap-8 md:grid-cols-[1fr_auto]"><div><p className="font-display text-xs font-bold tracking-[.18em] text-limepop uppercase">● About</p><h2 className="mt-2 font-display text-4xl font-bold tracking-[-.045em]">Built for people who contribute.</h2><p className="mt-4 max-w-2xl leading-relaxed text-muted">ContribFlow turns scattered tabs, issue links and half-remembered pull requests into one workspace that makes open source feel like a habit, not a chore.</p></div><Star className="spin-slow hidden md:block" color="#b7a0ff" size={120}/></div>)}

    <section className="relative overflow-hidden bg-limepop px-4 py-24 text-center text-base sm:px-8">
      <Star className="spin-slow absolute top-8 left-[10%]" color="#171717" size={44}/><Star className="float absolute right-[12%] bottom-10" color="#ff4d6d" size={56}/>
      <h2 className="reveal relative mx-auto max-w-3xl font-display text-[clamp(2.4rem,6vw,4.6rem)] leading-[.95] font-bold tracking-[-.06em] uppercase">Ready to make your mark?</h2>
      <button onClick={onStart} className="reveal relative mt-8 inline-flex min-h-12 items-center gap-2 rounded-lg bg-base px-6 font-bold text-limepop hover:-translate-y-0.5" style={d(.15)}>Start your journey <Icon name="arrow" size={18}/></button>
    </section>

    <footer className="border-t border-line px-4 py-10 sm:px-8"><div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-2.5"><FlowMark size={30}/><span className="font-display text-lg font-bold">ContribFlow</span></div>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-5 text-sm text-muted">{[['Features', '#features'], ['How it works', '#how'], ['GitHub', 'https://github.com'], ['Documentation', 'https://opensource.guide']].map(([l, h]) => <a key={l} href={h} {...(h.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})} className="flex min-h-11 items-center hover:text-white">{l}</a>)}</nav>
      <p className="text-sm text-muted">© {new Date().getFullYear()} ContribFlow. All rights reserved.</p>
    </div></footer>
  </div>
}
