
import type { Lang } from '../types'
import { LANG_CODE, stopActive } from './recognizer'
import { vsm } from './VoiceStateMachine'

export type VoiceStyle = 'auto' | 'male' | 'female'

const PREFERENCE_KEY = 'ct.voice.preferences'

interface VoicePreferences {
  style: VoiceStyle
  rate: number
}

const DEFAULT_PREFERENCES: VoicePreferences = {
  style: 'auto',
  rate: 1.05,
}

class SpeechOut {
  muted = false
  supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'

  private utteranceId = 0
  private preferences: VoicePreferences = this.loadPreferences()

  private readonly maleHints = [
    'david',
    'mark',
    'guy',
    'james',
    'daniel',
    'george',
    'thomas',
    'alex',
    'aaron',
    'male',
  ]

  private readonly femaleHints = [
    'zira',
    'samantha',
    'susan',
    'karen',
    'female',
    'aria',
    'jenny',
    'sara',
    'google uk english female',
  ]

  private loadPreferences(): VoicePreferences {
    try {
      const raw = localStorage.getItem(PREFERENCE_KEY)
      if (!raw) return { ...DEFAULT_PREFERENCES }

      const saved = JSON.parse(raw) as Partial<VoicePreferences>

      return {
        style:
          saved.style === 'male' || saved.style === 'female'
            ? saved.style
            : 'auto',
        rate:
          typeof saved.rate === 'number' &&
          Number.isFinite(saved.rate)
            ? Math.max(0.8, Math.min(1.3, saved.rate))
            : DEFAULT_PREFERENCES.rate,
      }
    } catch {
      return { ...DEFAULT_PREFERENCES }
    }
  }

  private savePreferences() {
    try {
      localStorage.setItem(
        PREFERENCE_KEY,
        JSON.stringify(this.preferences),
      )
    } catch {
      // Preferences are optional; speech remains available.
    }
  }

  getPreferences(): VoicePreferences {
    return { ...this.preferences }
  }

  setVoiceStyle(style: VoiceStyle) {
    this.preferences.style = style
    this.savePreferences()
  }

  setRate(rate: number) {
    this.preferences.rate = Math.max(0.8, Math.min(1.3, rate))
    this.savePreferences()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (muted) this.stop()
  }

  private selectVoice(
    languageCode: string,
  ): SpeechSynthesisVoice | null {
    if (!this.supported) return null

    const voices = window.speechSynthesis.getVoices()
    if (!voices.length) return null

    const target = languageCode.toLowerCase()
    const baseLanguage = target.split('-')[0]

    const languageVoices = voices.filter(voice => {
      const voiceLanguage = voice.lang.toLowerCase()
      return (
        voiceLanguage === target ||
        voiceLanguage.startsWith(`${baseLanguage}-`)
      )
    })

    if (!languageVoices.length) return null

    const hints =
      this.preferences.style === 'male'
        ? this.maleHints
        : this.preferences.style === 'female'
          ? this.femaleHints
          : []

    const ranked = languageVoices.map(voice => {
      let score = 0
      const voiceLanguage = voice.lang.toLowerCase()
      const name = voice.name.toLowerCase()

      if (voiceLanguage === target) score += 100
      else score += 50

      if (hints.some(hint => name.includes(hint))) score += 25
      if (voice.localService) score += 3
      if (voice.default) score += 1

      return { voice, score }
    })

    ranked.sort((a, b) => b.score - a.score)
    return ranked[0]?.voice ?? null
  }

  speak(text: string, language: Lang = 'English') {
    const cleanText = text.trim()

    if (!this.supported || this.muted || !cleanText) return

    stopActive()

    const synth = window.speechSynthesis
    const currentId = ++this.utteranceId

    synth.cancel()

    const utterance = new SpeechSynthesisUtterance(cleanText)
    const languageCode = LANG_CODE[language]

    utterance.lang = languageCode
    utterance.rate = this.preferences.rate
    utterance.pitch = 1
    utterance.volume = 1

    const voice = this.selectVoice(languageCode)
    if (voice) utterance.voice = voice

    utterance.onstart = () => {
      if (currentId === this.utteranceId) {
        vsm.send('SPEAK')
      }
    }

    utterance.onend = () => {
      if (currentId === this.utteranceId) {
        vsm.send('DONE')
      }
    }

    utterance.onerror = () => {
      if (currentId === this.utteranceId) {
        vsm.send('DONE')
      }
    }

    try {
      synth.speak(utterance)
    } catch {
      if (currentId === this.utteranceId) {
        vsm.send('DONE')
      }
    }
  }

  stop() {
    if (!this.supported) return

    this.utteranceId++
    window.speechSynthesis.cancel()
    vsm.send('STOP')
  }
}

export const speech = new SpeechOut()
