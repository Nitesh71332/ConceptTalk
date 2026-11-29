import { useEffect, useState } from 'react'
import type { Lang, Question } from '../types'
import InputBox from '../components/InputBox'
import { AIBubble, btnGhost, Spinner } from '../components/ui'
import { bus } from '../voice/commandBus'
import { speech } from '../voice/SpeechOut'

interface Props {
  question: Question; answered: number; language: Lang; draft: string; busy: boolean
  onDraft: (v: string) => void; onAnswer: (text: string) => Promise<void>; onSkip: () => void
}

const FOCUS = { concept: 'Concept', reasoning: 'Reasoning', application: 'Real-life use', misconception: 'Common mix-up' } as const

export default function Questions({ question, answered, language, draft, busy, onDraft, onAnswer, onSkip }: Props) {
  const [hint, setHint] = useState(false)
  useEffect(() => setHint(false), [question.question])

  useEffect(() => bus.on(a => {
    if (a === 'SKIP') onSkip()
    if (a === 'REPEAT') speech.speak(question.question, language)
    if (a === 'HINT') setHint(true)
  }), [onSkip, question, language])

  return (
    <section className="space-y-6 pt-4">
      <p className="text-dust">Question {answered + 1} of 3 · {FOCUS[question.focus]}</p>
      <AIBubble>{question.question}</AIBubble>
      <div className="flex flex-wrap gap-3">
        <button className={btnGhost} onClick={() => speech.speak(question.question, language)}>Repeat</button>
        <button className={btnGhost} onClick={() => setHint(true)}>Give me a hint</button>
        <button className={btnGhost} onClick={onSkip} disabled={busy}>Skip</button>
      </div>
      {hint && <p role="status" className="text-sky">Hint: {question.hint}</p>}
      <InputBox
        value={draft} onChange={onDraft} onSubmit={onAnswer} language={language} disabled={busy}
        label="Your answer (up to 30 seconds by voice)" placeholder="Answer in your own words…" minWords={15} maxSeconds={30}
      />
      {busy && <Spinner label={answered >= 2 ? 'Building your scorecard…' : 'Thinking of my next question…'} />}
    </section>
  )
}
