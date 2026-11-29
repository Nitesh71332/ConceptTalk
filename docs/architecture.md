# Architecture

```mermaid
flowchart LR
  subgraph Browser
    IB[InputBox: Wispr Flow / mic / typing] --> SUB[submit lock + checks]
    SUB --> APP[App: session + API client]
    CMD[Say a command] --> RT[CommandRouter allow-list] --> BUS[command bus] --> APP
    VSM[VoiceStateMachine] --- IB
    TTS[SpeechOut] --- VSM
    APP --> LS[(localStorage: session + history)]
  end
  APP -- /api via nginx --> API
  subgraph Backend FastAPI
    API[routers] --> F[provider factory]
    F -->|no key| D[Demo provider]
    F -->|key set| G[Gemini provider]
    G --> V[Pydantic + retry once + score recompute]
    D --> V
  end
```

## Voice layer
- **VoiceStateMachine**: idle, listening, processing, speaking, paused, error. An explicit transition table makes impossible states unrepresentable. `listening` is entered only on the browser's `onstart`, so the indicator is never shown without a live mic.
- **Two modes**: *command* (the Command button, matched against an allow-list of 9 actions) and *teaching* (the answer box: content only). The router never clicks arbitrary elements.
- **One recogniser at a time** (`stopActive()`), stopped while the AI speaks so it cannot hear itself.
- **One submit()** for Flow, mic and typing: duplicate lock, short-answer check (<15 words, asked once), term confirmation, low-confidence confirmation.

## Backend rules
- `LLMProvider` interface: `lesson`, `question`, `score`. Demo and Gemini both implement it.
- `build_scorecard`: clamps each category (40/30/20/10), **recomputes the total**, derives reasoning quality if missing.
- `run_with_retry`: invalid AI output is retried once, then a clear error (HTTP 502) is returned and the client keeps the session.
- Prompt-injection guard: student text is sent inside `<student_text>` tags and treated as data.

## Dependencies and fallbacks
| Dependency | If it fails or becomes costly |
|---|---|
| Browser speech recognition | Wispr Flow into the same box, or typing |
| Browser text-to-speech | Every spoken line is also on screen; mute option |
| Gemini API | Demo mode (labelled); retry; switch provider via the adapter |
| Internet | Session is saved locally; resume when back online |
