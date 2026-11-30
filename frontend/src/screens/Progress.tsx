
import { useMemo } from 'react'
import type { HistoryEntry } from '../types'

interface Props {
  history: HistoryEntry[]
  onBack: () => void
  onClear: () => void
}

const panel =
  'rounded-3xl border border-white/80 bg-white/85 p-5 shadow-[0_8px_30px_rgba(64,100,150,0.08)] sm:p-7'

function average(values: number[]) {
  if (!values.length) return 0
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length)
}

function ScoreChart({ entries }: { entries: HistoryEntry[] }) {
  const data = entries.slice(-10)
  const width = 700
  const height = 230
  const padX = 38
  const padY = 25
  const chartWidth = width - padX * 2
  const chartHeight = height - padY * 2

  const points = data.map((entry, index) => ({
    x: data.length === 1
      ? width / 2
      : padX + (index / (data.length - 1)) * chartWidth,
    y: padY + ((100 - Math.max(0, Math.min(100, entry.score))) / 100) * chartHeight,
    score: entry.score,
  }))

  const line = points.map(p => `${p.x},${p.y}`).join(' ')
  const area = points.length
    ? `${padX},${height - padY} ${line} ${points[points.length - 1].x},${height - padY}`
    : ''

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label={`Score trend: ${data.map(d => d.score).join(', ')}`}
      >
        {[0, 25, 50, 75, 100].map(value => {
          const y = padY + ((100 - value) / 100) * chartHeight
          return (
            <g key={value}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray="5 5"
              />
              <text
                x="3"
                y={y + 4}
                fill="#64748B"
                fontSize="13"
              >
                {value}
              </text>
            </g>
          )
        })}

        {points.length > 1 && (
          <polygon points={area} fill="#BAE6FD" opacity="0.4" />
        )}

        {points.length > 1 && (
          <polyline
            points={line}
            fill="none"
            stroke="#0EA5E9"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((point, index) => (
          <g key={data[index].id}>
            <circle
              cx={point.x}
              cy={point.y}
              r="7"
              fill="#FFFFFF"
              stroke="#0EA5E9"
              strokeWidth="4"
            />
            <text
              x={point.x}
              y={Math.max(15, point.y - 13)}
              textAnchor="middle"
              fill="#25345C"
              fontSize="13"
              fontWeight="bold"
            >
              {point.score}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-2 flex justify-between text-xs font-semibold text-slate-500">
        <span>Older sessions</span>
        <span>Recent sessions</span>
      </div>
    </div>
  )
}

function TopicBars({ entries }: { entries: HistoryEntry[] }) {
  const topics = useMemo(() => {
    const grouped = new Map<string, HistoryEntry[]>()

    entries.forEach(entry => {
      const list = grouped.get(entry.topic) ?? []
      list.push(entry)
      grouped.set(entry.topic, list)
    })

    return [...grouped.entries()]
      .map(([topic, sessions]) => ({
        topic,
        sessions,
        average: average(sessions.map(s => s.score)),
        best: Math.max(...sessions.map(s => s.score)),
        latest: sessions[sessions.length - 1].score,
      }))
      .sort((a, b) => b.sessions.length - a.sessions.length)
  }, [entries])

  return (
    <div className="space-y-5">
      {topics.map(item => (
        <div key={item.topic}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-[#25345C] sm:text-lg">
              {item.topic}
            </h3>
            <span className="text-sm font-bold text-violet-700">
              Average {item.average}/100
            </span>
          </div>

          <div className="mt-3 h-4 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-400 to-sky-400 transition-all duration-700"
              style={{ width: `${Math.max(0, Math.min(100, item.average))}%` }}
            />
          </div>

          <div className="mt-2 flex flex-wrap justify-between gap-2 text-sm text-slate-500">
            <span>{item.sessions.length} sessions</span>
            <span>Best: {item.best}</span>
            <span>Latest: {item.latest}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Progress({ history, onBack, onClear }: Props) {
  const sorted = useMemo(
    () => [...history].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    ),
    [history],
  )

  const scores = sorted.map(entry => entry.score)
  const total = history.length
  const avg = average(scores)
  const best = total ? Math.max(...scores) : 0
  const topicsCount = new Set(history.map(entry => entry.topic)).size
  const recent = [...sorted].reverse().slice(0, 10)

  const demoCount = history.filter(entry => entry.source === 'demo').length
  const aiCount = total - demoCount

  return (
    <section className="min-h-screen w-full space-y-7 rounded-[30px] bg-gradient-to-br from-sky-50 via-violet-50 to-emerald-50 p-4 sm:p-7 lg:p-9">

      {/* HEADER */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-extrabold tracking-[0.2em] text-violet-600">
            YOUR LEARNING JOURNEY
          </p>
          <h1 className="mt-2 text-3xl font-black text-[#25345C] sm:text-5xl">
            My Progress
          </h1>
          <p className="mt-2 text-base text-slate-600 sm:text-lg">
            Every explanation makes you a better learner.
          </p>
        </div>

        <button
          onClick={onBack}
          className="min-h-12 rounded-2xl border border-violet-200 bg-white px-6 text-base font-bold text-violet-700 shadow-sm hover:bg-violet-50"
        >
          ← Back
        </button>
      </header>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            title: 'Total sessions',
            value: total,
            icon: '📚',
            color: 'from-sky-100 to-cyan-50',
            detail: 'Learning attempts',
          },
          {
            title: 'Average score',
            value: `${avg}/100`,
            icon: '📈',
            color: 'from-violet-100 to-purple-50',
            detail: 'Across all sessions',
          },
          {
            title: 'Best score',
            value: `${best}/100`,
            icon: '🏆',
            color: 'from-amber-100 to-yellow-50',
            detail: 'Personal best',
          },
          {
            title: 'Topics explored',
            value: topicsCount,
            icon: '🧠',
            color: 'from-emerald-100 to-green-50',
            detail: 'Different topics',
          },
        ].map(item => (
          <article
            key={item.title}
            className={`rounded-3xl border border-white bg-gradient-to-br ${item.color} p-5 shadow-sm`}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-slate-600">
                {item.title}
              </p>
              <span className="text-3xl">{item.icon}</span>
            </div>
            <p className="mt-4 text-4xl font-black text-[#25345C]">
              {item.value}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {item.detail}
            </p>
          </article>
        ))}
      </div>

      {total === 0 ? (
        <div className={`${panel} py-16 text-center`}>
          <div className="text-6xl">🌱</div>
          <h2 className="mt-5 text-2xl font-extrabold text-[#25345C]">
            Your learning journey starts here!
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-slate-500">
            Complete your first teaching session. Your scores, topic
            performance and learning graphs will appear here.
          </p>
          <button
            onClick={onBack}
            className="mt-6 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-500 px-7 py-3 font-bold text-white shadow-lg"
          >
            Start learning →
          </button>
        </div>
      ) : (
        <>
          {/* SCORE TREND */}
          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold tracking-wider text-sky-600">
                  PERFORMANCE ANALYTICS
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-[#25345C] sm:text-3xl">
                  Score improvement
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Your latest 10 sessions, across all topics.
                </p>
              </div>

              <span className="rounded-xl bg-sky-100 px-4 py-2 text-sm font-bold text-sky-700">
                {total} total records
              </span>
            </div>

            <div className="mt-6">
              <ScoreChart entries={sorted} />
            </div>
          </section>

          {/* TOPIC PERFORMANCE */}
          <section className={panel}>
            <p className="text-sm font-extrabold tracking-wider text-violet-600">
              SUBJECT ANALYSIS
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-[#25345C] sm:text-3xl">
              Topic-wise performance
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Compare your average, best and latest scores for each topic.
            </p>

            <div className="mt-7">
              <TopicBars entries={sorted} />
            </div>
          </section>

          {/* SESSION TYPES */}
          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-cyan-50 p-6">
              <p className="text-sm font-bold text-emerald-700">
                AI SESSIONS
              </p>
              <p className="mt-3 text-4xl font-black text-[#25345C]">
                {aiCount}
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Sessions evaluated using AI.
              </p>
            </div>

            <div className="rounded-3xl border border-amber-100 bg-gradient-to-br from-amber-50 to-yellow-50 p-6">
              <p className="text-sm font-bold text-amber-700">
                DEMO SESSIONS
              </p>
              <p className="mt-3 text-4xl font-black text-[#25345C]">
                {demoCount}
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Sessions evaluated using demo scoring.
              </p>
            </div>
          </section>

          {/* RECENT HISTORY */}
          <section className={panel}>
            <div>
              <p className="text-sm font-extrabold tracking-wider text-sky-600">
                YOUR ACTIVITY
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#25345C] sm:text-3xl">
                Recent sessions
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              {recent.map((entry, index) => (
                <article
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-gradient-to-r from-sky-50/80 to-violet-50/80 p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-xl shadow-sm">
                      📘
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-extrabold text-[#25345C]">
                        {entry.topic}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {new Date(entry.date).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      entry.source === 'demo'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {entry.source === 'demo' ? 'Demo' : 'AI'}
                    </span>

                    <span className={`text-xl font-black ${
                      entry.score >= 70
                        ? 'text-emerald-700'
                        : entry.score >= 50
                          ? 'text-amber-700'
                          : 'text-rose-600'
                    }`}>
                      {entry.score}/100
                    </span>
                  </div>
                </article>
              ))}
            </div>

            {history.length > 10 && (
              <p className="mt-4 text-center text-sm text-slate-500">
                Showing the 10 most recent sessions out of {history.length}.
              </p>
            )}
          </section>
        </>
      )}

      {/* FOOTER ACTIONS */}
      <footer className="flex flex-wrap justify-between gap-3 pb-8">
        <button
          onClick={onBack}
          className="min-h-12 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-500 px-7 font-bold text-white shadow-lg shadow-sky-200 transition hover:-translate-y-0.5"
        >
          ← Continue learning
        </button>

        <button
          disabled={total === 0}
          onClick={() => {
            if (window.confirm('Delete all saved sessions and progress from this browser?')) {
              onClear()
            }
          }}
          className="min-h-12 rounded-2xl border border-rose-200 bg-white px-6 font-bold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          🗑 Delete history
        </button>
      </footer>
    </section>
  )
}
