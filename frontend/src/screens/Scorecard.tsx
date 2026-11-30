
import type { Lang, QA, Scorecard as SC } from '../types'
import { speech } from '../voice/SpeechOut'

interface Props {
  sc: SC
  prevScore: number | null
  sample: boolean
  language: Lang
  explanation: string
  qa: QA[]
  onAgain: () => void
  onNew: () => void
  onProgress: () => void
}

const ROWS = [
  { key: 'correctness', label: 'Correctness', max: 40, icon: '🎯', color: '#38BDF8', bg: '#E0F2FE' },
  { key: 'completeness', label: 'Completeness', max: 30, icon: '📚', color: '#A78BFA', bg: '#F3E8FF' },
  { key: 'reasoning', label: 'Reasoning', max: 20, icon: '🧠', color: '#F59E0B', bg: '#FEF3C7' },
  { key: 'application', label: 'Real-life application', max: 10, icon: '🚀', color: '#10B981', bg: '#D1FAE5' },
] as const

const panel =
  'rounded-3xl border border-white/80 bg-white/85 p-6 shadow-[0_8px_30px_rgba(64,100,150,0.08)] sm:p-7'

export default function Scorecard({
  sc,
  prevScore,
  sample,
  language,
  explanation,
  qa,
  onAgain,
  onNew,
  onProgress,
}: Props) {
  const score = Math.max(0, Math.min(100, sc.score))
  const diff = prevScore === null ? null : sc.score - prevScore

  const spoken =
    `Your understanding score is ${sc.score} out of 100. ` +
    (sc.missing_concepts.length
      ? `Next, work on: ${sc.recommendations.join('. ')}`
      : 'Great work!')

  const scoreLabel =
    score >= 85 ? 'Excellent understanding!' :
    score >= 70 ? 'Good progress!' :
    score >= 50 ? 'You are getting there!' :
    'Every attempt makes you better!'

  return (
    <section className="min-h-screen w-full space-y-7 rounded-[30px] bg-gradient-to-br from-sky-50 via-violet-50 to-emerald-50 p-4 sm:p-7 lg:p-9">

      {/* HEADER */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-extrabold tracking-[0.18em] text-violet-600">
            YOUR LEARNING REPORT
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-[#25345C] sm:text-5xl">
            {sc.topic}
          </h1>
          <p className="mt-2 text-base text-slate-600 sm:text-lg">
            Here's what you understood and what you can improve.
          </p>
        </div>

        <span className={`rounded-full px-4 py-2 text-sm font-bold ${
          sc.source === 'demo'
            ? 'bg-amber-100 text-amber-800'
            : 'bg-emerald-100 text-emerald-800'
        }`}>
          {sample
            ? '✨ Sample demo'
            : sc.source === 'demo'
              ? 'Demo scoring'
              : 'AI evaluated'}
        </span>
      </header>

      {/* MAIN SCORE HERO */}
      <div className="relative grid overflow-hidden rounded-[30px] border border-white/80 bg-gradient-to-r from-[#DDF3FF] via-[#EEE7FF] to-[#DDFBF0] p-6 shadow-[0_15px_45px_rgba(90,110,180,0.12)] md:grid-cols-[auto_1fr] md:items-center md:gap-10 md:p-10">

        <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-violet-300/30 blur-3xl" />

        <div className="relative mx-auto grid size-52 place-items-center rounded-full sm:size-60"
          style={{
            background: `conic-gradient(#8B5CF6 ${score}%, #FFFFFF 0)`,
          }}
          role="img"
          aria-label={`Score: ${score} out of 100`}
        >
          <div className="grid size-[82%] place-items-center rounded-full border-4 border-white bg-gradient-to-br from-white to-sky-50 shadow-inner">
            <div className="text-center">
              <p className="text-6xl font-black tracking-tight text-[#25345C] sm:text-7xl">
                {score}
              </p>
              <p className="text-base font-bold text-slate-500">OUT OF 100</p>
            </div>
          </div>
        </div>

        <div className="relative mt-7 text-center md:mt-0 md:text-left">
          <p className="text-sm font-extrabold tracking-[0.2em] text-violet-600">
            YOUR UNDERSTANDING SCORE
          </p>

          <h2 className="mt-3 text-3xl font-black text-[#25345C] sm:text-4xl">
            {scoreLabel}
          </h2>

          <p className="mt-3 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
            Your score reflects your explanation and answers. Review the
            breakdown below to see where you did well and what to work on.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3 md:justify-start">
            <span className="rounded-2xl border border-white bg-white/80 px-4 py-3 text-base font-bold text-[#25345C]">
              🧠 Reasoning: {sc.reasoning_quality}
            </span>

            {diff !== null && (
              <span className={`rounded-2xl border border-white bg-white/80 px-4 py-3 text-base font-bold ${
                diff >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}>
                {diff >= 0 ? '↗' : '↘'} {diff > 0 ? '+' : ''}{diff} points
                compared with previous
              </span>
            )}
          </div>
        </div>
      </div>

      {/* SCORE BREAKDOWN */}
      <section className="space-y-4">
        <div>
          <p className="text-sm font-extrabold tracking-[0.18em] text-sky-600">
            PERFORMANCE
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#25345C] sm:text-3xl">
            Your score breakdown
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {ROWS.map(row => {
            const value = sc.category_scores[row.key]
            const percentage = Math.max(0, Math.min(100, (value / row.max) * 100))

            return (
              <article
                key={row.key}
                className="rounded-3xl border border-white bg-white/90 p-5 shadow-[0_8px_25px_rgba(64,100,150,0.07)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className="grid size-12 place-items-center rounded-2xl text-2xl"
                    style={{ backgroundColor: row.bg }}
                  >
                    {row.icon}
                  </span>
                  <span className="text-sm font-bold text-slate-500">
                    {value}/{row.max}
                  </span>
                </div>

                <h3 className="mt-5 text-lg font-extrabold text-[#25345C]">
                  {row.label}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {Math.round(percentage)}% achieved
                </p>

                <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* LOST POINTS */}
      {sc.lost_points_reasons.length > 0 && (
        <section className="rounded-3xl border border-amber-100 bg-gradient-to-r from-amber-50 to-orange-50 p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-2xl">
              💡
            </span>
            <div>
              <h2 className="text-xl font-extrabold text-[#25345C] sm:text-2xl">
                Where you lost points
              </h2>
              <p className="mt-1 text-base text-slate-600">
                These are the areas that need a little more attention.
              </p>
            </div>
          </div>

          <ul className="mt-5 space-y-3">
            {sc.lost_points_reasons.map((reason, index) => (
              <li key={`${reason}-${index}`} className="flex gap-3 text-base leading-7 text-slate-700">
                <span className="mt-1 text-amber-500">●</span>
                {reason}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* UNDERSTOOD AND MISSING */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">

        <article className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-cyan-50 p-6 shadow-sm sm:p-7">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-emerald-100 text-2xl">
              ✅
            </span>
            <div>
              <h2 className="text-xl font-extrabold text-emerald-800 sm:text-2xl">
                What you understood
              </h2>
              <p className="text-sm text-emerald-700">
                Concepts you explained successfully
              </p>
            </div>
          </div>

          <ul className="mt-6 space-y-3">
            {sc.covered_concepts.length ? (
              sc.covered_concepts.map((concept, index) => (
                <li key={concept} className="flex gap-3 text-base leading-7 text-slate-700">
                  <span className="font-bold text-emerald-600">{index + 1}.</span>
                  {concept}
                </li>
              ))
            ) : (
              <li className="text-base text-slate-600">
                Nothing recorded yet. Keep learning and try again!
              </li>
            )}
          </ul>
        </article>

        <article className="rounded-3xl border border-rose-100 bg-gradient-to-br from-rose-50 to-violet-50 p-6 shadow-sm sm:p-7">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-rose-100 text-2xl">
              🎯
            </span>
            <div>
              <h2 className="text-xl font-extrabold text-rose-800 sm:text-2xl">
                What needs improvement
              </h2>
              <p className="text-sm text-rose-700">
                Concepts to revise next
              </p>
            </div>
          </div>

          <ul className="mt-6 space-y-3">
            {sc.missing_concepts.length ? (
              sc.missing_concepts.map((concept, index) => (
                <li key={concept} className="flex gap-3 text-base leading-7 text-slate-700">
                  <span className="font-bold text-rose-500">{index + 1}.</span>
                  {concept}
                </li>
              ))
            ) : (
              <li className="text-base text-slate-600">
                Nothing missing. Excellent work!
              </li>
            )}
          </ul>
        </article>
      </section>

      {/* MISCONCEPTIONS */}
      {sc.misconceptions.length > 0 && (
        <section className={panel}>
          <div className="flex items-center gap-3">
            <span className="text-3xl">🔍</span>
            <div>
              <h2 className="text-xl font-extrabold text-[#25345C] sm:text-2xl">
                Let's correct these mix-ups
              </h2>
              <p className="text-base text-slate-500">
                Understand the correction before moving forward.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4">
            {sc.misconceptions.map((item, index) => (
              <div key={`${item.wrong}-${index}`} className="grid gap-3 rounded-2xl bg-violet-50 p-5 md:grid-cols-2">
                <div>
                  <p className="text-sm font-extrabold text-rose-600">
                    YOUR MIX-UP
                  </p>
                  <p className="mt-2 text-base leading-7 text-slate-700">
                    {item.wrong}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-extrabold text-emerald-700">
                    CORRECT UNDERSTANDING
                  </p>
                  <p className="mt-2 text-base leading-7 text-slate-700">
                    {item.correction}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* NEXT STEPS */}
      <section className="rounded-3xl border border-violet-100 bg-gradient-to-r from-violet-100 via-sky-50 to-cyan-100 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🚀</span>
          <div>
            <h2 className="text-2xl font-extrabold text-[#25345C] sm:text-3xl">
              Your next learning steps
            </h2>
            <p className="mt-1 text-base text-slate-600">
              A small plan to strengthen your understanding.
            </p>
          </div>
        </div>

        <ol className="mt-6 space-y-4">
          {sc.recommendations.map((recommendation, index) => (
            <li key={recommendation} className="flex items-start gap-4 rounded-2xl border border-white bg-white/75 p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-100 font-extrabold text-violet-700">
                {index + 1}
              </span>
              <p className="text-base leading-7 text-slate-700">
                {recommendation}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* ORIGINAL ANSWERS */}
      <details className={`${panel} group`}>
        <summary className="cursor-pointer list-none text-lg font-extrabold text-[#25345C] sm:text-xl">
          <span className="mr-3 inline-block transition-transform group-open:rotate-90">›</span>
          Review your original explanation and answers
          <span className="ml-2 text-sm font-medium text-slate-400">
            ({qa.length} questions)
          </span>
        </summary>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="text-base font-extrabold text-violet-700">
            YOUR EXPLANATION
          </h3>
          <p className="mt-3 whitespace-pre-wrap text-base leading-8 text-slate-700">
            {explanation || 'No explanation recorded.'}
          </p>

          <div className="mt-6 space-y-5">
            {qa.map((answer, index) => (
              <div key={`${answer.question}-${index}`} className="rounded-2xl bg-sky-50 p-5">
                <p className="text-sm font-extrabold text-sky-700">
                  QUESTION {index + 1}
                </p>
                <p className="mt-2 text-base font-bold text-[#25345C]">
                  {answer.question}
                </p>
                <p className="mt-3 text-base leading-7 text-slate-600">
                  {answer.skipped ? 'You skipped this question.' : answer.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </details>

      {/* ACTIONS */}
      <section className="flex flex-wrap gap-3 pb-8">
        <button
          onClick={onAgain}
          className="min-h-14 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-500 px-7 text-base font-extrabold text-white shadow-lg shadow-sky-200 transition hover:-translate-y-0.5 hover:shadow-xl"
        >
          ↻ Explain again
        </button>

        <button
          onClick={onNew}
          className="min-h-14 rounded-2xl border border-violet-200 bg-white px-7 text-base font-bold text-violet-700 shadow-sm transition hover:bg-violet-50"
        >
          + New topic
        </button>

        <button
          onClick={() => speech.speak(spoken, language)}
          className="min-h-14 rounded-2xl border border-sky-200 bg-white px-7 text-base font-bold text-sky-700 shadow-sm transition hover:bg-sky-50"
        >
          🔊 Listen to summary
        </button>

        <button
          onClick={onProgress}
          className="min-h-14 rounded-2xl border border-emerald-200 bg-white px-7 text-base font-bold text-emerald-700 shadow-sm transition hover:bg-emerald-50"
        >
          📈 My progress
        </button>
      </section>
    </section>
  )
}
