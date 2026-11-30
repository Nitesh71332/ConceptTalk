# ConceptTalk – System Architecture

## 1. Architecture Overview

ConceptTalk uses a React and TypeScript frontend, a FastAPI backend, and a provider adapter that supports both rule-based Demo mode and Gemini AI mode.

The browser manages the learning session and conversation history. The backend validates requests, orchestrates the teaching and assessment workflow, selects the configured AI provider, and generates the final scorecard.

```mermaid
flowchart LR
  subgraph Browser["Browser – React + TypeScript"]
    UI["Screens and InputBox"]
    MIC["Browser speech recognition"]
    WISPR["Wispr Flow dictation"]
    TYPE["Keyboard input"]
    CMD["Voice commands"]
    ROUTER["CommandRouter"]
    BUS["Command bus"]
    VSM["VoiceStateMachine"]
    TTS["SpeechOut"]
    APP["App – session and API orchestration"]
    STORE[("localStorage – session and history")]

    MIC --> UI
    WISPR --> UI
    TYPE --> UI
    CMD --> ROUTER --> BUS --> APP
    UI --> APP
    VSM --- MIC
    TTS --- VSM
    APP <--> STORE
  end

  APP -->|"HTTP /api requests"| NGINX["Nginx reverse proxy"]
  NGINX --> API["FastAPI routers"]

  subgraph Backend["Backend – Python"]
    API --> CONV["Conversation service"]
    API --> FACTORY["Provider factory"]
    CONV --> FACTORY
    FACTORY -->|"No key in auto mode"| DEMO["DemoProvider"]
    FACTORY -->|"Valid configuration"| GEMINI["GeminiProvider"]
    DEMO --> SCORING["Scoring and response validation"]
    GEMINI --> SCORING
    SCORING --> API
  end
```

## 2. Frontend Architecture

### React application

The main application is responsible for:

- Managing the current learning session.
- Navigating between Welcome, Topic, Refresher, Teach, Progress and Scorecard screens.
- Communicating with the FastAPI backend through the API client.
- Managing explanation attempts and assessment turns.
- Maintaining the current conversation and learning observations.
- Saving session and learning history in browser localStorage.
- Displaying provider status, errors and learning feedback.

### Voice interaction layer

The voice implementation is separated into reusable modules.

| Component | Responsibility |
|---|---|
| `recognizer.ts` | Browser speech recognition and language configuration |
| `VoiceStateMachine.ts` | Tracks voice interaction states |
| `CommandRouter.ts` | Recognizes supported voice commands |
| `commandBus.ts` | Passes commands to the application |
| `SpeechOut.ts` | Browser text-to-speech |
| `ModeManager.ts` | Manages voice interaction modes |
| `VoiceDock.tsx` | Voice interaction controls |
| `InputBox.tsx` | Shared input interface |

### Voice states

The VoiceStateMachine tracks:

- `idle`
- `listening`
- `processing`
- `speaking`
- `paused`
- `error`

The recognizer reports listening status through browser recognition events. The interface therefore reflects the recognizer's actual state instead of assuming that microphone activation always succeeds.

### Input modes

ConceptTalk supports:

1. Browser microphone speech recognition.
2. Wispr Flow dictation into the application's text input.
3. Manual typing.

These methods share the same application submission workflow.

Wispr Flow is an optional input method. ConceptTalk does not depend on a direct Wispr Flow API integration.

Voice commands are handled through a command allow-list and command bus rather than arbitrary page interactions.

## 3. Backend Architecture

The backend uses FastAPI and separates API routing, conversation orchestration, provider integration and scoring.

### Main backend modules

| Module | Responsibility |
|---|---|
| `main.py` | Creates and configures the FastAPI application |
| `routers/api.py` | Exposes application API endpoints |
| `schemas.py` | Defines request and response validation models |
| `services/conversation.py` | Controls explanation evaluation and assessment progression |
| `services/scoring.py` | Validates scoring output and builds scorecards |
| `llm/adapter.py` | Defines the common provider interface |
| `llm/factory.py` | Selects the configured provider |
| `llm/demo_provider.py` | Implements rule-based Demo mode |
| `llm/gemini_provider.py` | Integrates the Gemini API |
| `llm/prompts.py` | Contains prompts used by the Gemini provider |
| `llm/demo_data.py` | Contains preset Demo topics and evaluation data |

### Provider interface

Both providers implement the shared `LLMProvider` contract.

The interface supports:

- `lesson()` – generates a topic refresher.
- `question()` – generates a follow-up question.
- `score()` – generates the final scorecard.
- `recommend()` – provides revision recommendations.
- `converse()` – processes conversational assessment turns.
- `evaluate_explanation()` – evaluates the student's initial explanation.

The interface allows the backend to use different providers without changing the frontend workflow.

## 4. Provider Selection

The provider factory reads three environment variables:

| Variable | Purpose | Default |
|---|---|---|
| `LLM_PROVIDER` | Selects the provider | `auto` |
| `GEMINI_API_KEY` | Gemini authentication | Empty |
| `GEMINI_MODEL` | Gemini model | `gemini-2.5-flash` |

Provider selection:

```text
                  LLM_PROVIDER
                       |
             +---------+---------+
             |                   |
           demo                 auto
             |                   |
        DemoProvider       API key present?
                              /       \
                            No         Yes
                            |           |
                       DemoProvider  GeminiProvider
```

Supported provider settings:

- `demo`: explicitly selects Demo mode.
- `auto`: selects Demo mode when the API key is absent; otherwise selects Gemini.
- `gemini`: requires a configured API key.

Demo mode is designed to work without paid API access.

It uses preset topics, keyword matching, configured misconceptions and rule-based scoring. It is not equivalent to semantic AI evaluation.

## 5. Conversation Workflow

The backend conversation service coordinates the learning process.

```mermaid
flowchart TD
  A["Student selects a topic"] --> B["Topic refresher"]
  B --> C["Student explains the topic"]
  C --> D["Evaluate explanation"]
  D --> E{"Ready for assessment?"}
  E -->|"Needs improvement"| F["Return feedback and request another explanation"]
  F --> C
  E -->|"Ready or attempt limit reached"| G["Ask assessment question 1"]
  G --> H["Collect answer 1"]
  H --> I["Ask question 2"]
  I --> J["Collect answer 2"]
  J --> K["Ask question 3"]
  K --> L["Collect answer 3"]
  L --> M["Generate scorecard"]
  M --> N["Show feedback and recommendations"]
```

The workflow:

1. The student selects a topic.
2. The backend provides a short refresher.
3. The student submits an explanation.
4. The provider evaluates concept coverage, missing concepts and possible misconceptions.
5. The student may be asked to improve the explanation.
6. The backend starts the assessment when the explanation is ready or the attempt limit is reached.
7. Three assessment questions are asked one at a time.
8. The final scorecard is generated after the assessment is complete.

The backend conversation service receives conversation history from the client. It does not maintain a separate persistent server-side session database.

## 6. Scoring and Validation

The scorecard evaluates four categories:

| Category | Maximum |
|---|---:|
| Correctness | 40 |
| Completeness | 30 |
| Reasoning | 20 |
| Application | 10 |
| **Total** | **100** |

The scoring service validates score components, applies category limits and calculates the final total rather than blindly accepting a model-generated total.

The scorecard also includes:

- Covered concepts.
- Missing concepts.
- Possible misconceptions.
- Reasons for lost points.
- Revision recommendations.

Demo mode uses keyword-based matching. Gemini mode uses AI-generated evaluation that is validated by the backend.

## 7. Error Handling and Reliability

- Request and response structures are validated using Pydantic models.
- Gemini requests use HTTP error handling and retry logic for eligible temporary failures.
- Invalid generated evaluation data is handled through the scoring validation and retry mechanisms.
- Provider errors are returned as clear API errors.
- The frontend preserves the session state in browser storage and displays errors when backend requests fail.
- A failed microphone or speech-recognition attempt does not remove the option to type an answer.

## 8. API Endpoints

| Method | Endpoint | Responsibility |
|---|---|---|
| GET | `/api/health` | Backend health and provider information |
| POST | `/api/teach` | Generate a topic refresher |
| POST | `/api/question` | Generate an assessment question |
| POST | `/api/score` | Generate a scorecard |
| POST | `/api/recommend` | Generate revision recommendations |
| POST | `/api/conversation` | Process explanation and assessment turns |

## 9. Deployment Architecture

ConceptTalk uses Docker Compose to run two services:

- **Backend:** FastAPI application on port `8000`.
- **Frontend:** React application served through Nginx on port `8080`.

Nginx serves the frontend and proxies `/api` requests to the backend.

The backend health check is used by Docker Compose to ensure the frontend starts after the backend becomes healthy.

Start the application:

```bash
docker compose up --build
```

Open:

- Frontend: `http://localhost:8080`
- Backend: `http://localhost:8000`
- API documentation: `http://localhost:8000/docs`

## 10. Dependencies and Fallbacks

| Dependency | Purpose | Fallback |
|---|---|---|
| Browser speech recognition | Voice input | Wispr Flow or typing |
| Browser text-to-speech | Spoken tutor responses | Read responses on screen |
| Gemini API | AI-powered evaluation | Labelled Demo mode |
| Wispr Flow | Optional dictation | Browser microphone or typing |
| Backend connection | API processing | Display an error; retain locally saved session data |
| Docker | Reproducible deployment | Run backend and frontend separately |

## 11. Privacy and Security

- Learning session and history are stored in browser localStorage.
- The MVP does not require user accounts.
- Gemini API credentials are kept in backend environment variables.
- `.env` is excluded from Git.
- Browser microphone access requires user permission.
- Browser speech recognition may involve processing by the browser's speech service.
- In Gemini mode, submitted learning content is sent to Google's Gemini API.

## 12. Current Scope and Future Work

Current scope:

- Voice-first teaching workflow.
- Multilingual input options.
- Demo and Gemini providers.
- Adaptive explanation evaluation and assessment.
- Learning scorecards.
- Local session and history storage.

Future improvements:

- Visual concept maps.
- Spaced-revision reminders.
- Teacher dashboards.
- Expanded language support.
- Dedicated viva practice.
- Desktop application with global voice shortcuts.

---

**ConceptTalk – Learn by Teaching AI.**