import { useRef, useState } from 'react'
import { btnGhost, btnPrimary } from './ui'

const KEY = 'ct.privacy'

function PrivacyModal({ onAccept, onCancel }: { onAccept: () => void; onCancel: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="priv-h" className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
      <div className="max-w-md rounded-xl border border-chalk/25 bg-board p-6 space-y-3">
        <h2 id="priv-h" className="text-2xl">Before you use the microphone</h2>
        <ul className="list-disc pl-5 space-y-1 text-dust">
          <li>The mic listens only while the red “Listening” indicator is showing.</li>
          <li>Your browser’s speech recognition (Chrome) may send your audio to an external service to turn it into text.</li>
          <li>In AI mode, your transcript is sent to the AI provider to generate questions and your scorecard. In Demo mode nothing is sent anywhere.</li>
          <li>Your sessions stay in this browser. “Delete history” on the Progress page removes them.</li>
        </ul>
        <div className="flex gap-3 pt-2">
          <button className={btnPrimary} onClick={onAccept}>I understand, continue</button>
          <button className={btnGhost} onClick={onCancel}>Not now</button>
        </div>
      </div>
    </div>
  )
}

/** gate(fn) runs fn straight away once the student has seen the notice; otherwise shows it first. */
export function usePrivacy() {
  const [open, setOpen] = useState(false)
  const pending = useRef<(() => void) | null>(null)
  const gate = (fn: () => void) => {
    if (localStorage.getItem(KEY)) return fn()
    pending.current = fn
    setOpen(true)
  }
  const modal = open ? (
    <PrivacyModal
      onAccept={() => { localStorage.setItem(KEY, '1'); setOpen(false); pending.current?.(); pending.current = null }}
      onCancel={() => { setOpen(false); pending.current = null }}
    />
  ) : null
  return { gate, modal }
}
