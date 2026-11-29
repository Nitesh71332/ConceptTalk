import type { ReactNode } from 'react'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow'
export const btnPrimary = `inline-flex items-center justify-center gap-2 min-h-12 px-6 rounded-lg bg-yellow text-board font-semibold hover:brightness-110 active:translate-y-px transition disabled:opacity-40 disabled:cursor-not-allowed ${focus}`
export const btnGhost = `inline-flex items-center justify-center gap-2 min-h-12 px-5 rounded-lg border border-chalk/25 text-chalk hover:bg-chalk/10 active:translate-y-px transition disabled:opacity-40 disabled:cursor-not-allowed ${focus}`
export const card = 'rounded-xl border border-dashed border-chalk/25 bg-board-2/60 p-5'

export function Spinner({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center gap-3 text-dust">
      <span className="size-5 rounded-full border-2 border-chalk/20 border-t-yellow animate-spin" aria-hidden />
      {label}
    </div>
  )
}

export function AIBubble({ children }: { children: ReactNode }) {
  return (
    <div aria-live="polite" className="border-l-4 border-sky pl-4 py-1 text-lg font-display">
      <span className="block text-sm text-sky font-body mb-1">ConceptTalk says</span>
      {children}
    </div>
  )
}
