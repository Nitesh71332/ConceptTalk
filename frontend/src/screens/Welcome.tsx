import type { Health } from '../types'
import { AIBubble, btnGhost, btnPrimary } from '../components/ui'

interface Props {
  health: Health | null; hasSession: boolean
  onStart: () => void; onResume: () => void; onSample: () => void; onProgress: () => void
}

export default function Welcome({ health, hasSession, onStart, onResume, onSample, onProgress }: Props) {
  return (
    <section className="space-y-8 pt-6">
      <div className="space-y-3">
        <h1 className="text-5xl sm:text-6xl leading-[1.05]">Teach it out loud.<br />Find out what you really know.</h1>
        <p className="text-dust max-w-prose">You explain a topic to an AI classmate, it asks questions, and you get a scorecard of what you understood and what to revise. Speak in English, Hindi, Telugu or a mix.</p>
      </div>
      <AIBubble>Welcome to ConceptTalk! Choose a topic and teach it to me in your own words. Let's discover how well you understand it.</AIBubble>
      <div className="flex flex-wrap gap-3">
        <button className={btnPrimary} onClick={onStart}>Start learning</button>
        {hasSession && <button className={btnGhost} onClick={onResume}>Resume my session</button>}
        <button className={btnGhost} onClick={onSample}>See a Demo session</button>
        <button className={btnGhost} onClick={onProgress}>My progress</button>
      </div>
      {health && <p className="text-sm text-dust">{health.message}</p>}
    </section>
  )
}
