import { vsm } from './VoiceStateMachine'

/* eslint-disable @typescript-eslint/no-explicit-any */

const Ctor: any =
  typeof window !== 'undefined'
    ? (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition
    : undefined

export const speechSupported = () => !!Ctor

export const LANG_CODE = {
  English: 'en-IN',
  Hindi: 'hi-IN',
  Telugu: 'te-IN',
  Mixed: 'en-IN',
  Hinglish: 'hi-IN',
  Teluglish: 'te-IN',
} as const

let active: Recognizer | null = null

/** Only one recogniser at a time. */
export const stopActive = () => active?.stop()

interface Callbacks {
  continuous: boolean
  onText: (text: string, confidence: number, final: boolean) => void
  onEnd: () => void
  onError: (code: string) => void
}

export class Recognizer {
  private r: any = null
  private stopped = false
  private ended = false

  constructor(
    private lang: string,
    private cb: Callbacks,
  ) {}

  start() {
    if (!Ctor) {
      this.cb.onError('not-supported')
      this.cb.onEnd()
      return
    }

    stopActive()

    let r: any

    try {
      r = new Ctor()
    } catch {
      this.cb.onError('start-failed')
      this.cb.onEnd()
      return
    }

    this.r = r
    this.stopped = false
    this.ended = false

    r.lang = this.lang
    r.continuous = this.cb.continuous
    r.interimResults = true
    r.maxAlternatives = 1

    r.onstart = () => {
      vsm.setPermission('granted')
      vsm.send('LISTEN')
    }

    // Keep every finished sentence ourselves. The browser only sends the
    // newest part after a pause, so without this only the LAST sentence stayed.
    let committed = ''
    let lastFinal = ''

    r.onresult = (e: any) => {
      let interim = ''
      let confidence = 1
      let hasFinal = false

      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i]
        const alternative = result[0]
        if (!alternative) continue

        const piece = String(alternative.transcript || '').trim()
        if (!piece) continue

        if (result.isFinal) {
          // Android Chrome repeats the previous sentence inside the new one.
          if (lastFinal && piece.toLowerCase().startsWith(lastFinal.toLowerCase())) {
            committed = committed.slice(0, committed.length - lastFinal.length).trim()
          }
          committed = (committed + ' ' + piece).trim()
          lastFinal = piece
          hasFinal = true

          if (alternative.confidence > 0) {
            confidence = Math.min(confidence, alternative.confidence)
          }
        } else {
          interim += piece + ' '
        }
      }

      const text = (committed + ' ' + interim).trim()

      if (text) {
        this.cb.onText(text, confidence, hasFinal && !interim.trim())
      }
    }

    r.onerror = (e: any) => {
      if (
        e.error === 'not-allowed' ||
        e.error === 'service-not-allowed'
      ) {
        vsm.setPermission('denied')
      }

      this.cb.onError(e.error || 'unknown-error')
    }

    r.onend = () => {
      if (active === this) active = null
      this.finish()
    }

    active = this

    try {
      r.start()
    } catch {
      if (active === this) active = null

      this.cb.onError('start-failed')
      this.finish()
    }
  }

  /** Call onEnd exactly once. */
  private finish() {
    if (this.ended) return
    this.ended = true
    this.cb.onEnd()
  }

  stop() {
    if (this.stopped) return
    this.stopped = true

    try {
      this.r?.stop()
    } catch {
      // Recognition may already have stopped.
    }

    // Update the button right away. Chrome can take several seconds
    // to fire "onend", which made Stop look like it did nothing.
    if (active === this) active = null
    this.finish()

    // If the browser is still holding the mic, force it off.
    const r = this.r
    setTimeout(() => {
      try { r?.abort() } catch { /* already stopped */ }
    }, 1200)
  }
}