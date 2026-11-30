# ConceptTalk – Pitch Deck

**Learn by Teaching AI**

*Voice-first learning that helps students understand concepts by explaining them.*

**Hackathon:** Scaler × Wispr Flow – India Runs on Voice
**Theme:** Inclusive Education

---

## Slide 1 – ConceptTalk: Learn by Teaching AI

**Don't just memorize. Teach it. Understand it.**

A voice-first AI learning companion that helps students discover what they truly understand by teaching concepts to an AI classmate.

- Explain concepts in your own words.
- Learn through adaptive questions.
- Identify knowledge gaps and misconceptions.
- Improve through personalized feedback.

**Built for multilingual learners across India.**

---

## Slide 2 – The Problem and Our Solution

### The Problem

Students often memorize definitions, formulas and explanations without developing the ability to explain concepts independently.

They may understand a lesson while watching it, but struggle when asked unexpected questions in:

- College vivas and practical examinations.
- Placement interviews.
- Competitive examination preparation.
- Classroom discussions.

Access to individual tutoring and regular mock-viva practice is also limited for many students.

Language can create another barrier. Many students naturally think and communicate using Hindi, Telugu, Hinglish or Teluglish rather than formal English.

### Our Solution

ConceptTalk turns learning into an interactive teaching experience.

Instead of simply consuming information, students teach a topic to an AI classmate.

The AI evaluates their explanation, asks follow-up questions, identifies knowledge gaps and provides a learning scorecard.

**The goal: measure understanding of concepts, not speaking style.**

---

## Slide 3 – How ConceptTalk Works

### A simple learning loop

**1. Choose**

Select a topic and preferred language.

**2. Refresh**

Review a short introductory refresher.

**3. Teach**

Explain the topic using:

- Browser microphone.
- Wispr Flow dictation.
- Manual typing.

**4. Interact**

The AI evaluates the explanation and asks three follow-up questions, one at a time.

Students can request hints, repeat questions or skip an answer.

**5. Improve**

Receive a scorecard with:

| Evaluation Category | Weight |
|---|---:|
| Correctness | 40 |
| Completeness | 30 |
| Reasoning | 20 |
| Application | 10 |
| **Total** | **100** |

The scorecard highlights covered concepts, missing concepts, possible misconceptions and revision recommendations.

**6. Repeat**

Explain the topic again and use the feedback to improve.

---

## Slide 4 – Target Users and Initial Pilot

### Who are we building for?

- High-school students.
- College undergraduates.
- Competitive-exam aspirants.
- Students preparing for placements, interviews and vivas.

### Initial focus

Students in tier-2 and tier-3 cities who need accessible opportunities to practise explaining concepts.

### Proposed pilot

- Recruit 100–200 students through 3–5 colleges, schools or coaching groups.
- Test learning sessions across selected academic topics.
- Collect student feedback and teacher reviews.
- Measure completion, confidence and repeated-topic performance.

### Proposed success targets

- At least 70% of pilot participants complete two or more learning sessions.
- Aim for an average improvement of 15 points on repeated topics.

*These are proposed pilot targets, not measured outcomes.*

---

## Slide 5 – Technology, Dependencies and Sustainability

### Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Python, FastAPI |
| AI | Google Gemini |
| Demo evaluation | Rule-based keyword matching |
| Voice input | Browser speech recognition |
| Optional dictation | Wispr Flow |
| Speech output | Browser text-to-speech |
| Deployment | Docker, Docker Compose, Nginx |

### What if a dependency fails or becomes costly?

**Browser speech recognition**

If unavailable or inaccurate, students can use Wispr Flow or type their explanations.

**Browser text-to-speech**

Tutor responses remain visible as text, with speech output as an optional enhancement.

**Gemini API**

If unavailable or expensive, the application can run in clearly labelled Demo mode without an API key. Other providers can be explored through the provider adapter.

**Wispr Flow**

Optional dictation tool. The core application does not depend on a direct Wispr Flow API.

**Infrastructure**

Docker, React, FastAPI and Nginx support reproducible deployment using open-source technologies.

### Privacy

- No account is required in the current MVP.
- Session and learning history are stored in browser localStorage.
- Gemini credentials stay on the backend.
- Microphone use requires browser permission.
- AI mode sends submitted learning content to the Gemini service.

---

## Slide 6 – Launch and Growth Plan

### Phase 1: Initial pilot – Weeks 1–2

- Recruit 100–200 students.
- Partner with 3–5 colleges, schools or coaching groups.
- Test selected topics and language combinations.
- Gather usability feedback.

### Phase 2: Evaluation – Weeks 3–6

- Measure session completion and repeated-topic score changes.
- Collect student confidence surveys.
- Ask teachers to review a sample of evaluations.
- Improve weak topics and language support.

### Phase 3: Expansion – Months 2–6

- Reach more students through college clubs and placement cells.
- Encourage peer learning and student ambassadors.
- Expand the supported topic library.
- Improve regional-language interaction.

### Longer-term opportunities

- Dedicated viva and interview practice.
- Teacher dashboards.
- Spaced-revision reminders.
- Institutional education partnerships.
- Desktop application with global voice shortcuts.

---

## Slide 7 – Risks, Differentiation and Next Steps

### Main risks

**Speech recognition and mixed-language accuracy**

Technical terms, accents and code-switching may cause recognition errors.

**AI evaluation quality**

AI-generated feedback may occasionally be incorrect or incomplete.

**API cost and availability**

Dependence on an external AI provider may affect operating costs and availability.

### Mitigation

- Show the recognized text so students can review it.
- Allow typing and optional Wispr Flow dictation.
- Use a clearly labelled Demo mode when Gemini is unavailable.
- Validate scorecard categories and recalculate the final score on the backend.
- Make evaluation limitations visible and encourage review of important feedback.

### What makes ConceptTalk different?

It changes the student's role from a passive learner to an active teacher.

The student must explain, reason, answer questions and identify what they still need to learn.

### What's next?

- Visual concept maps.
- Strict viva practice mode.
- Spaced-revision reminders.
- More Indian languages.
- Teacher and institutional tools.

**ConceptTalk – Learn it. Teach it. Understand it.**

**GitHub:** [Insert your repository URL]
**Demo:** [Insert your YouTube video URL]