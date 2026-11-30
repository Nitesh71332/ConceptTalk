
import type { Lang, Lesson } from '../types'
import { speech } from '../voice/SpeechOut'

export default function Refresher({
  lesson,
  language,
  onReady,
}: {
  lesson: Lesson
  language: Lang
  onReady: () => void
}) {
  const read = () => {
    speech.speak(
      [...lesson.bullets, lesson.example, lesson.summary].join('. '),
      language,
    )
  }

  return (
    <section className="relative isolate min-h-[calc(100dvh-172px)] w-full overflow-hidden bg-gradient-to-br from-sky-100 via-[#F7FAFF] to-violet-100 px-4 py-8 sm:px-7 sm:py-10 lg:px-10 xl:px-14">

      {/* Full-width decorative background */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-32 size-[480px] rounded-full bg-sky-300/30 blur-[110px]" />
        <div className="absolute -right-40 top-10 size-[520px] rounded-full bg-cyan-300/35 blur-[120px]" />
        <div className="absolute -bottom-48 left-1/3 size-[500px] rounded-full bg-violet-300/25 blur-[120px]" />
        <div className="absolute bottom-0 right-0 size-[420px] rounded-full bg-emerald-200/25 blur-[110px]" />
      </div>

      <div className="mx-auto w-full max-w-[1600px]">

        {/* Lesson heading */}
        <header className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/75 px-4 py-2.5 text-xs font-extrabold tracking-wider text-sky-800 shadow-sm backdrop-blur">
            <span>✨</span>
            QUICK LEARNING SESSION
          </div>

          <h1 className="mt-6 text-4xl font-black leading-tight tracking-tight text-[#25345C] sm:text-5xl lg:text-6xl">
            Let's understand
            <span className="mt-2 block bg-gradient-to-r from-sky-600 via-cyan-500 to-violet-500 bg-clip-text text-transparent">
              {lesson.topic}
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-8 text-slate-600 sm:text-base">
            Take a moment to review the important ideas.
            You don't need to memorise everything.
            Understand the concepts, then explain them in your own words.
          </p>
        </header>

        {/* Learning overview */}
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: '🧠',
              title: 'Understand',
              description: 'Review the key concepts.',
              color: 'border-sky-200 bg-sky-50/80',
            },
            {
              icon: '💡',
              title: 'Connect',
              description: 'See how the ideas work.',
              color: 'border-violet-200 bg-violet-50/80',
            },
            {
              icon: '🎯',
              title: 'Explain',
              description: 'Teach what you understand.',
              color: 'border-emerald-200 bg-emerald-50/80',
            },
          ].map(item => (
            <div
              key={item.title}
              className={`flex items-center gap-4 rounded-2xl border p-4 shadow-sm ${item.color}`}
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white text-2xl shadow-sm">
                {item.icon}
              </span>
              <div>
                <h3 className="font-extrabold text-[#25345C]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Key concepts */}
        <section className="mt-8 rounded-[28px] border border-white/90 bg-white/75 p-5 shadow-sm backdrop-blur-xl sm:p-8 lg:p-9">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold tracking-widest text-sky-700">
                STEP 01 · UNDERSTAND THE BASICS
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#25345C] sm:text-3xl">
                Key concepts
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                These are the main ideas you should know.
              </p>
            </div>

            <span className="grid size-14 place-items-center rounded-2xl bg-sky-100 text-3xl">
              🧠
            </span>
          </div>

          {lesson.bullets.length > 0 ? (
            <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {lesson.bullets.map((bullet, index) => (
                <article
                  key={`${index}-${bullet}`}
                  className="flex gap-4 rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 to-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-sm font-extrabold text-sky-700">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <p className="text-sm leading-7 text-[#25345C] sm:text-base">
                    {bullet}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-6 text-sm text-slate-500">
              No key concepts were provided for this lesson.
            </p>
          )}
        </section>

        {/* Practical example */}
        <section className="mt-5 rounded-[28px] border border-violet-200/80 bg-gradient-to-br from-violet-100/90 to-pink-50/90 p-5 shadow-sm sm:p-8 lg:p-9">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/85 text-3xl shadow-sm">
              💡
            </span>

            <div>
              <p className="text-xs font-extrabold tracking-widest text-violet-700">
                STEP 02 · SEE IT IN ACTION
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#25345C]">
                Practical example
              </h2>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-white/80 bg-white/65 p-5 sm:p-6">
            <p className="whitespace-pre-wrap text-sm leading-8 text-[#25345C] sm:text-base">
              {lesson.example}
            </p>
          </div>
        </section>

        {/* Quick summary */}
        <section className="mt-5 rounded-[28px] border border-emerald-200/80 bg-gradient-to-br from-emerald-100/90 to-cyan-50/90 p-5 shadow-sm sm:p-8 lg:p-9">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/85 text-3xl shadow-sm">
              🎯
            </span>

            <div>
              <p className="text-xs font-extrabold tracking-widest text-emerald-700">
                STEP 03 · REMEMBER THE BIG PICTURE
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#25345C]">
                Quick summary
              </h2>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-white/80 bg-white/65 p-5 sm:p-6">
            <p className="whitespace-pre-wrap text-sm leading-8 text-[#25345C] sm:text-base">
              {lesson.summary}
            </p>
          </div>
        </section>

        {/* Start teaching action */}
        <section className="mt-8 overflow-hidden rounded-[28px] border border-white/90 bg-white/75 p-6 text-center shadow-lg backdrop-blur-xl sm:p-10">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-sky-400 to-violet-500 text-3xl text-white shadow-lg shadow-sky-200">
            🎓
          </div>

          <h2 className="mt-5 text-2xl font-extrabold text-[#25345C] sm:text-3xl">
            Ready to teach your AI classmate?
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-500">
            Don't worry about being perfect. Just explain what you understand.
            Your AI classmate will listen, ask questions and help you improve.
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onReady}
              className="group inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-500 px-9 py-4 font-extrabold text-white shadow-lg shadow-sky-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              I'm ready to teach
              <span className="text-xl transition-transform group-hover:translate-x-1">
                →
              </span>
            </button>

            <button
              type="button"
              onClick={read}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-8 py-4 font-bold text-violet-700 transition hover:-translate-y-1 hover:bg-violet-100"
            >
              🔊 Read aloud
            </button>
          </div>
        </section>

        {/* Demo notice */}
        {lesson.source === 'demo' && (
          <p className="mt-5 rounded-xl border border-amber-100 bg-amber-50/85 p-4 text-center text-xs leading-6 text-amber-800">
            💡 Demo content: this refresher is written in advance, not generated by AI.
          </p>
        )}

        <footer className="mt-8 border-t border-sky-200/60 py-5 text-center text-xs text-slate-500">
          ConceptTalk · Learn by Teaching
        </footer>
      </div>
    </section>
  )
}
