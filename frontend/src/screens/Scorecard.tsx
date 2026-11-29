import type { Lang, QA, Scorecard as SC } from '../types'
import { btnGhost, btnPrimary, card } from '../components/ui'
import { speech } from '../voice/SpeechOut'

interface Props {
  sc: SC; prevScore: number | null; sample: boolean; language: Lang
  explanation: string; qa: QA[]
  onAgain: () => void; onNew: () => void; onProgress: () => void
}

const ROWS = [
  ['correctness', 'Correctness', 40], ['completeness', 'Completeness', 30],
  ['reasoning', 'Reasoning', 20], ['application', 'Real-life application', 10],
] as const

export default function Scorecard({ sc, prevScore, sample, language, explanation, qa, onAgain, onNew, onProgress }: Props) {
  const spoken = `Your understanding score is ${sc.score} out of 100. ` +
    (sc.missing_concepts.length ? `Next, work on: ${sc.recommendations.join('. ')}` : 'Great work!')
  const diff = prevScore === null ? null : sc.score - prevScore

  return (
    <section className="space-y-6 pt-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-4xl">{sc.topic}</h1>
        <span className={`rounded-full px-3 py-1 text-sm border ${sc.source === 'demo' ? 'border-yellow text-yellow' : 'border-sky text-sky'}`}>
          {sample ? 'Pre-filled Demo session' : sc.source === 'demo' ? 'Demo scoring (keywords)' : 'Scored by AI'}
        </span>
      </div>

      <div className={`${card} flex flex-wrap items-end gap-x-8 gap-y-2`}>
        <p className="font-display text-7xl leading-none">{sc.score}<span className="text-2xl text-dust"> / 100</span></p>
        <div className="text-dust">
          <p>Reasoning: <strong className="text-chalk">{sc.reasoning_quality}</strong></p>
          {diff !== null && <p>Previous {prevScore} → latest {sc.score} <strong className={diff >= 0 ? 'text-leaf' : 'text-coral'}>({diff >= 0 ? '+' : ''}{diff})</strong></p>}
        </div>
      </div>

      <div className={`${card} space-y-3`}>
        <h2 className="text-2xl">Score breakdown</h2>
        {ROWS.map(([k, label, max]) => {
          const v = sc.category_scores[k]
          return (
            <div key={k}>
              <div className="flex justify-between text-sm"><span>{label}</span><span>{v} / {max}</span></div>
              <div className="h-2.5 rounded bg-chalk/10" role="img" aria-label={`${label}: ${v} out of ${max}`}>
                <div className="h-full rounded bg-yellow" style={{ width: `${(v / max) * 100}%` }} />
              </div>
            </div>
          )
        })}
        {sc.lost_points_reasons.length > 0 && (
          <div className="pt-2"><h3 className="text-lg">Why points were lost</h3>
            <ul className="list-disc pl-5 text-dust space-y-1">{sc.lost_points_reasons.map(r => <li key={r}>{r}</li>)}</ul></div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className={card}><h2 className="text-xl text-leaf">Understood</h2>
          <ul className="list-disc pl-5 mt-2 space-y-1">{sc.covered_concepts.length ? sc.covered_concepts.map(c => <li key={c}>{c}</li>) : <li className="text-dust list-none -ml-5">Nothing yet. That's okay, retry!</li>}</ul></div>
        <div className={card}><h2 className="text-xl text-coral">Still missing</h2>
          <ul className="list-disc pl-5 mt-2 space-y-1">{sc.missing_concepts.length ? sc.missing_concepts.map(c => <li key={c}>{c}</li>) : <li className="text-dust list-none -ml-5">Nothing missing. Nice!</li>}</ul></div>
      </div>

      {sc.misconceptions.length > 0 && (
        <div className={card}><h2 className="text-xl text-coral">Mix-ups to fix</h2>
          {sc.misconceptions.map(m => <p key={m.wrong} className="mt-2"><s className="text-dust">{m.wrong}</s><br />{m.correction}</p>)}</div>
      )}

      <div className={card}><h2 className="text-2xl">What to do next</h2>
        <ol className="list-decimal pl-5 mt-2 space-y-1">{sc.recommendations.map(r => <li key={r}>{r}</li>)}</ol></div>

      <details className={card}>
        <summary className="cursor-pointer text-lg">Your explanation and answers</summary>
        <p className="mt-3 whitespace-pre-wrap">{explanation}</p>
        {qa.map(a => <p key={a.question} className="mt-3"><span className="text-sky">{a.question}</span><br />{a.skipped ? <em className="text-dust">Skipped</em> : a.answer}</p>)}
      </details>

      <div className="flex flex-wrap gap-3">
        <button className={btnPrimary} onClick={onAgain}>Explain again</button>
        <button className={btnGhost} onClick={onNew}>New topic</button>
        <button className={btnGhost} onClick={() => speech.speak(spoken, language)}>Listen to summary</button>
        <button className={btnGhost} onClick={onProgress}>My progress</button>
      </div>
    </section>
  )
}
