import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError } from './api'
import VoiceDock from './components/VoiceDock'
import { SAMPLE_EXPLANATION, SAMPLE_QA, SAMPLE_SCORECARD } from './sample'
import Progress from './screens/Progress'
import Refresher from './screens/Refresher'
import ScorecardScreen from './screens/Scorecard'
import Teach from './screens/Teach'
import Topic from './screens/Topic'
import Welcome from './screens/Welcome'
import {
  clearAll,
  initialSession,
  loadHistory,
  loadSession,
  saveHistory,
  saveSession,
} from './session'
import type {
  ConversationMessage,
  ConversationResponse,
  Health,
  HistoryEntry,
  QA,
  Screen,
  Session,
} from './types'
import {
  MAX_ANSWER_CHARS,
  MAX_EXPLANATION_CHARS,
  SKIPPED_MARKER,
} from './conversation'
import { bus } from './voice/commandBus'
import { speech } from './voice/SpeechOut'
import { vsm } from './voice/VoiceStateMachine'

function BrandLogo() {
  return (
    <svg
      viewBox="0 0 100 100"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M20 13H80C86 13 90 17 90 23V51C90 57 86 61 80 61H56L43 73V61H20C14 61 10 57 10 51V23C10 17 14 13 20 13Z"
        fill="white"
      />
      <circle cx="35" cy="37" r="4" fill="#38BDF8" />
      <circle cx="50" cy="37" r="4" fill="#38BDF8" />
      <circle cx="65" cy="37" r="4" fill="#38BDF8" />
      <path
        d="M12 66C26 61 39 64 50 73C61 64 74 61 88 66V86C74 81 62 83 50 92C38 83 26 81 12 86V66Z"
        fill="white"
        stroke="#25345C"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M50 73V91M20 71C30 69 39 72 44 77M80 71C70 69 61 72 56 77"
        stroke="#38BDF8"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function App() {
  const [s, setS] = useState<Session>(() => loadSession())
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [muted, setMuted] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)

  const sRef = useRef(s)
  sRef.current = s

  const historyRef = useRef(history)
  historyRef.current = history

  const busyRef = useRef(false)

  const patch = useCallback((value: Partial<Session>) => {
    setS(previous => ({ ...previous, ...value }))
  }, [])

  const go = useCallback((screen: Screen) => {
    setS(previous => ({
      ...previous,
      screen,
      resume:
        previous.screen !== 'welcome' &&
        previous.screen !== 'progress'
          ? previous.resume ?? previous.screen
          : previous.resume,
    }))
  }, [])

  useEffect(() => {
    saveSession(s)
  }, [s])

  useEffect(() => {
    api.health()
      .then(setHealth)
      .catch(() => {
        setError('Cannot reach the ConceptTalk backend. Is it running?')
      })

    const on = () => setOnline(true)
    const off = () => setOnline(false)

    window.addEventListener('online', on)
    window.addEventListener('offline', off)

    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  const run = useCallback(async (fn: () => Promise<void>) => {
    if (busyRef.current) return

    busyRef.current = true
    setBusy(true)
    setError('')

    vsm.send('RESET')
    vsm.send('PROCESS')

    try {
      await fn()
      if (vsm.state === 'processing') vsm.send('DONE')
    } catch (exception) {
      setError(
        exception instanceof ApiError
          ? exception.message
          : exception instanceof Error
            ? exception.message
            : 'Something went wrong. Please try again.',
      )
      vsm.send('FAIL')
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }, [])

  const say = useCallback((text: string) => {
    speech.speak(text, sRef.current.language)
  }, [])

  const pickTopic = (topic: string) => run(async () => {
    const current = sRef.current

    const lesson = await api.teach({
      topic,
      level: current.level,
      language: current.language,
    })

    patch({
      topic: lesson.topic,
      lesson,
      screen: 'refresher',
      resume: null,
      draft: '',
      explanation: '',
      qa: [],
      question: null,
      scorecard: null,
      conversation: [],
      conversationTurn: 0,
      conversationFinished: false,
      conversationStage: 'explanation',
      explanationAttempt: 1,
      previousFeedback: [],
      focusConcepts: [],
      learningObservations: [],
      conceptsToExplore: [],
      coveredConcepts: [],
      questionNumber: 0,
      currentHint: '',
      confidence: null,
      isSample: false,
    })
  })

  const beginTeach = () => {
    patch({
      screen: 'teach',
      resume: null,
      draft: '',
      conversation: [],
      conversationTurn: 0,
      conversationFinished: false,
      conversationStage: 'explanation',
      explanationAttempt: 1,
      previousFeedback: [],
      questionNumber: 0,
      currentHint: '',
    })

    say(
      'Imagine I am your student. Explain this topic as if you are teaching me.',
    )
  }

  const finishSession = (
    response: ConversationResponse,
    current: Session,
  ) => {
    if (!response.scorecard) {
      throw new Error('The final scorecard was not returned by the server.')
    }

    const scorecard = response.scorecard
    const previous = historyRef.current.filter(
      item => item.topic.toLowerCase() === scorecard.topic.toLowerCase(),
    )

    const entry: HistoryEntry = {
      id:
        Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8),
      topic: scorecard.topic,
      score: scorecard.score,
      date: new Date().toISOString(),
      source: scorecard.source,
      confidence: current.confidence,
    }

    const nextHistory = [...historyRef.current, entry]
    setHistory(nextHistory)
    saveHistory(nextHistory)

    const split: QA[] = []
    const messages = current.conversation

    // Questions start after the final explanation (skip retry feedback).
    let start = messages.map(m => m.content).lastIndexOf(current.explanation)
    if (start < 0) start = 0

    for (let index = start + 1; index < messages.length; index++) {
      if (messages[index].role !== 'tutor') continue

      const answerMessage = messages[index + 1]
      const answerText =
        answerMessage?.role === 'student'
          ? answerMessage.content
          : ''

      split.push({
        question: messages[index].content,
        answer: answerText === SKIPPED_MARKER ? '' : answerText,
        skipped: answerText === SKIPPED_MARKER,
      })
    }

    patch({
      scorecard,
      qa: split,
      prevScore: previous.length
        ? previous[previous.length - 1].score
        : null,
      screen: 'scorecard',
      resume: null,
      conversationFinished: true,
      conversationStage: 'assessment',
      draft: '',
      question: null,
    })

    say(`Your understanding score is ${scorecard.score} out of 100.`)
  }

  const submitTurn = (
    rawText: string,
    options?: { skip?: boolean },
  ) => run(async () => {
    const current = sRef.current
    const isExplanation =
      current.conversationStage === 'explanation'

    const message = options?.skip
      ? SKIPPED_MARKER
      : rawText.trim()

    if (!message) return

    const maxLength = isExplanation
      ? MAX_EXPLANATION_CHARS
      : MAX_ANSWER_CHARS

    if (message.length > maxLength) {
      throw new Error(
        `Please keep your response under ${maxLength.toLocaleString()} characters.`,
      )
    }

    const historyMessages: ConversationMessage[] = current.conversation

    const request = {
      topic: current.topic,
      level: current.level,
      language: current.language,
      stage: current.conversationStage,
      explanation_attempt: current.explanationAttempt,
      previous_feedback: current.previousFeedback,
      explanation: current.explanation,
      focus_concepts: current.focusConcepts,
      history: historyMessages,
      message,
      is_final: false,
    } as const

    const response = await api.conversation(request)

    // Keep the whole chat visible (retries included).
    const updatedConversation: ConversationMessage[] = [
      ...current.conversation,
      { role: 'student', content: message },
      { role: 'tutor', content: response.reply },
    ]

    const nextExplanation =
      isExplanation ? message : current.explanation

    const nextStage =
      response.stage === 'explanation'
        ? 'explanation'
        : 'assessment'

    const nextFeedback =
      response.evaluation
        ? [
            ...current.previousFeedback,
            response.evaluation.feedback,
          ].slice(-2)
        : current.previousFeedback

    patch({
      conversation: updatedConversation.slice(-40),
      conversationTurn: response.turn_count,
      conversationStage: nextStage,
      explanation: nextExplanation,
      draft: '',
      explanationAttempt: response.explanation_attempt,
      previousFeedback: nextFeedback,
      learningObservations: response.learning_observations,
      conceptsToExplore: response.concepts_to_explore,
      coveredConcepts: response.covered_concepts,
      questionNumber: response.question_number,
      currentHint: response.hint,
      conversationFinished: response.done,
    })

    if (response.done) {
      finishSession(response, {
        ...current,
        conversation: updatedConversation,
        explanation: nextExplanation,
      })
      return
    }

    say(response.reply)
  })

  // "Finish session": ask the server for the scorecard with what was answered.
  const finishEarly = () => run(async () => {
    const current = sRef.current

    if (current.scorecard && current.conversationFinished) {
      patch({ screen: 'scorecard' })
      return
    }

    const studentTurns = current.conversation.filter(m => m.role === 'student')
    if (!studentTurns.length) {
      throw new Error('Explain the topic first, then you can finish.')
    }

    const lastIsTutor =
      current.conversation[current.conversation.length - 1]?.role === 'tutor'

    const response = await api.conversation({
      topic: current.topic,
      level: current.level,
      language: current.language,
      stage: current.conversationStage === 'explanation' ? 'explanation' : 'assessment',
      explanation_attempt: current.explanationAttempt,
      previous_feedback: current.previousFeedback,
      explanation: current.explanation || studentTurns[studentTurns.length - 1].content,
      focus_concepts: current.focusConcepts,
      history: current.conversation,
      message:
        current.conversationStage === 'explanation'
          ? current.explanation || studentTurns[studentTurns.length - 1].content
          : lastIsTutor ? SKIPPED_MARKER : '',
      is_final: true,
    })

    if (!response.done || !response.scorecard) {
      throw new Error('Could not create the scorecard yet. Please answer one question first.')
    }

    finishSession(response, current)
  })

  const skipQuestion = () => {
    if (sRef.current.conversationStage !== 'assessment') return
    submitTurn('', { skip: true })
  }

  const explainAgain = () => {
    patch({
      screen: 'teach',
      resume: null,
      draft: '',
      explanation: '',
      qa: [],
      question: null,
      conversation: [],
      conversationTurn: 0,
      conversationFinished: false,
      conversationStage: 'explanation',
      explanationAttempt: 1,
      previousFeedback: [],
      questionNumber: 0,
      currentHint: '',
      isSample: false,
    })
  }

  const newTopic = () => {
    patch({
      ...initialSession,
      screen: 'topic',
      language: sRef.current.language,
      level: sRef.current.level,
    })
  }

  const openSample = () => {
    patch({
      screen: 'scorecard',
      topic: SAMPLE_SCORECARD.topic,
      scorecard: SAMPLE_SCORECARD,
      explanation: SAMPLE_EXPLANATION,
      qa: SAMPLE_QA,
      prevScore: null,
      isSample: true,
      question: null,
      conversation: [],
      conversationFinished: true,
    })
  }

  const clearHistory = () => {
    clearAll()
    setHistory([])
    setS(initialSession)
    setError('')
  }

  useEffect(() => bus.on(action => {
    const current = sRef.current

    if (action === 'MUTE') {
      setMuted(previous => {
        speech.setMuted(!previous)
        return !previous
      })
    }

    if (action === 'SHOW_PROGRESS') go('progress')
    if (action === 'NEW_TOPIC') newTopic()

    if (action === 'START' && current.screen === 'welcome') {
      patch({ screen: 'topic' })
    }

    if (action === 'RETRY' && current.screen === 'scorecard') {
      explainAgain()
    }

    if (action === 'HINT' && current.screen === 'teach') {
      const hint = sRef.current.currentHint
      if (hint) say(hint)
    }

    if (action === 'SKIP' && current.screen === 'teach') {
      skipQuestion()
    }
  }), [go, patch, say])

  const toggleMute = () => {
    setMuted(previous => {
      speech.setMuted(!previous)
      return !previous
    })
  }

  const hasSession =
    !!s.resume ||
    (s.screen !== 'welcome' && s.screen !== 'progress' && !!s.topic)

  const onHome = () => {
    patch({ screen: 'welcome', resume: s.screen === 'welcome' ? s.resume : s.screen })
  }

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#F7FAFF] text-[#25345C]">

      {/* One shared, full-width navigation for every screen */}
      <header className="sticky top-0 z-50 w-full border-b border-sky-100 bg-white/95 shadow-[0_3px_18px_rgba(37,52,92,0.05)] backdrop-blur-xl">
        <div className="flex min-h-[76px] w-full items-center justify-between gap-4 px-4 sm:px-7 lg:px-10">

          <button
            type="button"
            onClick={onHome}
            aria-label="ConceptTalk home"
            className="flex shrink-0 items-center gap-3 rounded-xl text-left"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 p-1.5 shadow-md shadow-sky-200">
              <BrandLogo />
            </span>

            <span className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-[#25345C] sm:text-2xl">
                ConceptTalk
              </span>
              <span className="mt-0.5 text-[9px] font-extrabold tracking-[0.22em] text-sky-700 sm:text-[10px]">
                LEARN BY TEACHING
              </span>
            </span>
          </button>

          <nav
            aria-label="Main navigation"
            className="flex items-center gap-1 sm:gap-3"
          >
            <button
              type="button"
              onClick={onHome}
              aria-current={s.screen === 'welcome' ? 'page' : undefined}
              className={`rounded-xl px-3 py-2.5 text-sm font-bold transition sm:px-5 ${
                s.screen === 'welcome'
                  ? 'bg-sky-50 text-sky-700'
                  : 'text-slate-500 hover:bg-sky-50 hover:text-sky-700'
              }`}
            >
              Home
            </button>

            <button
              type="button"
              onClick={() => go('progress')}
              aria-current={s.screen === 'progress' ? 'page' : undefined}
              className={`rounded-xl px-3 py-2.5 text-sm font-bold transition sm:px-5 ${
                s.screen === 'progress'
                  ? 'bg-sky-50 text-sky-700'
                  : 'text-slate-500 hover:bg-sky-50 hover:text-sky-700'
              }`}
            >
              <span className="hidden sm:inline">My </span>Progress
            </button>
          </nav>

          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold ${
                health?.mode === 'demo'
                  ? 'border-sky-100 bg-sky-50 text-sky-700'
                  : health?.mode === 'ai'
                    ? 'border-emerald-100 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  health?.mode === 'demo'
                    ? 'bg-sky-500'
                    : health?.mode === 'ai'
                      ? 'bg-emerald-500'
                      : 'bg-slate-400'
                }`}
              />
              {health?.mode === 'demo'
                ? 'Demo mode'
                : health?.mode === 'ai'
                  ? 'AI mode'
                  : 'Connecting'}
            </span>
          </div>
        </div>
      </header>

      {!online && (
        <p role="alert" className="w-full bg-rose-50 px-5 py-2 text-sm text-rose-600">
          Connection lost. Your session is saved. You can continue when you are back online.
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="flex w-full flex-wrap items-center gap-3 bg-rose-50 px-5 py-2 text-sm text-rose-600"
        >
          <span>{error}</span>
          <button
            type="button"
            className="font-bold underline"
            onClick={() => setError('')}
          >
            Dismiss
          </button>
        </div>
      )}

      <main className="w-full flex-1 p-0 pb-28">
        {s.screen === 'welcome' && (
          <Welcome
            health={health}
            hasSession={hasSession}
            onStart={() => patch({ screen: 'topic', resume: null })}
            onResume={() => patch({
              screen: s.resume ?? 'topic',
              resume: null,
            })}
            onSample={openSample}
            onProgress={() => go('progress')}
          />
        )}

        {s.screen === 'topic' && (
          <Topic
            health={health}
            language={s.language}
            level={s.level}
            busy={busy}
            onLang={language => patch({ language })}
            onLevel={level => patch({ level })}
            onPick={pickTopic}
          />
        )}

        {s.screen === 'refresher' && s.lesson && (
          <Refresher
            lesson={s.lesson}
            language={s.language}
            onReady={beginTeach}
          />
        )}

        {s.screen === 'teach' && (
          <Teach
            topic={s.topic}
            language={s.language}
            draft={s.draft}
            busy={busy}
            conversation={s.conversation}
            turnCount={s.conversationTurn}
            conversationFinished={s.conversationFinished}
            learningObservations={s.learningObservations}
            conceptsToExplore={s.conceptsToExplore}
            source={health?.mode === 'ai' ? 'ai' : 'demo'}
            onDraft={(value: string) => patch({ draft: value })}
            onSend={(text: string) => submitTurn(text)}
            onFinish={finishEarly}
            onNewTopic={newTopic}
            onProgress={() => go('progress')}
          />
        )}

        {s.screen === 'scorecard' && s.scorecard && (
          <ScorecardScreen
            sc={s.scorecard}
            prevScore={s.prevScore}
            sample={s.isSample}
            language={s.language}
            explanation={s.explanation}
            qa={s.qa}
            onAgain={explainAgain}
            onNew={newTopic}
            onProgress={() => go('progress')}
          />
        )}

        {s.screen === 'progress' && (
          <Progress
            history={history}
            onBack={() => patch({
              screen: s.resume ?? 'welcome',
              resume: null,
            })}
            onClear={clearHistory}
          />
        )}
      </main>

      <VoiceDock muted={muted} onToggleMute={toggleMute} />
    </div>
  )
}