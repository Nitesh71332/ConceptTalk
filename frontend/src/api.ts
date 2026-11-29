import type { Health, Lang, Lesson, Level, Question, QA, Recommendations, Scorecard } from './types'

export class ApiError extends Error {}

async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/${path}`, body === undefined ? undefined : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Connection lost. Your session is saved - check your internet and try again.')
  }
  if (!res.ok) {
    let detail = 'Something went wrong. Please try again.'
    try {
      const j = await res.json()
      if (typeof j.detail === 'string') detail = j.detail
    } catch { /* keep default */ }
    throw new ApiError(detail)
  }
  return res.json() as Promise<T>
}

const isNum = (x: unknown) => typeof x === 'number' && Number.isFinite(x)
const isStr = (x: unknown) => typeof x === 'string' && x.trim().length > 0
const bad = (what: string) => new ApiError(`The ${what} came back in an unexpected shape. Please try again.`)

function checkLesson(l: Lesson): Lesson {
  if (!l || !isStr(l.topic) || !Array.isArray(l.bullets) || !l.bullets.length || !l.bullets.every(isStr)) throw bad('lesson')
  return l
}
function checkQuestion(q: Question): Question {
  if (!q || !isStr(q.question) || !isNum(q.index)) throw bad('question')
  return q
}
function checkScorecard(s: Scorecard): Scorecard {
  const c = s?.category_scores
  if (!c || !isNum(s.score) || ![c.correctness, c.completeness, c.reasoning, c.application].every(isNum)
      || !Array.isArray(s.covered_concepts) || !Array.isArray(s.missing_concepts)
      || !Array.isArray(s.recommendations)) throw new ApiError('The scorecard came back in an unexpected shape. Please try again.')
  return s
}

export const api = {
  health: () => call<Health>('health'),
  teach: async (b: { topic: string; level: Level; language: Lang }) => checkLesson(await call<Lesson>('teach', b)),
  question: async (b: { topic: string; level: Level; language: Lang; explanation: string; history: QA[]; index: number }) =>
    checkQuestion(await call<Question>('question', b)),
  score: async (b: { topic: string; language: Lang; explanation: string; qa: QA[] }) =>
    checkScorecard(await call<Scorecard>('score', b)),
  recommend: (b: { topic: string; language: Lang; missing_concepts: string[]; misconceptions: { wrong: string; correction: string }[] }) =>
    call<Recommendations>('recommend', b),
}
