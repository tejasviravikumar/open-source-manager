import { useState } from 'react'
import Landing from './Landing'
import Onboarding from './Onboarding'
import Workspace from './App'

export type Profile = { login: string; name: string; avatar?: string; interests: string[] }
const KEY = 'contribflow.profile'
const load = (): Profile | null => {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { return null }
}

export default function Root() {
  const [profile, setProfile] = useState<Profile | null>(load)
  const [view, setView] = useState<'landing' | 'onboarding' | 'app'>('landing')
  const enter = () => setView(profile ? 'app' : 'onboarding')
  const show = (next: typeof view) => { window.scrollTo(0, 0); setView(next) }
  if (view === 'onboarding') return <Onboarding onExit={() => show('landing')} onDone={p => { localStorage.setItem(KEY, JSON.stringify(p)); setProfile(p); show('app') }} />
  if (view === 'app') return <Workspace user={{ name: profile?.name || 'Developer', avatar: profile?.avatar, interests: profile?.interests || [] }} onExit={() => show('landing')} onReset={() => { localStorage.removeItem(KEY); setProfile(null); show('landing') }} />
  return <Landing onStart={() => { window.scrollTo(0, 0); enter() }} returning={!!profile} />
}
