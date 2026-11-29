import { useCallback, useEffect, useRef, useState } from 'react'
import type { Lang } from '../types'
import { bus } from '../voice/commandBus'
import { splitEndPhrase } from '../voice/ModeManager'
import { LANG_CODE, Recognizer, speechSupported, stopActive } from '../voice/recognizer'
import { speech } from '../voice/SpeechOut'
import { applyFix, findTermFix, type Fix } from '../voice/terms'
import { useVoiceState, vsm } from '../voice/VoiceStateMachine'
import { usePrivacy } from './Privacy'
import { btnGhost, btnPrimary } from './ui'

interface Props {
  value: string
  onChange: (v: string) => void
  onSubmit: (text: string) => void | Promise<void>
  language: Lang
  label: string
  placeholder: string
  minWords?: number
  maxSeconds?: number
  silenceHint?: boolean
  disabled?: boolean
}

type Confirm = { kind: 'terms'; heard: string; fix: Fix; fixed: string } | { kind: 'confidence'; heard: string }

/**
 * ONE input for every way of speaking. Wispr Flow types into this focused box, the mic button
 * uses the browser's speech recognition, and typing always works. All three share one submit().
 */
export default function InputBox(p: Props) {
  const vstate = useVoiceState()
  const { gate, modal } = usePrivacy()
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [askDone, setAskDone] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const valueRef = useRef(p.value); valueRef.current = p.value
  const taRef = useRef<HTMLTextAreaElement>(null)
  const recRef = useRef<Recognizer | null>(null)
  const baseRef = useRef('')
  const confRef = useRef(1)
  const heardRef = useRef(false)
  const manualPause = useRef(false)
  const busyRef = useRef(false)
  const shortWarned = useRef(false)
  const fails = useRef(0)
  const listening = vstate === 'listening'

  const submit = useCallback((raw?: string, force = false) => {
    const text = (raw ?? valueRef.current).trim()
    if (!text || busyRef.current || p.disabled) return
    if (!force && p.minWords && text.split(/\s+/).length < p.minWords && !shortWarned.current) {
      shortWarned.current = true
      setNotice('Can you tell me a bit more? Add a few more details, or tap Send again to send it as it is.')
      return
    }
    if (!force) {
      const fix = findTermFix(text)
      if (fix) { setConfirm({ kind: 'terms', heard: fix.heard, fix, fixed: applyFix(text, fix) }); return }
      if (heardRef.current && confRef.current < 0.6) { setConfirm({ kind: 'confidence', heard: text }); return }
    }
    busyRef.current = true // blocks duplicate submissions
    stopActive()
    shortWarned.current = false; confRef.current = 1; heardRef.current = false
    setNotice(''); setConfirm(null); setAskDone(false)
    Promise.resolve(p.onSubmit(text)).finally(() => { busyRef.current = false })
  }, [p])

  const submitRef = useRef(submit); submitRef.current = submit

  // Voice command "submit" / "done" (from the command button) lands here.
  useEffect(() => bus.on(a => { if (a === 'SUBMIT') submitRef.current() }), [])

  const begin = useCallback(() => {
    if (!speechSupported()) {
      setNotice("Voice input isn't available in this browser. Try Chrome, or type your answer here. Wispr Flow also works in this box.")
      return
    }
    if (vsm.state === 'speaking') speech.stop()
    baseRef.current = valueRef.current.trim()
    confRef.current = 1; heardRef.current = false; manualPause.current = false
    setNotice(''); setSeconds(0)
    const rec = new Recognizer(LANG_CODE[p.language], {
      continuous: true,
      onText: (text, conf, final) => {
        heardRef.current = true; fails.current = 0
        const { text: clean, ended } = splitEndPhrase(text)
        p.onChange([baseRef.current, ended ? clean : text].filter(Boolean).join(' '))
        if (final) confRef.current = Math.min(confRef.current, conf)
        if (final && ended) {
          rec.stop()
          setTimeout(() => submitRef.current([baseRef.current, clean].filter(Boolean).join(' ')), 150)
        }
      },
      onEnd: () => {
        vsm.send(manualPause.current ? 'PAUSE' : 'STOP')
        if (!heardRef.current && !manualPause.current) {
          fails.current += 1
          setNotice(fails.current >= 2
            ? 'Voice works best, but you can type for now.'
            : "It's a bit noisy here. Could you move somewhere quieter or repeat that?")
          if (fails.current >= 2) taRef.current?.focus()
        }
      },
      onError: code => {
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          vsm.send('FAIL')
          setNotice('Microphone is blocked. Click the lock icon next to the address bar, allow the microphone, then reload. You can type meanwhile.')
        } else if (code === 'audio-capture') setNotice('No microphone found. You can type your answer instead.')
        else if (code === 'network') setNotice('The speech service could not be reached. You can type instead.')
      },
    })
    recRef.current = rec
    rec.start()
  }, [p])

  const toggleMic = () => (listening ? stopActive() : gate(begin))
  const pause = () => { manualPause.current = true; stopActive() }

  // Elapsed timer + optional max answer length (e.g. 30 s for follow-up answers).
  useEffect(() => {
    if (!listening) return
    const t = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [listening])
  useEffect(() => {
    if (listening && p.maxSeconds && seconds >= p.maxSeconds) {
      stopActive(); setNotice("Time's up for this answer. Tap Send, or keep typing.")
    }
  }, [seconds, listening, p.maxSeconds])

  // 4 s of silence while listening: ASK, never auto-submit (students pause to think).
  useEffect(() => {
    setAskDone(false)
    if (!listening || !p.value.trim()) return
    const t = setTimeout(() => setAskDone(true), 4000)
    return () => clearTimeout(t)
  }, [p.value, listening])

  // 8 s of an empty box on the teaching step only: a gentle nudge.
  useEffect(() => {
    if (!p.silenceHint || p.value.trim()) return
    const t = setTimeout(() => setNotice('Take your time. Start with what the topic is.'), 8000)
    return () => clearTimeout(t)
  }, [p.value, p.silenceHint])

  useEffect(() => () => stopActive(), [])

  const words = p.value.trim() ? p.value.trim().split(/\s+/).length : 0

  return (
    <div className="space-y-3">
      <label htmlFor="ct-input" className="block text-dust text-sm">{p.label}</label>
      <textarea
        id="ct-input" ref={taRef} autoFocus rows={6} value={p.value} disabled={p.disabled}
        placeholder={p.placeholder}
        onChange={e => { heardRef.current = false; p.onChange(e.target.value) }}
        onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit() } }}
        className="w-full rounded-lg border border-chalk/30 bg-board p-4 text-lg leading-relaxed placeholder:text-dust/60 focus-visible:outline-2 focus-visible:outline-yellow"
      />
      <p className="text-sm text-dust">
        Speak with <strong className="text-chalk">Wispr Flow</strong> (press your Flow shortcut while this box is focused), the <strong className="text-chalk">mic button</strong>, or type. {words} words
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={toggleMic} aria-pressed={listening} className={`${btnGhost} relative ${listening ? 'rec-ring border-coral text-coral' : ''}`}>
          <span aria-hidden>{listening ? '■' : '●'}</span> {listening ? 'Stop mic' : 'Use mic'}
        </button>
        {listening && <button type="button" onClick={pause} className={btnGhost}>Pause</button>}
        {vstate === 'paused' && <button type="button" onClick={() => gate(begin)} className={btnGhost}>Resume</button>}
        <button type="button" onClick={() => { stopActive(); p.onChange(''); shortWarned.current = false; setNotice('') }} className={btnGhost}>Start over</button>
        <button type="button" onClick={() => submit()} disabled={!p.value.trim() || p.disabled} className={`${btnPrimary} ml-auto`}>Send</button>
      </div>

      {/* The recording indicator exists ONLY while the browser confirms the mic is live. */}
      {listening && (
        <p role="status" className="flex items-center gap-2 text-coral font-medium">
          <span className="size-3 rounded-full bg-coral" aria-hidden /> Listening… {seconds}s
          {p.maxSeconds ? ` of ${p.maxSeconds}s` : ''}
        </p>
      )}
      {vstate === 'paused' && <p role="status" className="text-yellow">Paused. Tap Resume to continue.</p>}

      {askDone && (
        <div role="alert" className="rounded-lg border border-yellow/50 p-3 flex flex-wrap items-center gap-3">
          <span>Are you done?</span>
          <button className={btnPrimary} onClick={() => { stopActive(); submit() }}>Yes, send it</button>
          <button className={btnGhost} onClick={() => setAskDone(false)}>Keep going</button>
        </div>
      )}

      {confirm && (
        <div role="alert" className="rounded-lg border border-sky/50 p-4 space-y-3">
          {confirm.kind === 'terms' ? (
            <p>I heard “<strong>{confirm.heard}</strong>”. Did you mean “<strong>{confirm.fix.term}</strong>”?</p>
          ) : (
            <p>I wasn’t sure about some words. I heard: “<strong>{confirm.heard}</strong>”. Is that right?</p>
          )}
          <div className="flex flex-wrap gap-3">
            <button className={btnPrimary} onClick={() => {
              const t = confirm.kind === 'terms' ? confirm.fixed : confirm.heard
              p.onChange(t); submit(t, true)
            }}>Yes</button>
            {confirm.kind === 'terms'
              ? <button className={btnGhost} onClick={() => submit(valueRef.current, true)}>No, keep mine</button>
              : <button className={btnGhost} onClick={() => { setConfirm(null); p.onChange(''); gate(begin) }}>Say again</button>}
            <button className={btnGhost} onClick={() => setConfirm(null)}>Edit text</button>
          </div>
        </div>
      )}

      {notice && <p role="status" className="text-yellow">{notice}</p>}
      {modal}
    </div>
  )
}
