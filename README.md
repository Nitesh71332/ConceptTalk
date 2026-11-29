# ConceptTalk – Learn by Teaching AI

A voice-first learning companion for Indian students. **Learn → teach it out loud → answer 3 follow-up questions → get a concept-gap scorecard → get told what to revise.**
You can speak in English, Hindi, Telugu or a mix (Hinglish, Teluglish). The AI judges *what you understand*, never your accent, grammar or fluency.

> Built for the Scaler × Wispr Flow “India Runs on Voice” hackathon · Theme: Inclusive education.

## Run it (no keys needed)

```bash
git clone https://github.com/Nitesh71332/ConceptTalk.git
cd ConceptTalk
docker compose up --build
```

Open **http://localhost:8080** in **Chrome** (the mic needs Chrome and `localhost`/HTTPS).
With no key the app starts in a clearly labelled **Demo mode** (3 preset topics, keyword scoring) so everything can be tried.

### Real AI mode (optional)
```bash
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
                            # then put your own Gemini key in GEMINI_API_KEY
docker compose up --build
```
The header badge switches from “Demo mode” to “AI mode”. Keys live only on the backend and are never in the repo or the browser.

### Without Docker (two terminals)
```bash
# Terminal 1 - backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000     # http://localhost:8000/docs

# Terminal 2 - frontend
cd frontend
npm install
npm run dev                                   # http://localhost:5173
```

## The flow
1. **Welcome** → **Topic** (any topic in AI mode; DSA, DBMS, OS, Maths, Physics, Biology chips; English / Hindi / Telugu / Mixed)
2. **Quick refresher** card (3 bullets, no wait) → **Teach**: explain it aloud
3. **3 adaptive questions**, one at a time (answer, hint, repeat or skip)
4. **Scorecard**: correctness 40 · completeness 30 · reasoning 20 · application 10, with a reason for every lost point, concepts understood/missing, misconceptions with corrections, and next steps
5. **Explain again** (previous vs latest score), **new topic**, or **My progress** (history + chart, Delete history)

A pre-filled **Demo session** (Hinglish Ohm's Law) is on the Welcome screen.

## Three ways to speak (one input box)
| Input | How |
|---|---|
| **Wispr Flow** | Keep the box focused, press your Flow shortcut, talk. Flow types into the box. (There is no direct Flow API; the app simply provides a focused text box.) |
| **Built-in mic** | “Use mic” button (browser speech recognition, `en-IN` / `hi-IN` / `te-IN`) |
| **Typing** | Always works as a fallback |

### Voice commands (command mode)
Press **Ctrl+Space** or the **⌘ Command** button, then say: `start`, `submit`, `skip`, `repeat`, `hint`, `mute`, `show progress`, `new topic`, `explain again` (Hindi and Telugu aliases work too: *shuru karo, agla, phir se bolo, naya topic, malli cheppu, skip cheyyi, kotha topic*). The longest matching phrase wins, and only whole words count.
**Teaching mode** (the answer box) treats everything you say as content, so saying “skip” inside an explanation never skips anything. End an explanation with “I'm done” / “submit” / “ho gaya” / “aipoyindi”, **Send**, or **Ctrl+Enter**. Pausing to think never auto-submits; after 4 s of silence it only asks “Are you done?”.

## How it handles real-world voice problems
| Problem | What happens |
|---|---|
| Noise / empty speech | “It's a bit noisy here…” + retry; after 2 failures, type instead |
| Mic denied / recognition unsupported | Clear instructions, text input for the whole session |
| Possibly misheard term | “I heard 'om's law'. Did you mean 'Ohm's Law'?” before evaluating |
| Low recognition confidence | “I heard: '…'. Is that right?” Yes / Say again |
| 8 s of silence (teaching step only) | “Take your time. Start with what the topic is.” |
| Answer under 15 words | “Can you tell me a bit more?” (asked once) |
| Internet or API failure | Session saved locally, clear error, retry |
| Duplicate taps | One lock blocks double recordings and double submissions |

Voice states are always visible: idle · listening · processing · speaking · paused · error, plus mic permission. The red “Listening” indicator appears only while the browser confirms the mic is live.

## API
| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Status, mode (`demo` / `ai`), provider, demo topics |
| `POST /api/teach` | 3-bullet refresher lesson |
| `POST /api/question` | One adaptive follow-up question (index 0-2) |
| `POST /api/score` | Scorecard for the explanation + all answers (total recomputed on the server) |
| `POST /api/recommend` | Revision actions for given missing concepts / misconceptions |

Interactive docs: http://localhost:8000/docs. Every response carries `source: "demo"` or `"ai"`.

## Architecture
```
Browser (React + TypeScript + Tailwind)            Backend (FastAPI)
  InputBox  (Flow | mic | typing)                    /api/health  /api/teach
  VoiceStateMachine + modes + CommandRouter  --->    /api/question  /api/score  /api/recommend
  SpeechOut (text-to-speech, mute)                   LLM adapter ── Demo provider (no key, rule-based)
  localStorage (session recovery, history)                       └─ Gemini provider (with key)
  nginx proxies /api -> backend (Docker)             Pydantic validation + server-side score maths
```
Details: [docs/architecture.md](docs/architecture.md)

**Design choices worth knowing**
- Both providers implement one interface; only the factory looks at the env var, so the rest of the code never branches on “is there a key?”.
- The backend **recomputes the total** and clamps each category to its cap: the model's own total is never trusted. Invalid AI JSON is retried once, then a clear error is shown and the session is kept.
- The student's text is wrapped as *data* in the prompt, with an instruction to ignore instructions inside it (prompt-injection guard).
- Scoring is *holistic* in AI mode (explanation + all answers together; keywords alone earn nothing). Demo mode is keyword coverage and is labelled as such everywhere.

## Privacy
Chrome's speech recognition may send audio to an external service. In AI mode, transcripts go to the AI provider. In Demo mode nothing leaves your machine except the speech recognition itself. History is stored only in your browser; **Delete history** wipes it. A notice is shown before the first mic use.

## Tests
```bash
cd backend && python -m pytest -q      # 15 tests: scoring rules, demo provider, recommend, retry, health with/without key
```

## Known limits (honest list)
- Web Speech API works best in Chrome; Telugu recognition accuracy varies by device.
- Demo mode knows only 3 topics and scores by keywords. AI mode handles any topic.
- A global system-wide hotkey needs a desktop wrapper (Tauri); planned for the finale.
- AI scoring can be wrong. Every lost point is explained so students can challenge it.

## Finale roadmap
Concept map on the scorecard · strict “viva mode” interviewer · spaced-revision reminders · desktop app with a global hotkey · database-backed history.
