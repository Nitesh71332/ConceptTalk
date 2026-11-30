
import type {
  HistoryEntry,
  Lang,
  Level,
  Screen,
  Session,
} from './types'

const SESSION_KEY = 'ct.session'
const HISTORY_KEY = 'ct.history'
const SESSION_VERSION = 3

const validScreens: Screen[] = [
  'welcome',
  'topic',
  'refresher',
  'teach',
  'questions',
  'scorecard',
  'progress',
]

const validLanguages: Lang[] = [
  'English',
  'Hindi',
  'Telugu',
  'Mixed',
  'Hinglish',
  'Teluglish',
]

const validLevels: Level[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
]

export const initialSession: Session = {
  screen: 'welcome',
  resume: null,
  topic: '',
  level: 'Beginner',
  language: 'Mixed',

  lesson: null,
  draft: '',
  explanation: '',
  qa: [],
  question: null,

  scorecard: null,
  prevScore: null,
  isSample: false,

  conversation: [],
  conversationTurn: 0,
  conversationFinished: false,

  conversationStage: 'explanation',
  explanationAttempt: 1,
  previousFeedback: [],
  focusConcepts: [],
  learningObservations: [],
  conceptsToExplore: [],
  coveredConcepts: [],
  questionNumber: 0,
  currentHint: '',
  confidence: null,
}

function isObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  )
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(item => typeof item === 'string')
  )
}

function sanitizeSession(value: unknown): Session {
  if (!isObject(value)) return { ...initialSession }

  const saved = isObject(value.session)
    ? value.session
    : value

  const screen = validScreens.includes(saved.screen as Screen)
    ? (saved.screen as Screen)
    : 'welcome'

  const level = validLevels.includes(saved.level as Level)
    ? (saved.level as Level)
    : initialSession.level

  const language = validLanguages.includes(saved.language as Lang)
    ? (saved.language as Lang)
    : initialSession.language

  const conversation = Array.isArray(saved.conversation)
    ? saved.conversation
        .filter(
          item =>
            isObject(item) &&
            (item.role === 'student' || item.role === 'tutor') &&
            typeof item.content === 'string',
        )
        .slice(-8)
        .map(item => ({
          role: item.role as 'student' | 'tutor',
          content: item.content as string,
        }))
    : []

  const qa = Array.isArray(saved.qa)
    ? saved.qa
        .filter(
          item =>
            isObject(item) &&
            typeof item.question === 'string' &&
            typeof item.answer === 'string',
        )
        .slice(0, 3)
        .map(item => ({
          question: item.question as string,
          answer: item.answer as string,
          skipped: item.skipped === true,
        }))
    : []

  const confidence =
    typeof saved.confidence === 'number' &&
    Number.isFinite(saved.confidence)
      ? Math.max(1, Math.min(5, saved.confidence))
      : null

  return {
    ...initialSession,
    ...saved,

    screen,
    resume: validScreens.includes(saved.resume as Screen)
      ? (saved.resume as Screen)
      : null,

    topic: typeof saved.topic === 'string' ? saved.topic : '',
    level,
    language,

    lesson: isObject(saved.lesson)
      ? (saved.lesson as unknown as Session['lesson'])
      : null,

    draft: typeof saved.draft === 'string' ? saved.draft : '',
    explanation:
      typeof saved.explanation === 'string'
        ? saved.explanation
        : '',

    qa,
    question: isObject(saved.question)
      ? (saved.question as unknown as Session['question'])
      : null,

    scorecard: isObject(saved.scorecard)
      ? (saved.scorecard as unknown as Session['scorecard'])
      : null,

    prevScore:
      typeof saved.prevScore === 'number'
        ? saved.prevScore
        : null,

    isSample: saved.isSample === true,

    conversation,
    conversationTurn:
      typeof saved.conversationTurn === 'number'
        ? Math.max(0, saved.conversationTurn)
        : 0,

    conversationFinished: saved.conversationFinished === true,

    conversationStage:
      saved.conversationStage === 'assessment'
        ? 'assessment'
        : 'explanation',

    explanationAttempt:
      typeof saved.explanationAttempt === 'number'
        ? Math.max(1, Math.min(3, saved.explanationAttempt))
        : 1,

    previousFeedback: isStringArray(saved.previousFeedback)
      ? saved.previousFeedback.slice(0, 2)
      : [],

    focusConcepts: isStringArray(saved.focusConcepts)
      ? saved.focusConcepts.slice(0, 10)
      : [],

    learningObservations: isStringArray(saved.learningObservations)
      ? saved.learningObservations.slice(0, 5)
      : [],

    conceptsToExplore: isStringArray(saved.conceptsToExplore)
      ? saved.conceptsToExplore.slice(0, 10)
      : [],

    coveredConcepts: isStringArray(saved.coveredConcepts)
      ? saved.coveredConcepts.slice(0, 10)
      : [],

    questionNumber:
      typeof saved.questionNumber === 'number'
        ? Math.max(0, Math.min(3, saved.questionNumber))
        : 0,

    currentHint:
      typeof saved.currentHint === 'string'
        ? saved.currentHint
        : '',

    confidence,
  }
}

export function loadSession(): Session {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return { ...initialSession }

    return sanitizeSession(JSON.parse(raw))
  } catch {
    return { ...initialSession }
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        version: SESSION_VERSION,
        session,
      }),
    )
  } catch {
    // Storage may be full or unavailable. The app remains usable.
  }
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []

    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter(
        item =>
          isObject(item) &&
          typeof item.id === 'string' &&
          typeof item.topic === 'string' &&
          typeof item.score === 'number' &&
          typeof item.date === 'string' &&
          (item.source === 'demo' || item.source === 'ai'),
      )
      .slice(0, 50) as HistoryEntry[]
  } catch {
    return []
  }
}

export function saveHistory(history: HistoryEntry[]): void {
  try {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(history.slice(0, 50)),
    )
  } catch {
    // Ignore storage errors.
  }
}

export function clearAll(): void {
  try {
    localStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(HISTORY_KEY)
  } catch {
    // Ignore storage errors.
  }
}
