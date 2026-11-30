
import type {
  ConversationMessage,
  ConversationResponse,
  QA,
} from './types'

export const SKIPPED_MARKER = '(skipped)'
export const MAX_QUESTIONS = 3
export const MAX_EXPLANATION_ATTEMPTS = 3
export const MAX_EXPLANATION_CHARS = 8000
export const MAX_ANSWER_CHARS = 4000

export function isSkippedAnswer(value: string): boolean {
  return value.trim() === SKIPPED_MARKER
}

/**
 * Extract the explanation and assessment answers from the conversation.
 *
 * Assessment history is expected to alternate:
 * student explanation -> tutor question -> student answer -> tutor question.
 */
export function splitConversation(
  messages: ConversationMessage[],
): {
  explanation: string
  qa: QA[]
} {
  const explanation =
    messages.find(message => message.role === 'student')?.content ?? ''

  const qa: QA[] = []

  for (let index = 1; index < messages.length; index++) {
    const question = messages[index]

    if (question.role !== 'tutor') continue

    const answer = messages[index + 1]
    const answerText =
      answer?.role === 'student' ? answer.content : ''

    qa.push({
      question: question.content,
      answer: answerText,
      skipped: isSkippedAnswer(answerText),
    })

    if (qa.length >= MAX_QUESTIONS) break
  }

  return { explanation, qa }
}

export function getStudentAnswerCount(
  messages: ConversationMessage[],
): number {
  return messages.filter(
    message =>
      message.role === 'student' &&
      !isSkippedAnswer(message.content),
  ).length
}

export function getTutorQuestionCount(
  messages: ConversationMessage[],
): number {
  return messages.filter(message => message.role === 'tutor').length
}

export function getLastTutorMessage(
  messages: ConversationMessage[],
): string {
  for (let index = messages.length - 1; index >= 0; index--) {
    if (messages[index].role === 'tutor') {
      return messages[index].content
    }
  }

  return ''
}

export function appendConversationTurn(
  current: ConversationMessage[],
  studentMessage: string,
  response: ConversationResponse,
): ConversationMessage[] {
  const updated: ConversationMessage[] = [
    ...current,
    { role: 'student', content: studentMessage },
    { role: 'tutor', content: response.reply },
  ]

  return updated.slice(-8)
}

export function createAssessmentHistory(
  messages: ConversationMessage[],
): ConversationMessage[] {
  // The server expects the original explanation followed by complete
  // student/tutor pairs, ending with the question currently being answered.
  return messages.slice(0, 6)
}

export function getQuestionProgress(
  response: ConversationResponse | null,
): { current: number; total: number } {
  return {
    current: Math.min(
      MAX_QUESTIONS,
      Math.max(0, response?.question_number ?? 0),
    ),
    total: response?.max_questions ?? MAX_QUESTIONS,
  }
}
