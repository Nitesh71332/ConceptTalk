import type { HistoryEntry, Session } from './types'

const S = 'ct.session', H = 'ct.history'

export const initialSession: Session = {
  screen: 'welcome', resume: null, topic: '', level: 'Beginner', language: 'Mixed',
  lesson: null, draft: '', explanation: '', qa: [], question: null,
  scorecard: null, prevScore: null, isSample: false,
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch { return fallback }
}

export const loadSession = (): Session => read(S, initialSession)
export const saveSession = (s: Session) => { try { localStorage.setItem(S, JSON.stringify(s)) } catch { /* storage full or blocked */ } }
export function loadHistory(): HistoryEntry[] {
  try { const j = JSON.parse(localStorage.getItem(H) || '[]'); return Array.isArray(j) ? j : [] } catch { return [] }
}
export const saveHistory = (h: HistoryEntry[]) => { try { localStorage.setItem(H, JSON.stringify(h)) } catch { /* ignore */ } }
export const clearAll = () => { localStorage.removeItem(S); localStorage.removeItem(H) }
