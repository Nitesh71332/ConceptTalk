/**
 * Two modes keep commands and content apart:
 *  - command mode:  the "Say a command" button. Speech is matched against the allow-list.
 *  - teaching mode: the answer/explanation box. Speech is CONTENT only. The word "skip" inside an
 *                   explanation can never skip anything. Only a trailing end-phrase submits.
 */
export type Mode = 'command' | 'teaching'

const END_PHRASES = ["i'm done", 'i am done', 'im done', "that's all", 'that is all', 'submit', 'ho gaya', 'ho gayi', 'aipoyindi', 'हो गया', 'అయిపోయింది']
  .sort((a, b) => b.length - a.length)

export function splitEndPhrase(text: string): { text: string; ended: boolean } {
  const t = text.trim().replace(/[.!?,\s]+$/, '')
  const low = t.toLowerCase()
  for (const p of END_PHRASES) {
    if (low === p || low.endsWith(' ' + p)) {
      return { text: t.slice(0, t.length - p.length).trim().replace(/[,;\s]+$/, ''), ended: true }
    }
  }
  return { text, ended: false }
}
