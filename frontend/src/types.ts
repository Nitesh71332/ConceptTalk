
export type Lang =
  | 'English'
  | 'Hindi'
  | 'Telugu'
  | 'Mixed'
  | 'Hinglish'
  | 'Teluglish'

export type Level = 'Beginner' | 'Intermediate' | 'Advanced'
export type Source = 'demo' | 'ai'

export type Screen =
  | 'welcome'
  | 'topic'
  | 'refresher'
  | 'teach'
  | 'questions'
  | 'scorecard'
  | 'progress'

export type Focus =
  | 'concept'
  | 'reasoning'
  | 'application'
  | 'misconception'

export type Quality = 'Weak' | 'Okay' | 'Strong'

export interface Lesson {
  topic: string
  bullets: string[]
  example: string
  summary: string
  source: Source
}

export interface QA {
  question: string
  answer: string
  skipped: boolean
}

export interface Question {
  index: number
  question: string
  hint: string
  focus: Focus
  source: Source
}

export interface CategoryScores {
  correctness: number
  completeness: number
  reasoning: number
  application: number
}

export interface Misconception {
  wrong: string
  correction: string
}

export interface Scorecard {
  topic: string
  score: number
  category_scores: CategoryScores
  covered_concepts: string[]
  missing_concepts: string[]
  misconceptions: Misconception[]
  lost_points_reasons: string[]
  reasoning_quality: Quality
  recommendations: string[]
  source: Source
}

export interface Recommendations {
  topic: string
  recommendations: string[]
  source: Source
}

export interface Health {
  status: string
  mode: Source
  provider: string
  demo_topics: string[]
  message: string
}

export interface ExplanationEvaluation {
  topic: string
  status: 'ready' | 'needs_improvement'
  understanding_level: Quality
  covered_concepts: string[]
  missing_concepts: string[]
  misconceptions: Misconception[]
  feedback: string
  correction: string
  example: string
  next_step: string
  attempt_number: number
  attempts_remaining: number
  source: Source
}

/* Conversation API */

export type ConversationRole = 'student' | 'tutor'
export type ConversationStage = 'explanation' | 'assessment' | 'done'

export interface ConversationMessage {
  role: ConversationRole
  content: string
}

export interface ConversationRequest {
  topic: string
  level: Level
  language: Lang
  stage: 'explanation' | 'assessment'
  explanation_attempt: number
  previous_feedback: string[]
  explanation: string
  focus_concepts: string[]
  history: ConversationMessage[]
  message: string
  is_final: boolean
}

export interface ConversationResponse {
  reply: string
  turn_count: number
  should_continue: boolean
  stage: ConversationStage
  explanation_attempt: number
  evaluation?: ExplanationEvaluation | null
  explanation: string
  learning_observations: string[]
  concepts_to_explore: string[]
  covered_concepts: string[]
  question_number: number
  max_questions: number
  done: boolean
  hint: string
  scorecard: Scorecard | null
  source: Source
}

/* Session and progress */

export interface Session {
  screen: Screen
  resume: Screen | null
  topic: string
  level: Level
  language: Lang

  lesson: Lesson | null
  draft: string
  explanation: string
  qa: QA[]
  question: Question | null

  scorecard: Scorecard | null
  prevScore: number | null
  isSample: boolean

  conversation: ConversationMessage[]
  conversationTurn: number
  conversationFinished: boolean

  conversationStage: 'explanation' | 'assessment'
  explanationAttempt: number
  previousFeedback: string[]
  focusConcepts: string[]
  learningObservations: string[]
  conceptsToExplore: string[]
  coveredConcepts: string[]
  questionNumber: number
  currentHint: string
  confidence: number | null
}

export interface HistoryEntry {
  id: string
  topic: string
  score: number
  date: string
  source: Source
  confidence?: number | null
}
