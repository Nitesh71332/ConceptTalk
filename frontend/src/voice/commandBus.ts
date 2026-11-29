import type { Action } from './CommandRouter'

type Fn = (a: Action) => void
const subs = new Set<Fn>()

/** Voice, buttons and keyboard all dispatch the same allow-listed actions through here. */
export const bus = {
  on(fn: Fn) { subs.add(fn); return () => { subs.delete(fn) } },
  emit(a: Action) { subs.forEach(f => f(a)) },
}
