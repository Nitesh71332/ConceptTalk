import type { QA, Scorecard } from './types'

/** Pre-filled Hinglish Ohm's Law session. Clearly labelled Demo everywhere it is shown. */
export const SAMPLE_EXPLANATION =
  "Ohm's law kehta hai ki V = IR. Matlab voltage badhane se current bhi badhta hai, jab resistance same ho. " +
  'Resistance ek tarah ki rukawat hai.'

export const SAMPLE_QA: QA[] = [
  { question: 'Voltage same rakho aur resistance double kar do, to current ka kya hoga?',
    answer: 'Current aadha ho jayega kyunki resistance zyada hai aur current kam hota hai.', skipped: false },
  { question: '10 V ki battery 5 ohm ke resistor se judi hai. Current kitna hoga?',
    answer: 'I = V / R, to 10 divide 5, yaani 2 amp.', skipped: false },
  { question: "Ohm's Law kab sahi lagta hai? Temperature badalne par kya hota hai?", answer: '', skipped: true },
]

export const SAMPLE_SCORECARD: Scorecard = {
  topic: "Ohm's Law (Hinglish)", score: 72,
  category_scores: { correctness: 30, completeness: 20, reasoning: 14, application: 8 },
  covered_concepts: ['Formula V = I × R', 'Current is directly proportional to voltage',
    'Current is inversely proportional to resistance', 'Resistance opposes the flow of current', 'Worked example or real device'],
  missing_concepts: ['Resistance stays constant (same temperature)'],
  misconceptions: [],
  lost_points_reasons: [
    'Correctness: 10 points lost (missing: temperature condition for Ohm\'s Law).',
    'Completeness: 10 points lost (constant temperature not covered).',
    "Reasoning: 6 points lost (didn't explain why resistance changes with temperature).",
    'Application: 2 points lost (only one worked example).',
  ],
  reasoning_quality: 'Okay',
  recommendations: [
    "Samjho ki Ohm's Law tab sahi hai jab temperature constant ho.",
    'Ek aur numerical solve karo, is baar resistance badal kar.',
  ],
  source: 'demo',
}
