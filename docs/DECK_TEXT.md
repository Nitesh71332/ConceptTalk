# Pitch deck text (paste into Google Slides / Canva, then Export → PDF)
Keep every point as real text on the slide (no screenshots of text). 5 to 7 slides is enough.

## Slide 1 – ConceptTalk: Learn by Teaching AI
Voice-first learning for India. Teach a topic out loud, find out what you really understand.
Theme: Inclusive education · Built for Scaler × Wispr Flow, India Runs on Voice

## Slide 2 – Problem and solution
**Problem:** Students across India memorise definitions and formulas. They feel ready after reading or watching a lesson, then freeze in vivas, interviews and surprise questions because they cannot explain concepts in their own words. Tutors and mock vivas are scarce, especially in tier-2 and tier-3 cities, and many students think in Hinglish or Teluglish, not formal English.
**Solution:** ConceptTalk is a voice-first “learn by teaching” loop: a 10-second refresher, the student teaches the topic aloud, an AI classmate asks 3 adaptive questions, and a scorecard shows what was understood, what is missing, and what to revise next. It scores concepts only, never accent, grammar or fluency.

## Slide 3 – How it works (demo flow)
1. Pick a topic and language (English, Hindi, Telugu, Mixed)
2. Teach it by voice: Wispr Flow, the built-in mic, or typing, all into one box
3. 3 follow-up questions, one at a time (hint, repeat, skip)
4. Scorecard: correctness 40, completeness 30, reasoning 20, application 10, every lost point explained
5. Explain again and watch the score improve; progress is saved on the device
Everything can also be driven by voice commands (start, skip, repeat, hint, submit, show progress).

## Slide 4 – Who it is for
High-school students, college undergraduates and competitive-exam aspirants (JEE, NEET, placements, vivas). India has crores of students in this group. First focus: tier-2 and tier-3 cities, where tutor access is lowest.
Pilot: 100 to 200 students from a few schools and colleges. Success targets: 70% complete 2 or more sessions, and an average +15 points (out of 100) on repeated topics.

## Slide 5 – What it depends on (and what happens if it fails or gets costly)
- **Browser speech recognition (Chrome):** free. Audio may be processed by the browser vendor. If it fails or is unavailable: Wispr Flow dictation or typing into the same box.
- **Browser text-to-speech:** free. Every spoken line is also shown as text; mute at any time.
- **LLM (Gemini via an adapter):** the main cost. If it becomes costly: switch to a cheaper or free-tier model through one adapter, limit sessions per day, cache refreshers. If it stops: labelled Demo mode keeps working.
- **Wispr Flow:** optional input method (it types into our box; no direct API). The app works without it.
- **Docker + FastAPI + React:** open-source, no licence cost.
Privacy: history stays in the browser, deletable in one tap; no accounts, no stored keys; a notice appears before the mic is first used.

## Slide 6 – Launch plan
1. **Weeks 1 to 2:** pilot with 100 to 200 students through 3 to 5 colleges and coaching groups; teachers and campus clubs as early partners.
2. **Weeks 3 to 6:** measure completion, score gain and confidence survey; teachers review a sample of AI scores; fix weak spots (languages, topics).
3. **Months 2 to 6:** grow through WhatsApp study groups, college placement cells and student ambassadors; add viva mode and more languages.
4. **Later:** desktop app with a global hotkey, teacher dashboards, and institution plans.

## Slide 7 – Risks and next steps
**Main risk:** the AI may misjudge accents, mixed languages or technical terms. Mitigation: show what was heard and confirm unclear terms, score concepts only, explain every lost point, retry, and teacher review of sampled scores.
**Finale plan:** concept map on the scorecard, strict viva mode, spaced-revision reminders, desktop global hotkey.
Links: GitHub repo · YouTube demo
