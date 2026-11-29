/** Only these actions can ever be triggered by voice. Nothing else is clickable by speech. */
export type Action = 'START' | 'SUBMIT' | 'SKIP' | 'REPEAT' | 'HINT' | 'MUTE' | 'SHOW_PROGRESS' | 'NEW_TOPIC' | 'RETRY'

/** English, Hindi (Roman + Devanagari) and Telugu (Roman + Telugu script) aliases. */
const ALIASES: Record<Action, string[]> = {
  SHOW_PROGRESS: ['show progress', 'show my progress', 'my progress', 'progress dikhao', 'progress chupinchu', 'progress'],
  NEW_TOPIC: ['new topic', 'naya topic', 'another topic', 'kotha topic', 'नया टॉपिक'],
  RETRY: ['explain again', 'try again', 'retry', 'dobara explain', 'phir se explain', 'malli explain', 'malli try'],
  START: ['start learning', 'start', 'shuru karo', 'start karo', 'begin', 'start cheyyi', 'modalu pettu', 'शुरू करो'],
  SUBMIT: ['submit', 'done', 'ho gaya', "i'm done", 'i am done', 'send', 'aipoyindi', 'हो गया', 'అయిపోయింది'],
  SKIP: ['skip', 'next question', 'next', 'agla', 'aage', 'skip cheyyi', 'tarvata', 'अगला'],
  REPEAT: ['repeat', 'say again', 'phir se bolo', 'dobara bolo', 'dobara', 'malli cheppu', 'phir se'],
  HINT: ['hint', 'give me a hint', 'hint do', 'help me', 'hint ivvu', 'sahayam'],
  MUTE: ['unmute', 'mute', 'stop talking', 'mute karo', 'mute cheyyi', 'chup'],
}

export const COMMAND_HELP = ['start', 'submit', 'skip', 'repeat', 'hint', 'mute', 'show progress', 'new topic', 'explain again']

const normalize = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s']/gu, ' ').replace(/\s+/g, ' ').trim()

/** Whole-word match, so "next" does not fire inside "nextly" and "mute" not inside "minute". */
const contains = (t: string, p: string) => ` ${t} `.includes(` ${p} `)

/**
 * Command mode only: short utterances are matched against the allow-list.
 * The LONGEST matching phrase wins, so "phir se bolo" is REPEAT and "phir se explain" is RETRY.
 */
export function parseCommand(text: string): Action | null {
  const t = normalize(text)
  if (!t || t.split(' ').length > 6) return null
  let best: { action: Action; len: number } | null = null
  for (const [action, list] of Object.entries(ALIASES) as [Action, string[]][]) {
    for (const p of list) {
      if (contains(t, p) && (!best || p.length > best.len)) best = { action, len: p.length }
    }
  }
  return best?.action ?? null
}
