# ConceptTalk backend update

This folder is a complete backend replacement package prepared from the uploaded `backend_current.zip`.

## Included
- Existing FastAPI app, schemas, providers, prompts, router and Docker files.
- `app/services/conversation.py` as the server-owned three-question conversation orchestrator.
- `tests/test_conversation.py` for complete three-question flow, early finish, skip handling and invalid history.
- `tests/test_gemini.py` for Gemini retry, parsing and prompt-safety regressions.
- `tests/test_demo_matching.py` for whole-word demo keyword matching.

## Verification
Run from this folder:
```powershell
python -m pytest -q
```
Expected result at preparation time: **34 passed**.

The Gemini tests mock network responses. A real Gemini API key and live Gemini request have not been tested.

## Integration
Copy this complete `backend` folder into the original `Concept_Talk` project, replacing its existing `backend` folder only after keeping a backup. Do not replace `.git`, `.venv`, or frontend files.
