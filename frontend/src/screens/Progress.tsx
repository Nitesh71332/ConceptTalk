import type { HistoryEntry } from '../types'
import { btnGhost, card } from '../components/ui'

export default function Progress({ history, onBack, onClear }: { history: HistoryEntry[]; onBack: () => void; onClear: () => void }) {
  const byTopic = history.reduce<Record<string, HistoryEntry[]>>((acc, h) => { (acc[h.topic] ||= []).push(h); return acc }, {})
  const topics = Object.entries(byTopic)

  return (
    <section className="space-y-6 pt-4">
      <h1 className="text-4xl">My progress</h1>
      <p className="text-dust">{history.length} session{history.length === 1 ? '' : 's'} · {topics.length} topic{topics.length === 1 ? '' : 's'}</p>

      {topics.length === 0 && <div className={card}>No sessions yet. Teach your first topic and your scores will show up here.</div>}

      {topics.map(([topic, list]) => {
        const recent = list.slice(-8)
        const first = list[0].score, last = list[list.length - 1].score
        return (
          <div key={topic} className={`${card} space-y-3`}>
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="text-2xl">{topic}</h2>
              {list.length > 1 && <span className={last >= first ? 'text-leaf' : 'text-coral'}>{first} → {last}</span>}
            </div>
            <div className="flex items-end gap-2 h-24" role="img" aria-label={`Scores over time: ${recent.map(r => r.score).join(', ')}`}>
              {recent.map(r => (
                <div key={r.id} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs">{r.score}</span>
                  <div className="w-full rounded-t bg-yellow" style={{ height: `${Math.max(4, r.score * 0.7)}px` }} />
                </div>
              ))}
            </div>
            <ul className="text-sm text-dust space-y-0.5">
              {list.slice().reverse().map(r => <li key={r.id}>{new Date(r.date).toLocaleString()} · {r.score}/100 · {r.source === 'demo' ? 'Demo scoring' : 'AI'}</li>)}
            </ul>
          </div>
        )
      })}

      <div className="flex flex-wrap gap-3">
        <button className={btnGhost} onClick={onBack}>Back</button>
        <button className={`${btnGhost} border-coral text-coral`} disabled={history.length === 0} onClick={() => { if (window.confirm('Delete all saved sessions and progress from this browser?')) onClear() }}>
          Delete history
        </button>
      </div>
    </section>
  )
}
