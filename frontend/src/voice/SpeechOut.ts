import type { Lang } from '../types'
import { LANG_CODE, stopActive } from './recognizer'
import { vsm } from './VoiceStateMachine'

/** Browser text-to-speech. Every spoken line is also shown as text, so muting loses nothing. */
class SpeechOut {
  muted = false
  supported = typeof window !== 'undefined' && 'speechSynthesis' in window

  setMuted(m: boolean) { this.muted = m; if (m) this.stop() }

  speak(text: string, language: Lang = 'English') {
    if (!this.supported || this.muted || !text) return
    stopActive() // never listen while the AI is talking: it would hear itself
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = LANG_CODE[language]
    u.rate = 0.95
    u.onstart = () => vsm.send('SPEAK')
    u.onend = u.onerror = () => vsm.send('DONE')
    window.speechSynthesis.speak(u)
  }

  stop() {
    if (!this.supported) return
    window.speechSynthesis.cancel()
    vsm.send('STOP')
  }
}

export const speech = new SpeechOut()
