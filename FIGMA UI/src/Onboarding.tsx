import { useMemo, useState } from 'react'
import { Avatar, FlowMark, Icon } from './App'
import type { IconName } from './App'
import { Star } from './Landing'
import type { Profile } from './Root'

type Gh = { login: string; name: string | null; avatar_url: string; bio: string | null; public_repos: number; followers: number; following: number; html_url: string }
const langs = ['Java', 'Python', 'JavaScript', 'TypeScript', 'C++', 'Go', 'Rust', 'Kotlin']
const tiles: { t: string; d: string; icon: IconName; bg: string }[] = [
  { t: 'Repository discovery', d: 'Browse projects by language and find your next contribution.', icon: 'compass', bg: 'bg-limepop' },
  { t: 'Tracked repositories', d: 'Bookmark projects to build a personal shortlist.', icon: 'folder', bg: 'bg-lilac' },
  { t: 'Issues', d: 'Watch good first issues and help-wanted threads.', icon: 'issue', bg: 'bg-tangerine' },
  { t: 'Pull requests', d: 'Follow changes from review to merge.', icon: 'pull', bg: 'bg-coral' },
  { t: 'Contributions', d: 'See your open source rhythm over time.', icon: 'activity', bg: 'bg-aqua' },
]
const colors = ['#d7ff00', '#ff4d6d', '#ff8a3d', '#b7a0ff', '#55dde0']

function Confetti() {
  const bits = useMemo(() => Array.from({ length: 48 }, (_, i) => ({ left: Math.random() * 100, dx: (Math.random() - .5) * 200, rot: 360 + Math.random() * 720, t: 2.6 + Math.random() * 2, delay: Math.random() * .8, c: colors[i % 5], w: 6 + Math.random() * 6 })), [])
  return <div aria-hidden="true">{bits.map((b, i) => <span key={i} className="confetti" style={{ left: `${b.left}%`, width: b.w, height: b.w * 1.6, background: b.c, '--dx': `${b.dx}px`, '--rot': `${b.rot}deg`, '--t': `${b.t}s`, '--delay': `${b.delay}s` } as React.CSSProperties}/>)}</div>
}

export default function Onboarding({ onDone, onExit }: { onDone: (p: Profile) => void; onExit: () => void }) {
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState<'next' | 'prev'>('next')
  const [input, setInput] = useState('')
  const [gh, setGh] = useState<Gh | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [error, setError] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [seen, setSeen] = useState<string | null>(null)
  const total = 5
  const go = (n: number) => { setDir(n > step ? 'next' : 'prev'); setStep(n) }

  async function lookup() {
    const name = input.trim().replace(/^@/, '')
    if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(name)) { setStatus('error'); setError('Enter a valid GitHub username (letters, numbers and single hyphens).'); return }
    setStatus('loading'); setError('')
    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(name)}`)
      if (res.status === 404) throw new Error(`We couldn't find a GitHub user named "${name}".`)
      if (res.status === 403) throw new Error('GitHub is rate-limiting requests right now. Try again in a few minutes or skip this step.')
      if (!res.ok) throw new Error('Something went wrong reaching GitHub. Please try again.')
      setGh(await res.json()); setStatus('idle'); go(1)
    } catch (e) {
      setStatus('error'); setError(e instanceof TypeError ? 'Could not reach GitHub. Check your connection or skip this step.' : (e as Error).message)
    }
  }
  const finish = () => onDone({ login: gh?.login || '', name: gh?.name || gh?.login || 'Developer', avatar: gh?.avatar_url, interests: picked })
  const btn = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 font-bold'
  const display = gh?.name || gh?.login

  return <div className="relative min-h-dvh overflow-hidden bg-base">
    <Star className="float absolute top-16 left-[8%]" size={30}/><Star className="spin-slow absolute right-[7%] bottom-24" color="#b7a0ff" size={50}/>
    <header className="relative mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-5">
      <button onClick={onExit} className="flex min-h-11 items-center gap-2" aria-label="Back to ContribFlow home"><FlowMark size={32}/><span className="font-display text-lg font-bold">ContribFlow</span></button>
      <span className="text-sm text-muted">Step {step + 1} of {total}</span>
    </header>
    <div className="relative mx-auto max-w-3xl px-4"><div role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1} aria-label="Onboarding progress" className="h-2 overflow-hidden rounded-full bg-panel"><div className="h-full rounded-full bg-limepop transition-[width] duration-500 ease-out" style={{ width: `${(step + 1) / total * 100}%` }}/></div></div>

    <main className="relative mx-auto max-w-3xl px-4 pt-10 pb-16">
      <div key={step} className={dir === 'next' ? 'slide-next' : 'slide-prev'}>
        {step === 0 && <section>
          <div className="bob mb-6 inline-block">{gh ? <img src={gh.avatar_url} alt="" className="size-24 rounded-full border-4 border-limepop"/> : <div className="rounded-full border-4 border-limepop p-0.5"><Avatar/></div>}</div>
          <h1 className="font-display text-[clamp(2.3rem,7vw,4.2rem)] leading-[.95] font-bold tracking-[-.055em] uppercase">Hey developer, welcome to <span className="text-limepop">ContribFlow!</span></h1>
          <p className="mt-4 max-w-xl text-lg text-muted">Let's set up your workspace in a minute. Start by telling us your GitHub username, and we'll fetch your public profile.</p>
          <form className="mt-6 max-w-md" onSubmit={e => { e.preventDefault(); lookup() }} noValidate>
            <label htmlFor="gh" className="mb-2 block text-sm font-semibold">GitHub username</label>
            <div className="flex gap-2"><input id="gh" value={input} onChange={e => { setInput(e.target.value); setStatus('idle') }} autoFocus autoComplete="username" spellCheck={false} placeholder="e.g. torvalds" aria-invalid={status === 'error'} aria-describedby="gh-err" className="min-h-12 min-w-0 flex-1 rounded-lg border border-line bg-panel px-3 focus:border-limepop"/><button type="submit" disabled={status === 'loading'} className={`${btn} bg-limepop text-base hover:bg-[#e6ff64]`}>{status === 'loading' ? <><span className="size-4 animate-spin rounded-full border-2 border-base border-t-transparent"/>Looking…</> : <>Let's go! <Icon name="arrow" size={18}/></>}</button></div>
            <p id="gh-err" role="alert" className="mt-2 min-h-5 text-sm text-coral">{status === 'error' ? error : ''}</p>
          </form>
          <button onClick={() => go(2)} className="mt-2 min-h-11 text-sm text-muted underline hover:text-white">Skip and continue without a profile</button>
        </section>}

        {step === 1 && gh && <section>
          <h1 className="font-display text-4xl font-bold tracking-[-.05em] uppercase sm:text-5xl">Your GitHub profile</h1>
          <div className="mt-6 flex flex-col gap-5 rounded-2xl border border-line bg-panel p-5 sm:flex-row sm:items-center sm:p-6">
            <img src={gh.avatar_url} alt={`${gh.login} avatar`} className="size-24 rounded-full border-4 border-lilac"/>
            <div className="min-w-0 flex-1"><h2 className="text-2xl font-bold">{display}</h2><a href={gh.html_url} target="_blank" rel="noreferrer" className="text-aqua hover:underline">@{gh.login}</a>{gh.bio && <p className="mt-2 text-sm text-muted">{gh.bio}</p>}
              <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-base px-3 py-1 text-sm text-limepop"><Icon name="check" size={15}/>Public profile found</p></div>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3">{[['Repositories', gh.public_repos, 'text-limepop'], ['Followers', gh.followers, 'text-lilac'], ['Following', gh.following, 'text-tangerine']].map(([l, v, c]) => <div key={l as string} className="rounded-xl border border-line bg-panel p-4"><dd className={`font-display text-3xl font-bold ${c}`}>{v}</dd><dt className="text-sm text-muted">{l}</dt></div>)}</dl>
          <p className="mt-4 text-sm text-muted">We only read public profile data. Nothing is connected to your account.</p>
        </section>}

        {step === 2 && <section>
          <h1 className="font-display text-4xl font-bold tracking-[-.05em] uppercase sm:text-5xl">Your interests</h1>
          <p className="mt-3 text-muted">Pick the languages you love. This is optional, and you can skip it.</p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label="Programming languages">{langs.map((l, i) => { const on = picked.includes(l); return <button key={l} type="button" aria-pressed={on} onClick={() => setPicked(on ? picked.filter(x => x !== l) : [...picked, l])} className={`relative min-h-20 rounded-2xl border-2 p-3 text-left font-display text-lg font-bold hover:-translate-y-1 ${on ? 'scale-[1.03] border-transparent text-base' : 'border-line bg-panel hover:border-muted'}`} style={on ? { background: colors[i % 5] } : undefined}>{l}{on && <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-base text-limepop" style={{ animation: 'pop .25s ease-out' }}><Icon name="check" size={14}/></span>}</button> })}</div>
          <p aria-live="polite" className="mt-4 text-sm text-muted">{picked.length ? `${picked.length} selected` : 'Nothing selected yet'}</p>
        </section>}

        {step === 3 && <section>
          <h1 className="font-display text-4xl font-bold tracking-[-.05em] uppercase sm:text-5xl">Your workspace</h1>
          <p className="mt-3 text-muted">Tap a card to learn what each part does.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">{tiles.map(t => { const on = seen === t.t; return <button key={t.t} type="button" aria-expanded={on} onClick={() => setSeen(on ? null : t.t)} className={`rounded-2xl border p-4 text-left hover:-translate-y-1 ${on ? 'border-transparent ' + t.bg + ' text-base' : 'border-line bg-panel'}`}><span className="flex items-center gap-3"><span className={`grid size-11 place-items-center rounded-xl ${on ? 'bg-base text-white' : t.bg + ' text-base'}`}><Icon name={t.icon}/></span><span className="font-display text-lg font-bold">{t.t}</span></span>{on && <span className="page-enter mt-3 block text-sm">{t.d}</span>}</button> })}</div>
        </section>}

        {step === 4 && <section className="text-center">
          <Confetti/>
          <div className="bob mx-auto mb-6 grid size-24 place-items-center rounded-full bg-limepop text-base"><Icon name="bolt" size={44}/></div>
          <h1 className="font-display text-[clamp(2.4rem,7vw,4.4rem)] leading-[.95] font-bold tracking-[-.055em] uppercase">Your open source era <span className="text-limepop">starts now!</span></h1>
          <p className="mx-auto mt-4 max-w-md text-lg text-muted">You're all set{display ? `, ${display}` : ''}.{picked.length ? ` We'll surface ${picked.join(', ')} projects first.` : ''}</p>
          <button onClick={finish} className={`${btn} mt-8 bg-limepop text-base hover:bg-[#e6ff64]`}>Take me to my dashboard <Icon name="arrow" size={18}/></button>
        </section>}
      </div>

      {step > 0 && step < 4 && <div className="mt-10 flex items-center justify-between gap-3">
        <button onClick={() => go(step === 2 && !gh ? 0 : step - 1)} className={`${btn} border border-line hover:bg-white/5`}>Back</button>
        <div className="flex items-center gap-2">
          {step === 2 && <button onClick={() => { setPicked([]); go(3) }} className="min-h-11 px-3 text-sm text-muted hover:text-white">Skip</button>}
          <button onClick={() => go(step + 1)} className={`${btn} bg-limepop text-base hover:bg-[#e6ff64]`}>Next <Icon name="arrow" size={18}/></button>
        </div>
      </div>}
    </main>
  </div>
}
