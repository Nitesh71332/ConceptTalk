import { useSyncExternalStore } from 'react'

export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking' | 'paused' | 'error'
export type VoiceEvent = 'LISTEN' | 'STOP' | 'PAUSE' | 'PROCESS' | 'SPEAK' | 'DONE' | 'FAIL' | 'RESET'
export type Permission = 'unknown' | 'granted' | 'denied'

/** Explicit transitions: impossible states (e.g. listening while the AI speaks) cannot happen. */
const T: Record<VoiceState, Partial<Record<VoiceEvent, VoiceState>>> = {
  idle: { LISTEN: 'listening', PROCESS: 'processing', SPEAK: 'speaking', FAIL: 'error' },
  listening: { STOP: 'idle', PAUSE: 'paused', PROCESS: 'processing', SPEAK: 'speaking', FAIL: 'error' },
  processing: { DONE: 'idle', STOP: 'idle', SPEAK: 'speaking', FAIL: 'error' },
  speaking: { DONE: 'idle', STOP: 'idle', FAIL: 'error' },
  paused: { LISTEN: 'listening', STOP: 'idle', PROCESS: 'processing', SPEAK: 'speaking', FAIL: 'error' },
  error: { RESET: 'idle', LISTEN: 'listening', PROCESS: 'processing', SPEAK: 'speaking', DONE: 'idle' },
}

class Machine {
  state: VoiceState = 'idle'
  permission: Permission = 'unknown'
  private subs = new Set<() => void>()

  send(e: VoiceEvent) {
    const next = T[this.state][e]
    if (next && next !== this.state) { this.state = next; this.emit() }
  }
  setPermission(p: Permission) { if (p !== this.permission) { this.permission = p; this.emit() } }
  subscribe = (fn: () => void) => { this.subs.add(fn); return () => { this.subs.delete(fn) } }
  private emit() { this.subs.forEach(f => f()) }
}

export const vsm = new Machine()
export const useVoiceState = () => useSyncExternalStore(vsm.subscribe, () => vsm.state)
export const usePermission = () => useSyncExternalStore(vsm.subscribe, () => vsm.permission)
