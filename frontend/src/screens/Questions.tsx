
import { useEffect, useState } from 'react'
import type { Lang, Question } from '../types'
import InputBox from '../components/InputBox'
import { Spinner } from '../components/ui'
import { bus } from '../voice/commandBus'
import { speech } from '../voice/SpeechOut'

interface Props {
  question: Question
  answered: number
  language: Lang
  draft: string
  busy: boolean
  onDraft: (v: string) => void
  onAnswer: (text: string) => Promise<void>
  onSkip: () => void
}

const FOCUS = {
  concept: {
    label: 'Concept understanding',
    icon: '🧠',
    color: 'from-sky-100 to-cyan-50',
    text: 'text-sky-700',
  },
  reasoning: {
    label: 'Reasoning',
    icon: '💭',
    color: 'from-violet-100 to-purple-50',
    text: 'text-violet-700',
  },
  application: {
    label: 'Real-world application',
    icon: '🌍',
    color: 'from-emerald-100 to-green-50',
    text: 'text-emerald-700',
  },
  misconception: {
    label: 'Common misconception',
    icon: '🔍',
    color: 'from-amber-100 to-yellow-50',
    text: 'text-amber-700',
  },
} as const

export default function Questions({
  question,
  answered,
  language,
  draft,
  busy,
  onDraft,
  onAnswer,
  onSkip,
}: Props) {
  const [hint, setHint] = useState(false)

  const focus = FOCUS[question.focus]
  const questionNumber = Math.min(answered + 1, 3)

  useEffect(() => {
    setHint(false)
  }, [question.question])

  // Preserve voice commands and clean up the subscription on unmount.
  useEffect(() => {
    return bus.on(action => {
      if (action === 'SKIP') onSkip()
      if (action === 'REPEAT') speech.speak(question.question, language)
      if (action === 'HINT') setHint(true)
    })
  }, [onSkip, question.question, language])

  return (
    <section className="relative isolate mx-auto w-full max-w-7xl overflow-hidden rounded-[32px] bg-gradient-to-br from-sky-100 via-cyan-50 to-violet-100 px-5 py-8 sm:px-9 sm:py-10 lg:px-12 lg:py-12">

      {/* Decorative background */}
      <div className="pointer-events-none absolute -right-20 -top-20 -z-10 size-72 rounded-full bg-cyan-200/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 -z-10 size-80 rounded-full bg-violet-200/50 blur-3xl" />

      {/* Header */}
      <div className="mx-auto max-w-3xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/70 px-4 py-2 text-xs font-bold tracking-wider text-violet-700 shadow-sm">
          ✨ TEST YOUR UNDERSTANDING
        </div>

        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#25345C] sm:text-5xl">
          Let's go a little
          <span className="block bg-gradient-to-r from-sky-600 via-cyan-500 to-violet-500 bg-clip-text text-transparent">
            deeper!
          </span>
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
          Your AI classmate has a few questions. Think carefully
          and answer in your own words. This is about understanding,
          not memorising.
        </p>
      </div>

      {/* Progress */}
      <div className="mx-auto mt-9 max-w-3xl rounded-2xl border border-white/80 bg-white/70 p-5 shadow-sm backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-sky-600">
              YOUR QUESTION PROGRESS
            </p>
            <p className="mt-1 text-lg font-extrabold text-[#25345C]">
              Question {questionNumber} of 3
            </p>
          </div>
          <span className="rounded-xl bg-violet-100 px-3 py-2 text-sm font-bold text-violet-700">
            {Math.min(answered, 3)}/3 completed
          </span>
        </div>

        <div className="mt-4 flex gap-2">
          {[0, 1, 2].map(index => (
            <div
              key={index}
              className={`h-2.5 flex-1 rounded-full ${
                index < answered
                  ? 'bg-gradient-to-r from-sky-500 to-cyan-400'
                  : index === answered
                    ? 'bg-violet-300'
                    : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Main question */}
      <div className="mx-auto mt-6 max-w-3xl overflow-hidden rounded-[28px] border border-white/80 bg-white/75 shadow-[0_20px_55px_rgba(37,52,92,0.09)] backdrop-blur-xl">

        <div className={`bg-gradient-to-r ${focus.color} p-5 sm:p-7`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className={`inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-bold ${focus.text}`}>
              <span>{focus.icon}</span>
              {focus.label}
            </span>

            <span className="text-xs font-semibold text-slate-500">
              AI CLASSMATE
            </span>
          </div>

          <div className="mt-6 flex gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-xl shadow-sm">
              🤖
            </span>

            <div>
              <p className="text-xs font-bold text-slate-500">
                YOUR AI CLASSMATE ASKS
              </p>
              <h2 className="mt-2 text-xl font-extrabold leading-relaxed text-[#25345C] sm:text-2xl">
                {question.question}
              </h2>
            </div>
          </div>
        </div>

        {/* Question actions */}
        <div className="flex flex-wrap gap-2 border-b border-slate-100 p-4 sm:px-7">
          <button
            type="button"
            onClick={() => speech.speak(question.question, language)}
            className="rounded-xl border border-sky-100 bg-sky-50 px-4 py-2.5 text-sm font-bold text-sky-700 transition hover:bg-sky-100"
          >
            🔊 Repeat question
          </button>

          <button
            type="button"
            onClick={() => setHint(value => !value)}
            className="rounded-xl border border-violet-100 bg-violet-50 px-4 py-2.5 text-sm font-bold text-violet-700 transition hover:bg-violet-100"
          >
            💡 {hint ? 'Hide hint' : 'Give me a hint'}
          </button>

          <button
            type="button"
            onClick={onSkip}
            disabled={busy}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Skip →
          </button>
        </div>

        {/* Hint */}
        {hint && (
          <div
            role="status"
            className="mx-4 mt-4 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50 p-4 sm:mx-7"
          >
            <div className="flex gap-3">
              <span className="text-xl">💡</span>
              <div>
                <p className="text-sm font-extrabold text-amber-800">
                  Here's a little hint
                </p>
                <p className="mt-1 text-sm leading-7 text-amber-900">
                  {question.hint}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Answer input */}
        <div className="p-4 sm:p-7">
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-sky-600">
              YOUR TURN
            </p>
            <h3 className="mt-1 text-lg font-extrabold text-[#25345C]">
              What do you think?
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Speak or type your answer. Explain your reasoning.
            </p>
          </div>

          <InputBox
            value={draft}
            onChange={onDraft}
            onSubmit={onAnswer}
            language={language}
            disabled={busy}
            label="Your answer"
            placeholder="Think about it and explain in your own words..."
            minWords={15}
            maxSeconds={180}
          />

          {busy && (
            <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
              <Spinner
                label={
                  answered >= 2
                    ? 'Building your scorecard…'
                    : 'Thinking of my next question…'
                }
              />
            </div>
          )}
        </div>
      </div>

      {/* Footer reminder */}
      <div className="mx-auto mt-5 flex max-w-3xl items-center justify-center gap-2 text-center text-xs leading-6 text-slate-500">
        <span>🌱</span>
        <p>Take your time. Mistakes are part of learning.</p>
      </div>
    </section>
  )
}
