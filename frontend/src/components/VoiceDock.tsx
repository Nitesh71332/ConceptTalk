import { useEffect, useRef, useState } from 'react'
import { bus } from '../voice/commandBus'
import { COMMAND_HELP, parseCommand } from '../voice/CommandRouter'
import { Recognizer, speechSupported, stopActive } from '../voice/recognizer'
import { speech } from '../voice/SpeechOut'
import { usePermission, useVoiceState, vsm } from '../voice/VoiceStateMachine'
import { usePrivacy } from './Privacy'
import { btnGhost } from './ui'

const LABEL = { idle: 'Idle', listening: 'Listening', processing: 'Processing', speaking: 'Speaking', paused: 'Paused', error: 'Error' } as const
const COLOR = { idle: 'bg-dust', listening: 'bg-coral', processing: 'bg-sky', speaking: 'bg-leaf', paused: 'bg-yellow', error: 'bg-coral' } as const
const PERM = { unknown: 'Mic: not asked yet', granted: 'Mic: allowed', denied: 'Mic: blocked' } as const

export default function VoiceDock({ muted, onToggleMute }: { muted: boolean; onToggleMute: () => void }) {
  const st = useVoiceState()
  const perm = usePermission()
  const { gate, modal } = usePrivacy()
  const [msg, setMsg] = useState('')
  const [help, setHelp] = useState(false)
  const toggleRef = useRef<() => void>(() => {})

  // Command mode: one short spoken command, matched against the allow-list.
  toggleRef.current = () => {
    if (!speechSupported()) { setMsg("Voice isn't supported in this browser. Use the buttons instead."); return }
    if (vsm.state === 'listening') { stopActive(); return }
    gate(() => {
      speech.stop()
      new Recognizer('en-IN', {
        continuous: false,
        onText: (text, _c, final) => {
          if (!final) return
          const action = parseCommand(text)
          if (action) { setMsg(`Heard “${text}” → ${action.toLowerCase().replace('_', ' ')}`); bus.emit(action) }
          else setMsg(`Didn't catch “${text}”. Try: ${COMMAND_HELP.slice(0, 5).join(', ')}…`)
        },
        onEnd: () => vsm.send('STOP'),
        onError: code => { if (code === 'not-allowed') setMsg('Microphone is blocked. Allow it in the address bar, then reload.') },
      }).start()
    })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.code === 'Space') { e.preventDefault(); toggleRef.current() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <footer className="fixed bottom-0 inset-x-0 z-40 border-t border-chalk/15 bg-board/95">
      <div className="mx-auto max-w-2xl px-4 py-2 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" aria-live="polite" className="flex items-center gap-2 text-sm">
            <span className={`size-2.5 rounded-full ${COLOR[st]}`} aria-hidden />
            {LABEL[st]} <span className="text-dust">· {PERM[perm]}</span>
          </span>
          <div className="ml-auto flex gap-2">
            <button onClick={() => toggleRef.current()} className={`${btnGhost} min-h-11 px-3 relative ${st === 'listening' ? 'rec-ring border-coral' : ''}`} aria-label="Say a command (Ctrl+Space)">
              ⌘ Command
            </button>
            <button onClick={() => speech.stop()} disabled={st !== 'speaking'} aria-label="Stop the AI voice" className={`${btnGhost} min-h-11 px-3`}>Stop</button>
            <button onClick={onToggleMute} aria-pressed={muted} className={`${btnGhost} min-h-11 px-3`}>{muted ? 'Unmute' : 'Mute'}</button>
          </div>
        </div>
        <p className="text-xs text-dust truncate">
          {msg || <>Command mode: say {COMMAND_HELP.slice(0, 4).join(', ')}… <button className="underline" onClick={() => setHelp(!help)}>{help ? 'hide' : 'all commands'}</button></>}
        </p>
        {help && <p className="text-sm">{COMMAND_HELP.join(' · ')} <span className="text-dust">(Ctrl+Space to talk, Ctrl+Enter to send)</span></p>}
      </div>
      {modal}
    </footer>
  )
}
