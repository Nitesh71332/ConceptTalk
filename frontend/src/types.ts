export type Lang = 'English' | 'Hindi' | 'Telugu' | 'Mixed'
export type Level = 'Beginner' | 'Intermediate' | 'Advanced'
export type Source = 'demo' | 'ai'
export type Screen = 'welcome' | 'topic' | 'refresher' | 'teach' | 'questions' | 'scorecard' | 'progress'

export interface Lesson { topic: string; bullets: string[]; example: string; summary: string; source: Source }
export interface QA { question: string; answer: string; skipped: boolean }
export interface Question {
  index: number; question: string; hint: string
  focus: 'concept' | 'reasoning' | 'application' | 'misconception'; source: Source
}
export interface CategoryScores { correctness: number; completeness: number; reasoning: number; application: number }
export interface Scorecard {
  topic: string; score: number; category_scores: CategoryScores
  covered_concepts: string[]; missing_concepts: string[]
  misconceptions: { wrong: string; correction: string }[]
  lost_points_reasons: string[]; reasoning_quality: 'Weak' | 'Okay' | 'Strong'
  recommendations: string[]; source: Source
}
export interface Recommendations { topic: string; recommendations: string[]; source: Source }
export interface Health { status: string; mode: Source; provider: string; demo_topics: string[]; message: string }

export interface Session {
  screen: Screen; resume: Screen | null; topic: string; level: Level; language: Lang
  lesson: Lesson | null; draft: string; explanation: string
  qa: QA[]; question: Question | null
  scorecard: Scorecard | null; prevScore: number | null; isSample: boolean
}
export interface HistoryEntry { id: string; topic: string; score: number; date: string; source: Source }
