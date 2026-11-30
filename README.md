# ConceptTalk – Learn by Teaching AI

**Learn it. Teach it. Understand it.**

ConceptTalk is a voice-first AI learning companion designed to help students understand concepts through active learning. Instead of simply reading explanations, students teach a topic to an AI tutor, answer adaptive follow-up questions, and receive feedback highlighting their strengths, misconceptions, and knowledge gaps.

Students can communicate in English, Hindi, Telugu, and mixed languages such as Hinglish and Teluglish.

> Built for the Scaler × Wispr Flow – India Runs on Voice Hackathon
> Theme: Inclusive Education

---

## 1. Features

- **Learn by Teaching:** Students explain concepts in their own words to an AI tutor.
- **Voice-first interaction:** Speak using the browser microphone or use text input.
- **Multilingual support:** English, Hindi, Telugu, Hinglish, and Teluglish.
- **Adaptive follow-up questions:** The tutor asks questions based on the student's explanation and previous answers.
- **Misconception detection:** Identifies possible conceptual misunderstandings and provides corrections.
- **Concept-gap analysis:** Highlights concepts understood and concepts requiring revision.
- **Learning scorecard:** Evaluates correctness, completeness, reasoning, and application.
- **Revision recommendations:** Provides actionable suggestions for improving understanding.
- **Progress tracking:** View learning history and previous performance.
- **Demo mode:** Explore the application without an API key.
- **Gemini AI mode:** Use Google's Gemini model for AI-powered conversations and evaluation.

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS, Tailwind CSS |
| Backend | Python, FastAPI |
| Validation | Pydantic |
| AI Provider | Google Gemini |
| Demo Evaluation | Rule-based keyword matching |
| Voice Input | Browser Web Speech API |
| Speech Output | Browser Text-to-Speech |
| Deployment | Docker, Docker Compose, Nginx |
| Testing | Pytest |

## 3. Run the Application

### Requirements

- Docker Desktop with Docker Compose
- Google Chrome or another supported browser
- Internet connection for building Docker images

### Run using Docker (Recommended)

Clone the repository:

```bash
git clone https://github.com/Nitesh71332/ConceptTalk.git
cd ConceptTalk
```

Start the application:

```bash
docker compose up --build
```

Open the application:

**Frontend:** http://localhost:8080

**Backend API:** http://localhost:8000

**Interactive API documentation:** http://localhost:8000/docs

No API key is required to run the application in Demo mode.

To stop the application:

```bash
docker compose down
```

## 4. Demo Mode and AI Mode

ConceptTalk supports two provider modes.

### Demo Mode

The application automatically starts in Demo mode when no `GEMINI_API_KEY` is configured and `LLM_PROVIDER` is set to `auto`.

Demo mode:

- Works without an API key.
- Uses three preset topics: Binary Search, Ohm's Law, and DBMS Normalization.
- Uses rule-based keyword matching for concept coverage and misconception detection.
- Provides preset explanations, questions, hints, and revision recommendations.
- Clearly labels its responses as Demo mode.

**Note:** Demo mode is intended to demonstrate the complete learning workflow. Its keyword-based evaluation is not equivalent to semantic AI reasoning.

### Gemini AI Mode (Optional)

To enable Gemini AI mode:

Create your environment file:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**macOS/Linux:**

```bash
cp .env.example .env
```

Add your Gemini API key to `.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
LLM_PROVIDER=auto
```

Restart the application:

```bash
docker compose up --build
```

When a valid key is configured, the backend selects the Gemini provider in `auto` mode.

The API key remains on the backend and must never be committed to GitHub or exposed in frontend code.

## 5. Learning Workflow

1. **Welcome:** Start the learning experience or explore a demo session.
2. **Choose a Topic:** Select a topic and preferred language.
3. **Quick Refresher:** Review a short introduction to the selected topic.
4. **Teach the AI:** Explain the concept in your own words using voice or text.
5. **Explanation Evaluation:** Receive feedback about covered concepts, missing concepts, and possible misconceptions.
6. **Adaptive Assessment:** Answer three follow-up questions, one at a time. Questions can be answered, skipped, or explored with hints.
7. **Learning Scorecard:** Receive an evaluation with category-wise scores, explanations for lost points, and recommendations.
8. **Continue Learning:** Review your progress, explain the topic again, or choose another topic.

## 6. Voice Interaction

ConceptTalk provides multiple ways to interact.

| Input Method | Description |
|---|---|
| Browser Microphone | Uses browser speech recognition to capture spoken explanations. |
| Wispr Flow | Students can dictate into the focused text input using Wispr Flow. |
| Typing | Students can type explanations and answers manually. |
| Speech Output | Browser text-to-speech reads tutor responses aloud. |

Wispr Flow is an optional dictation method. The application does not use a direct Wispr Flow API.

### Voice Commands

The application supports commands such as:

- Start
- Submit
- Skip
- Repeat
- Hint
- Mute
- Show progress
- New topic
- Explain again

Voice commands can be activated using `Ctrl+Space` or the Command button.

Typing remains available if microphone access or browser speech recognition is unavailable.

**Browser note:** Microphone access generally requires HTTPS or localhost and browser permission. Speech recognition availability and language accuracy depend on the browser and device.

## 7. Learning Evaluation

The scorecard uses four evaluation categories:

| Category | Maximum Points |
|---|---:|
| Correctness | 40 |
| Completeness | 30 |
| Reasoning | 20 |
| Application | 10 |
| **Total** | **100** |

The evaluation highlights:

- Concepts understood
- Concepts requiring revision
- Possible misconceptions
- Reasons for lost points
- Personalized revision recommendations

The backend validates and calculates the final score rather than trusting a model-generated total.

## 8. API Endpoints

The FastAPI backend exposes the following endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health status, provider mode, and available Demo topics |
| POST | `/api/teach` | Generate a short topic refresher |
| POST | `/api/question` | Generate an adaptive follow-up question |
| POST | `/api/score` | Generate a learning scorecard |
| POST | `/api/recommend` | Generate revision recommendations |
| POST | `/api/conversation` | Process explanation and assessment turns |

All provider responses identify their source as `demo` or `ai`.

Interactive API documentation is available at:

http://localhost:8000/docs

## 9. Project Structure

```text
Concept_Talk/
│
├── backend/
│   ├── app/
│   │   ├── llm/
│   │   │   ├── adapter.py
│   │   │   ├── demo_data.py
│   │   │   ├── demo_provider.py
│   │   │   ├── factory.py
│   │   │   ├── gemini_provider.py
│   │   │   └── prompts.py
│   │   ├── routers/
│   │   │   └── api.py
│   │   ├── services/
│   │   │   ├── conversation.py
│   │   │   └── scoring.py
│   │   ├── main.py
│   │   └── schemas.py
│   ├── tests/
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── screens/
│   │   ├── voice/
│   │   ├── App.tsx
│   │   ├── api.ts
│   │   ├── conversation.ts
│   │   ├── session.ts
│   │   └── types.ts
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   └── package-lock.json
│
├── docs/
│   ├── architecture.md
│   ├── DECK_TEXT.md
│   ├── SUBMISSION_CHECKLIST.md
│   └── VIDEO_SCRIPT.md
│
├── .env.example
├── .gitignore
├── docker-compose.yml
└── README.md
```

## 10. Run Without Docker

Docker is recommended, but the application can also be run locally.

### Backend

```bash
cd backend

python -m venv .venv
```

Activate the environment.

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start FastAPI:

```bash
uvicorn app.main:app --reload --port 8000
```

### Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open:

http://localhost:5173

The Vite development server and backend must both be running.

## 11. Running Tests

Run the backend test suite:

```bash
cd backend
python -m pytest -q
```

The current project contains **34 backend tests** covering:

- API health and provider selection
- Demo provider functionality
- Conversation workflow
- Explanation evaluation
- Assessment completion
- Scorecard generation
- Concept matching
- Misconception detection
- Gemini response validation and retry behaviour

Build-check the frontend:

```bash
cd frontend
npm install
npm run build
```

## 12. Privacy and Security

- Gemini API keys are stored in backend environment variables.
- `.env` is excluded from Git using `.gitignore`.
- `.env.example` contains configuration placeholders, not real secrets.
- Browser microphone access requires user permission.
- Browser speech recognition may process audio through an external browser service.
- In Gemini AI mode, conversation text is sent to the configured AI provider.
- Learning history is stored locally in the browser.

Users should not commit API keys, passwords, or other credentials to the repository.

## 13. Current Limitations

- Demo mode supports only its three preset topics.
- Demo evaluation uses keyword matching rather than semantic AI reasoning.
- Speech recognition quality depends on browser, microphone, and language.
- Telugu recognition accuracy may vary across devices.
- AI-generated feedback may occasionally be inaccurate and should be reviewed critically.
- A system-wide voice hotkey would require a desktop application or additional integration.

## 14. Future Improvements

- Visual concept maps for learning gaps.
- Spaced-revision reminders.
- More regional languages and improved speech recognition.
- Advanced viva/interview practice mode.
- Long-term learning analytics.
- Desktop application with global voice shortcuts.

---

**ConceptTalk – Don't just memorize concepts. Understand them by teaching.**