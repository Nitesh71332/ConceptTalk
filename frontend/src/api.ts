
import type {
  ConversationRequest,
  ConversationResponse,
  Health,
  Lang,
  Lesson,
  Level,
  Question,
  QA,
  Recommendations,
  Scorecard,
} from './types'

export class ApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

const REQUEST_TIMEOUT = 60_000

async function call<T>(
  path: string,
  body?: unknown,
): Promise<T> {
  const controller = new AbortController()
  const timeout = window.setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT,
  )

  let response: Response

  try {
    response = await fetch(`/api/${path}`, {
      ...(body === undefined
        ? {}
        : {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }),
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(
        'The request took too long. Please try again.',
      )
    }

    throw new ApiError(
      'Connection lost. Your session is saved. Check your internet and try again.',
    )
  } finally {
    window.clearTimeout(timeout)
  }

  if (!response.ok) {
    let detail = 'Something went wrong. Please try again.'

    try {
      const data = await response.json()
      if (typeof data.detail === 'string') {
        detail = data.detail
      } else if (Array.isArray(data.detail)) {
        detail = data.detail
          .map((item: { msg?: string }) => item.msg)
          .filter(Boolean)
          .join(' ')
      }
    } catch {
      // Keep the default error.
    }

    throw new ApiError(detail)
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new ApiError(
      'The server returned an invalid response. Please try again.',
    )
  }
}

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isText)

const invalidResponse = (name: string): ApiError =>
  new ApiError(
    `The ${name} response was incomplete or invalid. Please try again.`,
  )

function validateLesson(value: Lesson): Lesson {
  if (
    !value ||
    !isText(value.topic) ||
    !isStringArray(value.bullets) ||
    value.bullets.length === 0 ||
    !isText(value.summary) ||
    !['demo', 'ai'].includes(value.source)
  ) {
    throw invalidResponse('lesson')
  }

  return value
}

function validateQuestion(value: Question): Question {
  if (
    !value ||
    !isNumber(value.index) ||
    !isText(value.question) ||
    typeof value.hint !== 'string' ||
    !['concept', 'reasoning', 'application', 'misconception'].includes(
      value.focus,
    ) ||
    !['demo', 'ai'].includes(value.source)
  ) {
    throw invalidResponse('question')
  }

  return value
}

function validateScorecard(value: Scorecard): Scorecard {
  const scores = value?.category_scores

  if (
    !value ||
    !isNumber(value.score) ||
    value.score < 0 ||
    value.score > 100 ||
    !scores ||
    ![
      scores.correctness,
      scores.completeness,
      scores.reasoning,
      scores.application,
    ].every(isNumber) ||
    !Array.isArray(value.covered_concepts) ||
    !Array.isArray(value.missing_concepts) ||
    !Array.isArray(value.misconceptions) ||
    !Array.isArray(value.lost_points_reasons) ||
    !isStringArray(value.recommendations) ||
    !['demo', 'ai'].includes(value.source)
  ) {
    throw invalidResponse('scorecard')
  }

  return value
}

function validateConversation(
  value: ConversationResponse,
): ConversationResponse {
  if (
    !value ||
    !isText(value.reply) ||
    !isNumber(value.turn_count) ||
    typeof value.should_continue !== 'boolean' ||
    !['explanation', 'assessment', 'done'].includes(value.stage) ||
    !isNumber(value.explanation_attempt) ||
    !isStringArray(value.learning_observations) ||
    !isStringArray(value.concepts_to_explore) ||
    !isStringArray(value.covered_concepts) ||
    !isNumber(value.question_number) ||
    !isNumber(value.max_questions) ||
    typeof value.done !== 'boolean' ||
    typeof value.hint !== 'string' ||
    !['demo', 'ai'].includes(value.source)
  ) {
    throw invalidResponse('conversation')
  }

  if (value.scorecard) {
    validateScorecard(value.scorecard)
  }

  return value
}

export const api = {
  health: () => call<Health>('health'),

  teach: async (body: {
    topic: string
    level: Level
    language: Lang
  }) => validateLesson(await call<Lesson>('teach', body)),

  question: async (body: {
    topic: string
    level: Level
    language: Lang
    explanation: string
    history: QA[]
    index: number
  }) =>
    validateQuestion(
      await call<Question>('question', body),
    ),

  score: async (body: {
    topic: string
    language: Lang
    explanation: string
    qa: QA[]
  }) =>
    validateScorecard(
      await call<Scorecard>('score', body),
    ),

  recommend: (body: {
    topic: string
    language: Lang
    missing_concepts: string[]
    misconceptions: {
      wrong: string
      correction: string
    }[]
  }) => call<Recommendations>('recommend', body),

  conversation: async (body: ConversationRequest) =>
    validateConversation(
      await call<ConversationResponse>('conversation', body),
    ),
}
