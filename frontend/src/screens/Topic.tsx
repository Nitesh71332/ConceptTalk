
import { useState } from 'react'
import type { Health, Lang, Level } from '../types'
import { Spinner } from '../components/ui'

const SUBJECTS: Record<string, string[]> = {
  DSA: ['Binary Search', 'Recursion', 'Stacks and Queues'],
  DBMS: ['DBMS Normalization', 'ACID Properties', 'Indexing'],
  'Operating Systems': ['Deadlocks', 'Process Scheduling', 'Paging'],
  Mathematics: ['Probability Basics', 'Derivatives'],
  Physics: ["Ohm's Law", "Newton's Laws of Motion"],
  Biology: ['Photosynthesis', 'Cell Division'],
}

const SUBJECT_META: Record<
  string,
  { icon: string; description: string; color: string; accent: string }
> = {
  DSA: {
    icon: '🧩',
    description: 'Problem solving and algorithms',
    color: 'from-sky-100 to-cyan-50 border-sky-200',
    accent: 'text-sky-700',
  },
  DBMS: {
    icon: '🗄️',
    description: 'Databases and data management',
    color: 'from-violet-100 to-purple-50 border-violet-200',
    accent: 'text-violet-700',
  },
  'Operating Systems': {
    icon: '⚙️',
    description: 'Processes, memory and systems',
    color: 'from-emerald-100 to-green-50 border-emerald-200',
    accent: 'text-emerald-700',
  },
  Mathematics: {
    icon: '📐',
    description: 'Numbers, logic and formulas',
    color: 'from-pink-100 to-rose-50 border-pink-200',
    accent: 'text-pink-700',
  },
  Physics: {
    icon: '⚡',
    description: 'Discover how the world works',
    color: 'from-amber-100 to-yellow-50 border-amber-200',
    accent: 'text-amber-700',
  },
  Biology: {
    icon: '🌱',
    description: 'Life, nature and living systems',
    color: 'from-teal-100 to-emerald-50 border-teal-200',
    accent: 'text-teal-700',
  },
}

const LANGS: Lang[] = ['English', 'Hindi', 'Telugu', 'Mixed']
const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced']

interface Props {
  health: Health | null
  language: Lang
  level: Level
  busy: boolean
  onLang: (language: Lang) => void
  onLevel: (level: Level) => void
  onPick: (topic: string) => void
}

export default function Topic({
  health,
  language,
  level,
  busy,
  onLang,
  onLevel,
  onPick,
}: Props) {
  const demo = health?.mode === 'demo'
  const [subject, setSubject] = useState('DSA')
  const [custom, setCustom] = useState('')

  const topics = demo
    ? health?.demo_topics ?? []
    : SUBJECTS[subject] ?? []

  const submitCustom = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = custom.trim()
    if (!value || busy) return
    onPick(value)
  }

  return (
    <section className="relative isolate min-h-[calc(100dvh-172px)] w-full overflow-hidden bg-gradient-to-br from-sky-100 via-[#F7FAFF] to-violet-100 px-4 py-8 sm:px-7 sm:py-10 lg:px-10 xl:px-14">

      {/* Full-width decorative background */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-32 size-[480px] rounded-full bg-sky-300/30 blur-[110px]" />
        <div className="absolute -right-40 top-10 size-[520px] rounded-full bg-cyan-300/35 blur-[120px]" />
        <div className="absolute -bottom-48 left-1/3 size-[500px] rounded-full bg-violet-300/25 blur-[120px]" />
      </div>

      <div className="ct-page-content mx-auto w-full max-w-[1600px]">

        {/* Page heading */}
        <header className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/75 px-4 py-2.5 text-xs font-extrabold tracking-wider text-sky-800 shadow-sm backdrop-blur">
            <span>✨</span>
            YOUR LEARNING JOURNEY STARTS HERE
          </div>

          <h1 className="mt-6 text-4xl font-black leading-tight tracking-tight text-[#25345C] sm:text-5xl lg:text-6xl">
            What do you want to
            <span className="mt-1 block bg-gradient-to-r from-sky-600 via-cyan-500 to-violet-500 bg-clip-text text-transparent">
              learn today?
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
            Choose a subject and topic. Then teach it to your AI classmate
            and discover how well you really understand it.
          </p>
        </header>

        {/* Demo topic panel */}
        {demo && (
          <section className="mt-10 rounded-[28px] border border-sky-200/70 bg-white/65 p-5 shadow-sm backdrop-blur-xl sm:p-7 lg:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold tracking-widest text-sky-700">
                  DEMO TOPICS
                </p>
                <h2 className="mt-2 text-2xl font-extrabold text-[#25345C] sm:text-3xl">
                  Try a sample topic
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Pick a topic and start teaching your AI classmate.
                </p>
              </div>

              <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-sky-100 to-violet-100 text-3xl">
                📚
              </span>
            </div>

            {topics.length > 0 ? (
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {topics.map((topic, index) => (
                  <button
                    key={topic}
                    type="button"
                    disabled={busy}
                    onClick={() => onPick(topic)}
                    className="group flex min-h-[66px] items-center justify-between gap-3 rounded-2xl border border-sky-100 bg-gradient-to-r from-sky-500 to-cyan-500 px-4 py-3 text-left font-bold text-white shadow-md shadow-sky-100 transition duration-200 hover:-translate-y-1 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-sm font-extrabold text-sky-700 shadow-sm">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0 text-sm sm:text-base">
                        {topic}
                      </span>
                    </span>
                    <span className="text-xl transition-transform group-hover:translate-x-1">
                      →
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-6 rounded-xl bg-sky-50 p-4 text-sm text-slate-600">
                No demo topics are available right now. Please check the backend connection.
              </p>
            )}

            <p className="mt-5 rounded-xl border border-amber-100 bg-amber-50/80 p-3 text-xs leading-6 text-amber-800">
              💡 Demo mode provides preset topics. Configure an AI provider
              to study custom topics with AI-generated content.
            </p>
          </section>
        )}

        {/* Subject selection in AI mode */}
        {!demo && (
          <section className="mt-10">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold tracking-widest text-sky-700">
                  STEP 1
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-[#25345C] sm:text-3xl">
                  Explore subjects
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Select a subject to discover topics.
                </p>
              </div>

              <span className="rounded-full border border-white bg-white/75 px-4 py-2 text-xs font-bold text-violet-700 shadow-sm">
                {Object.keys(SUBJECTS).length} subjects
              </span>
            </div>

            <div
              role="group"
              aria-label="Choose a subject"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
            >
              {Object.keys(SUBJECTS).map(name => {
                const meta = SUBJECT_META[name]
                const selected = name === subject

                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSubject(name)}
                    className={`group flex min-h-[112px] items-center gap-4 rounded-2xl border bg-gradient-to-br p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg ${meta.color} ${
                      selected
                        ? 'ring-2 ring-sky-500 ring-offset-2 ring-offset-[#F7FAFF]'
                        : 'opacity-90'
                    }`}
                  >
                    <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/85 text-3xl shadow-sm transition group-hover:scale-105">
                      {meta.icon}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-extrabold text-[#25345C]">
                        {name}
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-slate-600">
                        {meta.description}
                      </span>
                    </span>

                    <span className={`text-xl ${selected ? 'text-sky-600' : 'text-slate-400'}`}>
                      {selected ? '✓' : '›'}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {/* Topic list and custom topic */}
        {!demo && (
          <section className="mt-10 rounded-[28px] border border-white/90 bg-white/65 p-5 shadow-sm backdrop-blur-xl sm:p-7 lg:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold tracking-widest text-sky-700">
                  STEP 2 · CHOOSE A TOPIC
                </p>
                <h2 className="mt-2 text-2xl font-extrabold text-[#25345C] sm:text-3xl">
                  Explore {subject}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Choose a topic or enter your own.
                </p>
              </div>

              <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-sky-100 to-violet-100 text-3xl">
                📖
              </span>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {topics.map((topic, index) => (
                <button
                  key={topic}
                  type="button"
                  disabled={busy}
                  onClick={() => onPick(topic)}
                  className="group flex min-h-[66px] items-center justify-between gap-3 rounded-2xl border border-sky-100 bg-gradient-to-r from-sky-50 to-violet-50 px-4 py-3 text-left font-bold text-[#25345C] shadow-sm transition hover:-translate-y-1 hover:border-sky-300 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-sm font-bold text-sky-700 shadow-sm">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm sm:text-base">{topic}</span>
                  </span>
                  <span className="text-lg text-sky-500 transition group-hover:translate-x-1">
                    →
                  </span>
                </button>
              ))}
            </div>

            <form onSubmit={submitCustom} className="mt-7 border-t border-sky-100 pt-6">
              <label
                htmlFor="custom-topic"
                className="block text-sm font-extrabold text-[#25345C]"
              >
                Or enter your own topic
              </label>

              <p className="mt-1 text-xs text-slate-500">
                Study something specific you want to understand.
              </p>

              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <input
                  id="custom-topic"
                  value={custom}
                  onChange={event => setCustom(event.target.value)}
                  disabled={busy}
                  maxLength={120}
                  placeholder="e.g. Dynamic Programming, Neural Networks..."
                  className="min-h-13 min-w-0 flex-1 rounded-xl border border-sky-100 bg-white/90 px-4 py-3 text-sm text-[#25345C] outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={busy || !custom.trim()}
                  className="min-h-13 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 px-7 py-3 font-bold text-white shadow-md shadow-sky-100 transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Explore topic →
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Learning preferences */}
        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-[24px] border border-white/90 bg-gradient-to-br from-violet-100/90 to-pink-50/90 p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-white/80 text-2xl">
                🌐
              </span>
              <div>
                <label
                  htmlFor="learning-language"
                  className="block text-base font-extrabold text-[#25345C]"
                >
                  Learning language
                </label>
                <p className="mt-1 text-xs text-slate-500">
                  Choose how you want to communicate.
                </p>
              </div>
            </div>

            <select
              id="learning-language"
              className="mt-5 min-h-12 w-full rounded-xl border border-white bg-white/90 px-3 text-sm font-semibold text-[#25345C] outline-none focus:border-violet-300 focus:ring-2 focus:ring-violet-100"
              value={language}
              onChange={event => onLang(event.target.value as Lang)}
            >
              {LANGS.map(item => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>

          <div className="rounded-[24px] border border-white/90 bg-gradient-to-br from-emerald-100/90 to-cyan-50/90 p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-white/80 text-2xl">
                🎯
              </span>
              <div>
                <label
                  htmlFor="learning-level"
                  className="block text-base font-extrabold text-[#25345C]"
                >
                  Your current level
                </label>
                <p className="mt-1 text-xs text-slate-500">
                  We'll adapt the learning experience.
                </p>
              </div>
            </div>

            <select
              id="learning-level"
              className="mt-5 min-h-12 w-full rounded-xl border border-white bg-white/90 px-3 text-sm font-semibold text-[#25345C] outline-none focus:border-emerald-300 focus:ring-2 focus:ring-emerald-100"
              value={level}
              onChange={event => onLevel(event.target.value as Level)}
            >
              {LEVELS.map(item => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
        </section>

        {busy && (
          <div className="mt-6 rounded-2xl border border-sky-100 bg-white/85 p-5 shadow-sm">
            <Spinner label="Preparing your refresher…" />
          </div>
        )}

        <footer className="mt-8 border-t border-sky-200/60 py-5 text-center text-xs text-slate-500">
          Choose a topic, explain it in your own words, and learn by teaching.
        </footer>
      </div>
    </section>
  )
}
