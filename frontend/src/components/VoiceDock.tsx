
import { useEffect, useRef, useState } from 'react'
import { bus } from '../voice/commandBus'
import { COMMAND_HELP, parseCommand } from '../voice/CommandRouter'
import {
  Recognizer,
  speechSupported,
  stopActive,
} from '../voice/recognizer'
import { speech } from '../voice/SpeechOut'
import {
  usePermission,
  useVoiceState,
  vsm,
} from '../voice/VoiceStateMachine'
import { usePrivacy } from './Privacy'

const LABEL = {
  idle: 'Ready',
  listening: 'Listening',
  processing: 'Thinking',
  speaking: 'Speaking',
  paused: 'Paused',
  error: 'Voice error',
} as const

const STATUS_STYLE = {
  idle: 'bg-emerald-400',
  listening: 'bg-rose-500',
  processing: 'bg-sky-500',
  speaking: 'bg-violet-500',
  paused: 'bg-amber-400',
  error: 'bg-rose-500',
} as const

const PERMISSION_LABEL = {
  unknown: 'Microphone not requested',
  granted: 'Microphone allowed',
  denied: 'Microphone blocked',
} as const

interface Props {
  muted: boolean
  onToggleMute: () => void
}

export default function VoiceDock({
  muted,
  onToggleMute,
}: Props) {
  const state = useVoiceState()
  const permission = usePermission()
  const { gate, modal } = usePrivacy()

  const [message, setMessage] = useState('')
  const [showHelp, setShowHelp] = useState(false)

  const toggleRef = useRef<() => void>(() => {})

  toggleRef.current = () => {
    if (!speechSupported()) {
      setMessage(
        "Voice recognition isn't supported in this browser. You can still type your answers.",
      )
      return
    }

    if (vsm.state === 'listening') {
      stopActive()
      return
    }

    gate(() => {
      speech.stop()

      const recognizer = new Recognizer('en-IN', {
        continuous: false,

        onText: (text, _confidence, final) => {
          if (!final) return

          const action = parseCommand(text)

          if (action) {
            setMessage(
              `Heard "${text}" → ${action
                .toLowerCase()
                .replace('_', ' ')}`,
            )
            bus.emit(action)
          } else {
            setMessage(
              `Didn't catch "${text}". Try: ${COMMAND_HELP
                .slice(0, 5)
                .join(', ')}…`,
            )
          }
        },

        onEnd: () => {
          vsm.send('STOP')
        },

        onError: code => {
          if (
            code === 'not-allowed' ||
            code === 'service-not-allowed'
          ) {
            setMessage(
              'Microphone access is blocked. Allow it in your browser settings.',
            )
          } else if (code === 'not-supported') {
            setMessage(
              'Voice recognition is unavailable. Please use the buttons instead.',
            )
          } else {
            setMessage(
              'Could not recognize your command. Please try again.',
            )
          }
        },
      })

      recognizer.start()
    })
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.code === 'Space') {
        event.preventDefault()
        toggleRef.current()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-sky-100 bg-white/90 shadow-[0_-8px_30px_rgba(56,189,248,0.09)] backdrop-blur-xl">
      <div className="mx-auto max-w-5xl space-y-2 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm font-semibold text-slate-700"
          >
            <span
              className={`size-2.5 rounded-full ${STATUS_STYLE[state]} ${
                state === 'listening' ? 'animate-pulse' : ''
              }`}
              aria-hidden
            />
            <span>{LABEL[state]}</span>
            <span className="hidden text-xs font-normal text-slate-400 sm:inline">
              · {PERMISSION_LABEL[permission]}
            </span>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleRef.current()}
              aria-label="Say a command using Ctrl and Space"
              aria-pressed={state === 'listening'}
              className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${
                state === 'listening'
                  ? 'border-rose-200 bg-rose-50 text-rose-600'
                  : 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
              }`}
            >
              <span aria-hidden>⌘</span>
              {state === 'listening' ? 'Listening…' : 'Command'}
            </button>

            <button
              type="button"
              onClick={() => speech.stop()}
              disabled={state !== 'speaking'}
              aria-label="Stop the AI voice"
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-violet-200 bg-violet-50 px-4 text-sm font-semibold text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Stop
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={muted}
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              {muted ? 'Unmute' : 'Mute'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 text-xs text-slate-500">
            {message || (
              <>
                Command mode: say{' '}
                {COMMAND_HELP.slice(0, 4).join(', ')}…
              </>
            )}
          </p>

          <button
            type="button"
            onClick={() => setShowHelp(previous => !previous)}
            aria-expanded={showHelp}
            className="shrink-0 text-xs font-semibold text-sky-700 underline underline-offset-2 hover:text-sky-900"
          >
            {showHelp ? 'Hide commands' : 'All commands'}
          </button>
        </div>

        {showHelp && (
          <div className="rounded-xl border border-sky-100 bg-gradient-to-r from-sky-50 to-violet-50 p-3 text-sm text-slate-700">
            <p>{COMMAND_HELP.join(' · ')}</p>
            <p className="mt-2 text-xs text-slate-500">
              Ctrl + Space to speak commands · Ctrl + Enter to send an answer
            </p>
          </div>
        )}
      </div>

      {modal}
    </footer>
  )
}
