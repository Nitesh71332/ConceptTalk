import type { Lang } from '../types'
import InputBox from '../components/InputBox'
import { AIBubble, Spinner } from '../components/ui'

interface Props {
  topic: string; language: Lang; draft: string; busy: boolean
  onDraft: (v: string) => void; onSubmit: (text: string) => Promise<void>
}

export default function Teach({ topic, language, draft, busy, onDraft, onSubmit }: Props) {
  return (
    <section className="space-y-6 pt-4">
      <h1 className="text-4xl">Teach me: {topic}</h1>
      <AIBubble>Imagine I am your student. Explain this topic as if you are teaching me.</AIBubble>
      <InputBox
        value={draft} onChange={onDraft} onSubmit={onSubmit} language={language} disabled={busy}
        label="Your explanation (speak or type, edit anything the mic got wrong)"
        placeholder="Binary search works by repeatedly dividing a sorted array in half…"
        minWords={15} silenceHint
      />
      <p className="text-sm text-dust">Say “I’m done” or “submit” when you finish, or tap Send. Pausing to think never sends anything.</p>
      {busy && <Spinner label="Listening carefully to your explanation…" />}
    </section>
  )
}
