/** Likely speech-recognition mistakes for technical terms. We ASK before changing anything. */
interface Rule { re: RegExp; term: string }
export interface Fix extends Rule { heard: string }

const RULES: Rule[] = [
  { re: /\b(om'?s|home'?s|oam'?s) law\b/i, term: "Ohm's Law" },
  { re: /\bbinary (surge|source|such|searches)\b/i, term: 'binary search' },
  { re: /\bnormal (ization|isation)\b/i, term: 'normalization' },
  { re: /\b(o|oh) of (lock|lug) ?n\b/i, term: 'O(log n)' },
]

export function findTermFix(text: string): Fix | null {
  for (const r of RULES) {
    const m = text.match(r.re)
    if (m) return { ...r, heard: m[0] }
  }
  return null
}
export const applyFix = (text: string, f: Fix) => text.replace(f.re, f.term)
