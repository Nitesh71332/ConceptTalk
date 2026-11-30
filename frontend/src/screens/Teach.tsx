
import { useEffect, useRef, useState } from 'react'
import InputBox from '../components/InputBox'
import { useVoiceState } from '../voice/VoiceStateMachine'
import type { ConversationMessage, Lang, Source } from '../types'


interface Props {
  topic: string
  language: Lang
  draft: string
  busy: boolean
  conversation: ConversationMessage[]
  turnCount: number
  conversationFinished: boolean
  learningObservations: string[]
  conceptsToExplore: string[]
  source: Source
  onDraft: (value: string) => void
  onSend: (text: string) => Promise<void>
  onFinish: () => void
  onNewTopic: () => void
  onProgress: () => void
}


const BAR_COUNT = 35

export default function Teach({
  topic,
  language,
  draft,
  busy,
  conversation,
  turnCount,
  conversationFinished,
  learningObservations,
  conceptsToExplore,
  source,
  onDraft,
  onSend,
  onFinish,
  onNewTopic,
  onProgress,
}: Props) {
  const voiceState = useVoiceState()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [showInsights, setShowInsights] = useState(false)

  const listening = voiceState === 'listening'
  const speaking = voiceState === 'speaking'
  const processing = busy || voiceState === 'processing'

  const studentMessages = conversation.filter(
    message => message.role === 'student'
  ).length

  const tutorMessages = conversation.filter(
    message => message.role === 'tutor'
  ).length

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    })
  }, [conversation, busy])

  const status = listening
    ? 'Listening to you'
    : speaking
      ? 'AI is speaking'
      : processing
        ? 'Thinking'
        : conversationFinished
          ? 'Session completed'
          : 'Ready to learn'

  const statusColor = listening
    ? 'bg-rose-400'
    : speaking
      ? 'bg-violet-400'
      : processing
        ? 'bg-amber-400'
        : 'bg-emerald-400'

  const stageTitle = listening
    ? "I'm listening to you"
    : speaking
      ? 'Your AI tutor is speaking'
      : processing
        ? 'Thinking about your explanation'
        : conversationFinished
          ? 'Wonderful learning session!'
          : "Let's learn together"

  const stageDescription = listening
    ? 'Speak naturally. Your explanation matters.'
    : speaking
      ? 'Listen to your AI classmate.'
      : processing
        ? 'Your tutor is preparing a response.'
        : 'Explain your ideas and discover what you know.'

  return (
    <section className="relative isolate mx-auto w-full max-w-[1600px] overflow-hidden rounded-[28px] bg-gradient-to-br from-violet-100 via-sky-50 to-emerald-50 p-3 sm:p-5 lg:p-6">

      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-24 -top-24 -z-10 size-80 rounded-full bg-violet-300/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 -z-10 size-80 rounded-full bg-cyan-300/30 blur-3xl" />

      {/* THREE COLUMN LAYOUT */}
      <div className="grid min-h-[760px] grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)_minmax(320px,1.1fr)] xl:grid-cols-[245px_minmax(320px,0.95fr)_minmax(380px,1.1fr)]">

        {/* ===================================
            LEFT: WORKSPACE SIDEBAR
        ==================================== */}
        <aside className="flex flex-col rounded-[24px] border border-white/80 bg-white/75 p-4 shadow-sm backdrop-blur-xl sm:p-5">

          {/* Branding */}
          <div className="flex items-center gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 via-sky-500 to-cyan-400 text-2xl text-white shadow-md">
              ✳
            </div>

            <div>
              <h2 className="font-extrabold tracking-tight text-[#25345C]">
                ConceptTalk
              </h2>
              <p className="text-[9px] font-bold tracking-[0.16em] text-violet-600">
                LEARN BY TEACHING
              </p>
            </div>
          </div>

          {/* Workspace */}
          <div className="mt-8">
            <p className="mb-3 text-[10px] font-extrabold tracking-widest text-slate-400">
              WORKSPACE
            </p>

            <div className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-violet-100 to-sky-50 px-3 py-3 text-xs font-bold text-violet-800">
              <span>◉</span>
              Live teaching session
            </div>

            <button
              type="button"
              onClick={onProgress}
              className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold text-slate-600 transition hover:bg-sky-50"
            >
              <span>▥</span>
              My learning progress
            </button>

            <button
              type="button"
              onClick={onNewTopic}
              className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold text-slate-600 transition hover:bg-violet-50"
            >
              <span>＋</span>
              Choose new topic
            </button>
          </div>

          <div className="my-5 h-px bg-violet-100" />

          {/* Current topic */}
          <div>
            <p className="mb-3 text-[10px] font-extrabold tracking-widest text-slate-400">
              CURRENT TOPIC
            </p>

            <div className="rounded-xl border border-sky-100 bg-gradient-to-br from-sky-50 to-violet-50 p-3">
              <div className="grid size-9 place-items-center rounded-lg bg-white text-xl shadow-sm">
                📚
              </div>

              <h3 className="mt-3 break-words text-sm font-extrabold text-[#25345C]">
                {topic}
              </h3>

              <p className="mt-1 text-[11px] text-slate-500">
                Your learning session
              </p>
            </div>
          </div>

          {/* Session activity */}
          <div className="mt-6">
            <p className="mb-4 text-[10px] font-extrabold tracking-widest text-slate-400">
              SESSION ACTIVITY
            </p>

            <div className="space-y-4">

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Your explanations</span>
                  <strong className="text-[#25345C]">
                    {studentMessages}
                  </strong>
                </div>

                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sky-100">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all duration-700"
                    style={{
                      width: `${Math.min(studentMessages * 20, 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Tutor responses</span>
                  <strong className="text-[#25345C]">
                    {tutorMessages}
                  </strong>
                </div>

                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-violet-100">
                  <div
                    className="h-full rounded-full bg-violet-400 transition-all duration-700"
                    style={{
                      width: `${Math.min(tutorMessages * 20, 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Conversation turns</span>
                <strong className="text-[#25345C]">{turnCount}</strong>
              </div>

            </div>
          </div>

          {/* Language */}
          <div className="mt-6 flex flex-wrap gap-2">
            <span className="rounded-full bg-violet-100 px-3 py-1.5 text-[10px] font-bold text-violet-700">
              🌐 {language}
            </span>

            <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-[10px] font-bold text-emerald-700">
              {source === 'demo' ? 'Demo mode' : 'AI mode'}
            </span>
          </div>

          {/* Learning insights */}
          {(learningObservations.length > 0 ||
            conceptsToExplore.length > 0) && (
            <div className="mt-5 rounded-xl border border-violet-100 bg-violet-50/80 p-3">

              <button
                type="button"
                onClick={() => setShowInsights(value => !value)}
                aria-expanded={showInsights}
                className="flex w-full items-center justify-between text-left text-xs font-bold text-violet-800"
              >
                ✨ Learning insights
                <span>{showInsights ? '−' : '+'}</span>
              </button>

              {showInsights && (
                <div className="mt-3 space-y-3">

                  {learningObservations.map((item, index) => (
                    <p
                      key={index}
                      className="text-xs leading-5 text-slate-600"
                    >
                      ✦ {item}
                    </p>
                  ))}

                  {conceptsToExplore.map((item, index) => (
                    <span
                      key={index}
                      className="mr-1 inline-block rounded-full bg-white px-2 py-1 text-[10px] text-violet-700"
                    >
                      {item}
                    </span>
                  ))}

                </div>
              )}
            </div>
          )}

          {/* Bottom message */}
          <div className="mt-auto pt-6">
            <div className="rounded-xl bg-gradient-to-br from-violet-100 to-cyan-50 p-3">
              <div className="text-xl">🌱</div>
              <p className="mt-2 text-xs font-bold leading-5 text-[#25345C]">
                The best way to learn is to explain what you understand.
              </p>
            </div>
          </div>

        </aside>

        {/* ===================================
            CENTER: AI VOICE ANALYSIS
        ==================================== */}
        <main className="relative flex min-h-[540px] flex-col items-center justify-between overflow-hidden rounded-[24px] border border-white/80 bg-gradient-to-br from-violet-100 via-white to-sky-100 px-4 py-7 shadow-sm sm:min-h-[600px] lg:min-h-0">

          {/* Ambient glow */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-fuchsia-200/60 via-cyan-200/50 to-violet-200/60 blur-3xl" />

          {/* Header */}
          <div className="relative z-10 w-full text-center">
            <p className="text-[10px] font-extrabold tracking-[0.2em] text-violet-600">
              AI VOICE ANALYSIS
            </p>

            <h2 className="mt-2 text-xl font-extrabold text-[#25345C]">
              Your voice space
            </h2>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm">
              <span
                className={`size-2 rounded-full ${statusColor} ${
                  listening || speaking || processing ? 'animate-pulse' : ''
                }`}
              />
              {status}
            </div>
          </div>

          {/* Animated orb */}
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center py-8">

            <div className="relative grid size-60 place-items-center sm:size-72">

              {/* Outer rings */}
              <div
                className={`absolute inset-0 rounded-full border border-violet-300/50 ${
                  listening ? 'animate-ping' : 'animate-pulse'
                }`}
              />

              <div className="absolute inset-4 animate-[spin_18s_linear_infinite] rounded-full border border-dashed border-sky-300/70" />

              <div className="absolute inset-8 animate-[spin_14s_linear_infinite_reverse] rounded-full border border-violet-300/60" />

              {/* Glow */}
              <div
                className={`absolute inset-[18%] rounded-full bg-gradient-to-br from-fuchsia-300/60 via-cyan-200/70 to-violet-300/70 blur-xl ${
                  listening || speaking ? 'animate-pulse' : ''
                }`}
              />

              {/* Main orb */}
              <div
                className={`relative grid size-36 place-items-center rounded-full border border-white/80 bg-gradient-to-br from-fuchsia-300 via-sky-300 to-violet-400 shadow-[0_15px_60px_rgba(139,92,246,0.35)] sm:size-40 ${
                  listening
                    ? 'animate-[pulse_1.1s_ease-in-out_infinite]'
                    : speaking
                      ? 'animate-[pulse_1.6s_ease-in-out_infinite]'
                      : processing
                        ? 'animate-[pulse_2s_ease-in-out_infinite]'
                        : 'animate-[pulse_3s_ease-in-out_infinite]'
                }`}
              >
                <div className="absolute inset-3 rounded-full border border-white/60" />

                <div className="absolute left-5 top-5 size-9 rounded-full bg-white/60 blur-md" />

                <div className="relative grid size-24 place-items-center rounded-full border border-white/50 bg-white/20 text-5xl text-white shadow-inner backdrop-blur-sm sm:size-28">
                  {listening
                    ? '🎙️'
                    : speaking
                      ? '🔊'
                      : processing
                        ? '✧'
                        : '✳'}
                </div>
              </div>

              {/* Particles */}
              <span className="absolute right-8 top-12 animate-bounce text-xl text-violet-500">
                ✦
              </span>

              <span className="absolute bottom-10 left-8 animate-pulse text-lg text-cyan-500">
                ✧
              </span>

              <span className="absolute bottom-16 right-5 animate-[bounce_2.5s_infinite] text-sm text-fuchsia-500">
                ✦
              </span>

            </div>

            <h3 className="mt-5 text-center text-xl font-extrabold text-[#25345C]">
              {stageTitle}
            </h3>

            <p className="mt-2 max-w-xs text-center text-sm leading-6 text-slate-500">
              {stageDescription}
            </p>

            {/* Waveform */}
            <div
              className="mt-8 flex h-14 items-center justify-center gap-[3px]"
              aria-label="Voice activity animation"
            >
              {Array.from({ length: BAR_COUNT }, (_, index) => {
                const center = Math.abs(
                  index - (BAR_COUNT - 1) / 2
                )

                const height = listening
                  ? 12 + Math.abs(Math.sin(index * 0.8)) * 34
                  : speaking
                    ? 10 + Math.abs(Math.sin(index * 0.6)) * 29
                    : processing
                      ? 8 + Math.abs(Math.sin(index * 0.45)) * 20
                      : 5 + Math.abs(Math.sin(index * 0.4)) * 12

                return (
                  <span
                    key={index}
                    className={`w-[3px] rounded-full transition-all duration-200 ${
                      listening
                        ? 'bg-gradient-to-t from-sky-500 to-violet-400'
                        : speaking
                          ? 'bg-gradient-to-t from-violet-500 to-fuchsia-400'
                          : processing
                            ? 'bg-gradient-to-t from-cyan-400 to-violet-400'
                            : 'bg-gradient-to-t from-sky-300 to-violet-300'
                    } ${
                      listening || speaking || processing
                        ? 'animate-pulse'
                        : ''
                    }`}
                    style={{
                      height: `${height * (1 - center * 0.012)}px`,
                      animationDelay: `${index * 25}ms`,
                    }}
                  />
                )
              })}
            </div>
          </div>

          {/* Voice status */}
          <div className="relative z-10 w-full rounded-xl border border-white/80 bg-white/65 p-4 text-center shadow-sm backdrop-blur">
            <p className="text-[10px] font-extrabold tracking-widest text-violet-600">
              VOICE STATUS
            </p>

            <p className="mt-2 text-sm font-bold text-[#25345C]">
              {listening
                ? '● Microphone active'
                : speaking
                  ? '♫ AI voice active'
                  : processing
                    ? '◌ Processing your response'
                    : '◉ Voice assistant ready'}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Microphone · Wispr Flow · Keyboard
            </p>
          </div>

        </main>

        {/* ===================================
            RIGHT: AI CHAT ASSISTANT
        ==================================== */}
        <aside className="flex min-h-[650px] min-w-0 flex-col overflow-hidden rounded-[24px] border border-white/80 bg-white/85 shadow-sm backdrop-blur-xl lg:min-h-0">

          {/* Header */}
          <header className="flex items-center justify-between border-b border-violet-100 bg-gradient-to-r from-violet-50 via-white to-sky-50 px-4 py-4 sm:px-5">

            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-sky-400 text-lg text-white shadow-sm">
                ✳
              </div>

              <div>
                <h2 className="text-sm font-extrabold text-[#25345C]">
                  AI Assistant
                </h2>

                <p className="flex items-center gap-1 text-[10px] text-slate-500">
                  <span className="size-1.5 rounded-full bg-emerald-400" />
                  Your learning companion
                </p>
              </div>
            </div>

            <span className="rounded-full bg-violet-100 px-2.5 py-1 text-[10px] font-bold text-violet-700">
              {source === 'demo' ? 'DEMO' : 'AI'}
            </span>
          </header>

          {/* Topic */}
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              CURRENT DISCUSSION
            </p>

            <p className="mt-1 truncate text-sm font-bold text-[#25345C]">
              {topic}
            </p>
          </div>

          {/* Conversation */}
          <div
            className="flex min-h-[280px] flex-1 flex-col gap-4 overflow-y-auto bg-gradient-to-b from-white to-sky-50/50 p-4 sm:p-5"
            aria-live="polite"
            aria-relevant="additions"
          >

            {conversation.length === 0 && (
              <div className="my-auto flex flex-col items-center justify-center py-8 text-center">

                <div className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-violet-100 via-sky-100 to-cyan-100 text-3xl shadow-inner">
                  🤖
                </div>

                <h3 className="mt-4 text-base font-extrabold text-[#25345C]">
                  Hey! Let's learn together.
                </h3>

                <p className="mt-2 max-w-xs text-xs leading-6 text-slate-500">
                  Can you teach me about {topic}? Explain it naturally.
                  I'll ask questions to understand your thinking.
                </p>

                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <span className="rounded-full bg-violet-50 px-3 py-1.5 text-[10px] font-semibold text-violet-700">
                    🎙️ Speak naturally
                  </span>

                  <span className="rounded-full bg-sky-50 px-3 py-1.5 text-[10px] font-semibold text-sky-700">
                    ⌨️ Type your answer
                  </span>
                </div>
              </div>
            )}

            {conversation.map((message, index) => {
              const isStudent = message.role === 'student'

              return (
                <article
                  key={`${index}-${message.role}`}
                  className={`flex items-end gap-2 ${
                    isStudent ? 'flex-row-reverse' : ''
                  }`}
                >
                  <div
                    className={`grid size-7 shrink-0 place-items-center rounded-full text-xs ${
                      isStudent
                        ? 'bg-gradient-to-br from-sky-400 to-cyan-500 text-white'
                        : 'bg-gradient-to-br from-violet-100 to-sky-100 text-violet-700'
                    }`}
                  >
                    {isStudent ? 'Y' : '✳'}
                  </div>

                  <div
                    className={`max-w-[85%] min-w-0 ${
                      isStudent ? 'text-right' : ''
                    }`}
                  >
                    <p className="mb-1 text-[10px] font-bold text-slate-500">
                      {isStudent ? 'You' : 'ConceptTalk AI'}
                    </p>

                    <div
                      className={`rounded-2xl px-3 py-2.5 text-xs leading-6 sm:text-sm ${
                        isStudent
                          ? 'rounded-br-sm border border-violet-200 bg-gradient-to-br from-violet-100 to-sky-100 text-[#25345C] shadow-sm'
                          : 'rounded-bl-sm border border-sky-100 bg-gradient-to-br from-sky-50 to-violet-50 text-[#25345C]'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-left text-[#25345C]" style={{ color: '#25345C' }}>
                        {message.content}
                      </p>
                    </div>
                  </div>
                </article>
              )
            })}

            {processing && (
              <div className="flex items-end gap-2">
                <div className="grid size-7 place-items-center rounded-full bg-violet-100 text-violet-700">
                  ✳
                </div>

                <div className="rounded-2xl rounded-bl-sm bg-violet-50 px-4 py-3 text-xs text-violet-700">
                  <span className="mr-2 inline-flex gap-1">
                    <span className="size-1.5 animate-bounce rounded-full bg-violet-400" />
                    <span className="size-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:120ms]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:240ms]" />
                  </span>
                  Thinking...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Voice activity */}
          {(listening || speaking) && (
            <div className="mx-3 mb-2 flex items-center gap-2 rounded-xl border border-violet-100 bg-violet-50 p-3">

              <span className="flex items-center gap-1">
                {Array.from({ length: 5 }, (_, index) => (
                  <span
                    key={index}
                    className={`w-1 animate-pulse rounded-full ${
                      listening ? 'bg-sky-500' : 'bg-violet-500'
                    }`}
                    style={{
                      height: `${8 + (index % 3) * 6}px`,
                      animationDelay: `${index * 100}ms`,
                    }}
                  />
                ))}
              </span>

              <p className="text-[10px] font-semibold text-violet-700">
                {listening ? "I'm listening..." : 'AI is speaking...'}
              </p>
            </div>
          )}

          {/* Composer */}
          <div className="border-t border-violet-100 bg-gradient-to-br from-violet-50/80 to-sky-50/80 p-3 sm:p-4">

            {conversationFinished ? (
              <div className="space-y-3">

                <div className="text-center">
                  <p className="text-sm font-extrabold text-[#25345C]">
                    Teaching session completed! 🎉
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Your conversation is ready for evaluation.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onFinish}
                  disabled={busy || studentMessages === 0}
                  className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-sky-500 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 disabled:opacity-50"
                >
                  View my evaluation →
                </button>

              </div>
            ) : (
              <>
                <InputBox
                  value={draft}
                  onChange={onDraft}
                  onSubmit={onSend}
                  language={language}
                  disabled={busy}
                  label="Ask or explain anything..."
                  placeholder={`Teach me about ${topic}...`}
                  silenceHint
                />

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">

                  <span className="text-[10px] text-slate-500">
                    🎙️ Voice · Keyboard
                  </span>

                  <button
                    type="button"
                    onClick={onFinish}
                    disabled={busy || studentMessages === 0}
                    className="rounded-lg border border-violet-200 bg-white px-3 py-2 text-[10px] font-bold text-violet-700 transition hover:bg-violet-50 disabled:opacity-40"
                  >
                    Finish session
                  </button>

                </div>
              </>
            )}
          </div>

        </aside>
      </div>

      {/* Footer */}
      <p className="mt-4 text-center text-[10px] font-medium text-slate-500">
        {studentMessages} explanations · {tutorMessages} tutor replies ·
        Understanding matters more than memorisation.
      </p>
    </section>
  )
}
