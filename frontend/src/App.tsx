import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError } from './api'
import VoiceDock from './components/VoiceDock'
import { SAMPLE_EXPLANATION, SAMPLE_QA, SAMPLE_SCORECARD } from './sample'
import Progress from './screens/Progress'
import Questions from './screens/Questions'
import Refresher from './screens/Refresher'
import ScorecardScreen from './screens/Scorecard'
import Teach from './screens/Teach'
import Topic from './screens/Topic'
import Welcome from './screens/Welcome'
import { clearAll, initialSession, loadHistory, loadSession, saveHistory, saveSession } from './session'
import type { Health, HistoryEntry, QA, Scorecard, Session } from './types'
import { bus } from './voice/commandBus'
import { speech } from './voice/SpeechOut'
import { vsm } from './voice/VoiceStateMachine'

export default function App() {
  const [s, setS] = useState<Session>(() => loadSession())
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [muted, setMuted] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const sRef = useRef(s); sRef.current = s
  const histRef = useRef(history); histRef.current = history
  const busyRef = useRef(false)

  const patch = useCallback((p: Partial<Session>) => setS(prev => ({ ...prev, ...p })), [])
  /** Leaving a working screen for Home/Progress remembers it so Resume can return. */
  const go = useCallback((screen: Session['screen']) => setS(prev => ({
    ...prev, screen,
    resume: prev.screen !== 'welcome' && prev.screen !== 'progress' ? prev.screen : prev.resume,
  })), [])

  // Every change is saved, so a reload or lost connection never loses the session.
  useEffect(() => saveSession(s), [s])
  useEffect(() => {
    api.health().then(setHealth).catch(() => setError('Cannot reach the ConceptTalk backend. Is it running?'))
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  /** One lock for all API work: no duplicate submissions, clear loading + error states. */
  const run = useCallback(async (fn: () => Promise<void>) => {
    if (busyRef.current) return
    busyRef.current = true; setBusy(true); setError('')
    vsm.send('RESET'); vsm.send('PROCESS')
    try { await fn(); if (vsm.state === 'processing') vsm.send('DONE') }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'); vsm.send('FAIL') }
    finally { busyRef.current = false; setBusy(false) }
  }, [])

  const say = (text: string) => speech.speak(text, sRef.current.language)

  const pickTopic = (topic: string) => run(async () => {
    const cur = sRef.current
    const lesson = await api.teach({ topic, level: cur.level, language: cur.language })
    patch({ topic: lesson.topic, lesson, screen: 'refresher', draft: '', explanation: '', qa: [], question: null, scorecard: null, isSample: false })
  })

  const beginTeach = () => {
    patch({ screen: 'teach', draft: '' })
    say('Imagine I am your student. Explain this topic as if you are teaching me.')
  }

  const submitExplanation = (text: string) => run(async () => {
    const cur = sRef.current
    const q = await api.question({ topic: cur.topic, level: cur.level, language: cur.language, explanation: text, history: [], index: 0 })
    patch({ explanation: text, draft: '', qa: [], question: q, screen: 'questions' })
    say(q.question)
  })

  const finish = (sc: Scorecard, qa: QA[]) => {
    const prior = histRef.current.filter(h => h.topic === sc.topic)
    const entry: HistoryEntry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), topic: sc.topic, score: sc.score, date: new Date().toISOString(), source: sc.source }
    const next = [...histRef.current, entry]
    setHistory(next); saveHistory(next)
    patch({ qa, scorecard: sc, prevScore: prior.length ? prior[prior.length - 1].score : null, screen: 'scorecard', draft: '', question: null })
    say(`Your understanding score is ${sc.score} out of 100.`)
  }

  const answer = (text: string, skipped: boolean) => run(async () => {
    const cur = sRef.current
    if (!cur.question) return
    const qa: QA[] = [...cur.qa, { question: cur.question.question, answer: skipped ? '' : text, skipped }]
    if (qa.length >= 3) {
      finish(await api.score({ topic: cur.topic, language: cur.language, explanation: cur.explanation, qa }), qa)
    } else {
      const q = await api.question({ topic: cur.topic, level: cur.level, language: cur.language, explanation: cur.explanation, history: qa, index: qa.length })
      patch({ qa, question: q, draft: '' })
      say(q.question)
    }
  })

  const explainAgain = () => patch({ screen: 'teach', draft: '', explanation: '', qa: [], question: null, isSample: false, scorecard: sRef.current.scorecard })
  const newTopic = () => patch({ ...initialSession, screen: 'topic', language: sRef.current.language, level: sRef.current.level })
  const openSample = () => patch({
    screen: 'scorecard', topic: SAMPLE_SCORECARD.topic, scorecard: SAMPLE_SCORECARD, explanation: SAMPLE_EXPLANATION,
    qa: SAMPLE_QA, prevScore: null, isSample: true, question: null,
  })
  const clearHistory = () => { clearAll(); setHistory([]); setS(initialSession); setError('') }

  // Voice commands: the same allow-listed actions as the buttons.
  useEffect(() => bus.on(a => {
    const cur = sRef.current
    if (a === 'MUTE') setMuted(m => { speech.setMuted(!m); return !m })
    if (a === 'SHOW_PROGRESS') go('progress')
    if (a === 'NEW_TOPIC') newTopic()
    if (a === 'START' && cur.screen === 'welcome') patch({ screen: 'topic' })
    if (a === 'RETRY' && cur.screen === 'scorecard') explainAgain()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [])

  const toggleMute = () => setMuted(m => { speech.setMuted(!m); return !m })
  const hasSession = !!s.resume

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="mx-auto w-full max-w-2xl px-4 pt-4 flex items-center gap-3">
        <button onClick={() => go('welcome')} className="font-display text-2xl focus-visible:outline-2 focus-visible:outline-yellow">ConceptTalk</button>
        {health && (
          <span className={`rounded-full border px-3 py-0.5 text-sm ${health.mode === 'demo' ? 'border-yellow text-yellow' : 'border-sky text-sky'}`}>
            {health.mode === 'demo' ? 'Demo mode' : 'AI mode'}
          </span>
        )}
        <button className="ml-auto text-sm underline text-dust" onClick={() => go('progress')}>Progress</button>
      </header>

      {!online && <p role="alert" className="mx-auto w-full max-w-2xl px-4 mt-3 text-coral">Connection lost. Your session is saved. You can carry on when you're back online.</p>}
      {error && (
        <div role="alert" className="mx-auto w-full max-w-2xl px-4 mt-3 flex flex-wrap items-center gap-3 text-coral">
          <span>{error}</span><button className="underline" onClick={() => setError('')}>Dismiss</button>
        </div>
      )}

      <main className="flex-1 mx-auto w-full max-w-2xl px-4 pb-36">
        {s.screen === 'welcome' && <Welcome health={health} hasSession={hasSession} onStart={() => patch({ screen: 'topic', resume: null })}
          onResume={() => patch({ screen: s.resume ?? 'topic', resume: null })} onSample={openSample} onProgress={() => go('progress')} />}
        {s.screen === 'topic' && <Topic health={health} language={s.language} level={s.level} busy={busy}
          onLang={language => patch({ language })} onLevel={level => patch({ level })} onPick={pickTopic} />}
        {s.screen === 'refresher' && s.lesson && <Refresher lesson={s.lesson} language={s.language} onReady={beginTeach} />}
        {s.screen === 'teach' && <Teach topic={s.topic} language={s.language} draft={s.draft} busy={busy}
          onDraft={draft => patch({ draft })} onSubmit={submitExplanation} />}
        {s.screen === 'questions' && s.question && <Questions question={s.question} answered={s.qa.length} language={s.language}
          draft={s.draft} busy={busy} onDraft={draft => patch({ draft })} onAnswer={t => answer(t, false)} onSkip={() => answer('', true)} />}
        {s.screen === 'scorecard' && s.scorecard && <ScorecardScreen sc={s.scorecard} prevScore={s.prevScore} sample={s.isSample}
          language={s.language} explanation={s.explanation} qa={s.qa} onAgain={explainAgain} onNew={newTopic} onProgress={() => go('progress')} />}
        {s.screen === 'progress' && <Progress history={history} onBack={() => patch({ screen: s.resume ?? 'welcome', resume: null })} onClear={clearHistory} />}
      </main>

      <VoiceDock muted={muted} onToggleMute={toggleMute} />
    </div>
  )
}
