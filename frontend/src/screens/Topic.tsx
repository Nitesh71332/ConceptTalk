import { useState } from 'react'
import type { Health, Lang, Level } from '../types'
import { btnGhost, btnPrimary, Spinner } from '../components/ui'

const SUBJECTS: Record<string, string[]> = {
  DSA: ['Binary Search', 'Recursion', 'Stacks and Queues'],
  DBMS: ['DBMS Normalization', 'ACID Properties', 'Indexing'],
  'Operating Systems': ['Deadlocks', 'Process Scheduling', 'Paging'],
  Mathematics: ['Probability Basics', 'Derivatives'],
  Physics: ["Ohm's Law", "Newton's Laws of Motion"],
  Biology: ['Photosynthesis', 'Cell Division'],
}
const LANGS: Lang[] = ['English', 'Hindi', 'Telugu', 'Mixed']
const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced']
const sel = 'min-h-12 rounded-lg border border-chalk/30 bg-board px-3 text-chalk'

interface Props {
  health: Health | null; language: Lang; level: Level; busy: boolean
  onLang: (l: Lang) => void; onLevel: (l: Level) => void; onPick: (topic: string) => void
}

export default function Topic({ health, language, level, busy, onLang, onLevel, onPick }: Props) {
  const demo = health?.mode === 'demo'
  const [subject, setSubject] = useState('DSA')
  const [custom, setCustom] = useState('')
  const topics = demo ? health!.demo_topics : SUBJECTS[subject]

  return (
    <section className="space-y-6 pt-4">
      <h1 className="text-4xl">What did you study today?</h1>

      {!demo && (
        <div role="group" aria-label="Subject" className="flex flex-wrap gap-2">
          {Object.keys(SUBJECTS).map(s => (
            <button key={s} aria-pressed={s === subject} onClick={() => setSubject(s)}
              className={`${btnGhost} min-h-11 ${s === subject ? 'border-yellow text-yellow' : ''}`}>{s}</button>
          ))}
        </div>
      )}

      <div role="group" aria-label="Topics" className="flex flex-wrap gap-2">
        {topics.map(t => (
          <button key={t} disabled={busy} onClick={() => onPick(t)} className={btnPrimary}>{t}</button>
        ))}
      </div>
      {demo && <p className="text-sm text-dust">Demo mode has three preset topics. Add an AI key to study anything.</p>}

      {!demo && (
        <form onSubmit={e => { e.preventDefault(); if (custom.trim()) onPick(custom.trim()) }} className="flex gap-2">
          <label htmlFor="custom-topic" className="sr-only">Type any topic</label>
          <input id="custom-topic" value={custom} onChange={e => setCustom(e.target.value)} placeholder="Or type any topic…"
            className={`${sel} flex-1`} />
          <button className={btnPrimary} disabled={busy || !custom.trim()}>Go</button>
        </form>
      )}

      <div className="flex flex-wrap gap-4">
        <label className="space-y-1 text-sm text-dust">Language
          <select className={`${sel} block`} value={language} onChange={e => onLang(e.target.value as Lang)}>
            {LANGS.map(l => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm text-dust">Level
          <select className={`${sel} block`} value={level} onChange={e => onLevel(e.target.value as Level)}>
            {LEVELS.map(l => <option key={l}>{l}</option>)}
          </select>
        </label>
      </div>
      {busy && <Spinner label="Preparing your refresher…" />}
    </section>
  )
}
