
import type { ReactNode } from 'react'

const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500'

export const btnPrimary = [
  'inline-flex items-center justify-center gap-2',
  'min-h-12 px-6 rounded-xl',
  'bg-gradient-to-r from-sky-500 to-cyan-500',
  'text-white text-base font-bold',
  'shadow-md shadow-sky-200',
  'hover:from-sky-600 hover:to-cyan-600',
  'active:translate-y-px transition-all duration-200',
  'disabled:opacity-40 disabled:cursor-not-allowed',
  focus,
].join(' ')

export const btnGhost = [
  'inline-flex items-center justify-center gap-2',
  'min-h-12 px-5 rounded-xl',
  'border border-sky-200',
  'bg-white text-[#25345C]',
  'text-base font-semibold',
  'shadow-sm',
  'hover:bg-sky-50 hover:border-sky-300',
  'active:translate-y-px transition-all duration-200',
  'disabled:opacity-40 disabled:cursor-not-allowed',
  focus,
].join(' ')

export const card =
  'rounded-2xl border border-sky-100 bg-white/90 p-5 shadow-sm'

export function Spinner({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex items-center gap-3 text-base font-medium text-slate-600"
    >
      <span
        className="size-5 rounded-full border-2 border-sky-100 border-t-sky-500 animate-spin"
        aria-hidden
      />
      {label}
    </div>
  )
}

export function AIBubble({ children }: { children: ReactNode }) {
  return (
    <div
      aria-live="polite"
      className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-sky-50 p-5 text-lg leading-8 text-[#25345C]"
    >
      <span className="mb-2 block text-sm font-bold text-violet-600">
        ConceptTalk says
      </span>
      {children}
    </div>
  )
}
