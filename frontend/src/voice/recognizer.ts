import { vsm } from './VoiceStateMachine'

/* eslint-disable @typescript-eslint/no-explicit-any */
const Ctor: any = typeof window !== 'undefined' ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : undefined
export const speechSupported = () => !!Ctor

export const LANG_CODE = { English: 'en-IN', Hindi: 'hi-IN', Telugu: 'te-IN', Mixed: 'en-IN' } as const

let active: Recognizer | null = null
/** Only one recogniser at a time: prevents duplicate recordings. */
export const stopActive = () => active?.stop()

interface Callbacks {
  continuous: boolean
  onText: (text: string, confidence: number, final: boolean) => void
  onEnd: () => void
  onError: (code: string) => void
}

export class Recognizer {
  private r: any
  constructor(private lang: string, private cb: Callbacks) {}

  start() {
    stopActive()
    const r = new Ctor()
    r.lang = this.lang
    r.continuous = this.cb.continuous
    r.interimResults = true
    r.maxAlternatives = 1
    // The recording indicator turns on ONLY when the browser confirms the mic is live.
    r.onstart = () => { vsm.setPermission('granted'); vsm.send('LISTEN') }
    r.onresult = (e: any) => {
      let text = '', conf = 1, final = false
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]
        text += res[0].transcript + ' '
        final = res.isFinal
        if (res.isFinal && res[0].confidence) conf = Math.min(conf, res[0].confidence)
      }
      this.cb.onText(text.trim(), conf, final)
    }
    r.onerror = (e: any) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') vsm.setPermission('denied')
      this.cb.onError(e.error)
    }
    r.onend = () => { if (active === this) active = null; this.cb.onEnd() }
    this.r = r
    active = this
    try { r.start() } catch { this.cb.onError('start-failed') }
  }

  stop() { try { this.r?.stop() } catch { /* already stopped */ } }
}
