
import type { Health } from '../types'

interface Props {
  health: Health | null
  hasSession: boolean
  onStart: () => void
  onResume: () => void
  onSample: () => void
  onProgress: () => void
}

function FeatureCard({
  icon,
  title,
  description,
  color,
}: {
  icon: string
  title: string
  description: string
  color: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/90 bg-white/65 p-4 shadow-sm backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-lg">
      <div className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl ${color}`}>
        {icon}
      </div>

      <div>
        <h3 className="font-bold text-[#25345C]">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          {description}
        </p>
      </div>
    </div>
  )
}

export default function Welcome({
  health,
  hasSession,
  onStart,
  onResume,
  onSample,
}: Props) {
  return (
    <section className="relative isolate flex min-h-[calc(100dvh-164px)] w-full flex-col overflow-hidden bg-[#F7FAFF]">

      {/* Full-width pastel background */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-32 size-[520px] rounded-full bg-sky-200/55 blur-[110px]" />
        <div className="absolute -right-40 top-10 size-[580px] rounded-full bg-cyan-200/50 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 size-[480px] rounded-full bg-violet-200/40 blur-[110px]" />
        <div className="absolute -bottom-60 right-1/4 size-[500px] rounded-full bg-emerald-100/50 blur-[120px]" />
      </div>

      {/* Main hero content */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1800px] flex-1 items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:px-12 lg:py-14 xl:gap-24 xl:px-16">

        {/* Left: Main message */}
        <div className="flex min-w-0 flex-col items-start">

          <div className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-white/75 px-4 py-2.5 shadow-sm backdrop-blur">
            <span className="size-2.5 rounded-full bg-emerald-400" />
            <span className="text-[11px] font-extrabold tracking-wide text-sky-800 sm:text-xs">
              YOUR PERSONAL AI LEARNING COMPANION
            </span>
          </div>

          <h1 className="mt-8 max-w-4xl text-5xl font-black leading-[1.08] tracking-tight text-[#25345C] sm:text-6xl lg:text-7xl xl:text-[82px]">
            Don't just study.
            <span className="mt-3 block bg-gradient-to-r from-sky-600 via-cyan-500 to-blue-500 bg-clip-text pb-2 text-transparent">
              Teach it. Own it.
            </span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg lg:text-xl lg:leading-9">
            What if the best way to learn was to teach someone else?
            Explain concepts to your AI classmate, answer its questions,
            and discover what you truly understand.
          </p>

          {/* Main actions */}
          <div className="mt-9 flex w-full flex-wrap gap-3">
            <button
              type="button"
              onClick={onStart}
              className="group inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-500 px-7 py-4 font-extrabold text-white shadow-lg shadow-sky-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              Start learning
              <span className="text-xl transition-transform group-hover:translate-x-1">
                →
              </span>
            </button>

            {hasSession && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-sky-200 bg-white/85 px-6 py-4 font-bold text-[#25345C] shadow-sm transition hover:-translate-y-1 hover:bg-sky-50"
              >
                <span className="text-lg">↻</span>
                Resume session
              </button>
            )}

            <button
              type="button"
              onClick={onSample}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-violet-200 bg-violet-50/85 px-6 py-4 font-bold text-violet-700 transition hover:-translate-y-1 hover:bg-violet-100"
            >
              <span>▶</span>
              See a demo
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span>🎙️</span>
            <span>
              Speak or type in English, Hindi, Telugu or a mix of languages.
            </span>
          </div>

          {/* Benefits */}
          <div className="mt-10 grid w-full gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <FeatureCard
              icon="🧠"
              title="Understand deeply"
              description="Go beyond memorising definitions."
              color="bg-sky-100"
            />

            <FeatureCard
              icon="💬"
              title="Think aloud"
              description="Explain concepts in your own words."
              color="bg-violet-100"
            />

            <FeatureCard
              icon="📈"
              title="See your growth"
              description="Discover strengths and gaps."
              color="bg-emerald-100"
            />
          </div>
        </div>

        {/* Right: AI classmate showcase */}
        <div className="relative mx-auto w-full max-w-[600px] lg:max-w-none">

          <div className="absolute -right-12 top-0 size-52 rounded-full bg-cyan-300/40 blur-[80px]" />
          <div className="absolute -bottom-12 -left-10 size-52 rounded-full bg-violet-300/40 blur-[80px]" />

          <div className="relative overflow-hidden rounded-[32px] border border-white/90 bg-white/65 p-5 shadow-[0_30px_90px_rgba(37,52,92,0.12)] backdrop-blur-2xl sm:p-8">

            {/* Card heading */}
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-sky-700">
                  Meet your AI classmate
                </p>

                <h2 className="mt-2 text-2xl font-extrabold text-[#25345C] sm:text-3xl">
                  Ready to learn?
                </h2>
              </div>

              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                <span className="size-2 rounded-full bg-emerald-500" />
                Online
              </span>
            </div>

            {/* AI illustration */}
            <div className="relative mx-auto my-8 flex h-56 items-center justify-center">
              <div className="absolute size-52 rounded-full border border-sky-200/70" />
              <div className="absolute size-44 rounded-full border border-violet-200/70" />
              <div className="absolute size-36 rounded-full bg-gradient-to-br from-sky-100 via-cyan-100 to-violet-100 shadow-inner" />

              <div className="relative grid size-32 place-items-center rounded-full border-4 border-white bg-gradient-to-br from-sky-400 via-cyan-400 to-blue-500 text-6xl shadow-[0_15px_45px_rgba(56,189,248,0.35)]">
                🤖
              </div>

              <div className="absolute right-[18%] top-[15%] grid size-11 place-items-center rounded-2xl bg-emerald-300 text-xl shadow-lg">
                ✨
              </div>

              <div className="absolute bottom-[12%] left-[17%] grid size-10 place-items-center rounded-2xl bg-amber-200 text-lg shadow-lg">
                💡
              </div>

              <div className="absolute left-0 top-1/2 rounded-xl border border-white bg-white/95 px-4 py-3 shadow-lg">
                <p className="text-xs font-extrabold text-[#25345C]">
                  🧠 Learn deeply
                </p>
              </div>

              <div className="absolute bottom-1 right-0 rounded-xl border border-white bg-white/95 px-4 py-3 shadow-lg">
                <p className="text-xs font-extrabold text-[#25345C]">
                  ⭐ Grow every day
                </p>
              </div>
            </div>

            {/* Conversation preview */}
            <div className="rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-violet-50 p-5">
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-500 text-sm text-white">
                  ✳
                </div>

                <p className="text-xs font-extrabold tracking-wide text-sky-800">
                  YOUR AI CLASSMATE
                </p>
              </div>

              <p className="mt-3 text-sm leading-7 text-[#25345C] sm:text-base">
                Hey there! 👋 Teach me something you know. I'll ask
                questions, explore your ideas and help you become a
                better learner!
              </p>
            </div>

            {/* Three capabilities */}
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-sky-100 bg-sky-50/90 p-3 text-center">
                <span className="text-2xl">🎙️</span>
                <p className="mt-2 text-xs font-extrabold text-sky-800">
                  Speak
                </p>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-violet-50/90 p-3 text-center">
                <span className="text-2xl">💬</span>
                <p className="mt-2 text-xs font-extrabold text-violet-800">
                  Chat
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/90 p-3 text-center">
                <span className="text-2xl">🏆</span>
                <p className="mt-2 text-xs font-extrabold text-emerald-800">
                  Improve
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Welcome footer */}
      <footer className="relative z-10 mt-auto flex w-full flex-wrap items-center justify-between gap-3 border-t border-sky-200/60 bg-white/20 px-5 py-5 text-xs text-slate-500 sm:px-8 lg:px-12 xl:px-16">
        <p>© ConceptTalk · Learn by Teaching</p>

        <div className="flex flex-wrap items-center gap-4">
          <span>🎯 Learn actively</span>
          <span>🗣️ Explain clearly</span>
          <span>🌱 Improve continuously</span>
        </div>

        {health?.message && (
          <p className="w-full text-center text-xs text-slate-400">
            {health.message}
          </p>
        )}
      </footer>
    </section>
  )
}
