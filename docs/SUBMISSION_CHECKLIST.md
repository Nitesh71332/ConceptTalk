# ConceptTalk – Final Submission Checklist

**Project:** ConceptTalk – Learn by Teaching AI
**Hackathon:** Scaler × Wispr Flow – India Runs on Voice
**Submission deadline:** 30 November 2026, 11:59 PM (confirm the timezone on the official submission portal).

---

## 1. Project and GitHub Repository

### Repository setup

- [ ] GitHub repository is public.
- [ ] Latest working commit is pushed.
- [ ] `README.md` is updated and renders correctly.
- [ ] `docker-compose.yml` exists in the repository root.
- [ ] Backend and frontend source code are included.
- [ ] Backend tests are included.
- [ ] Documentation is updated.
- [ ] No unnecessary backup folders or nested ZIP files are included.

### Security

- [ ] No real API keys, passwords or credentials are committed.
- [ ] `.env` is ignored by Git.
- [ ] `.env` is not tracked by Git.
- [ ] `.env.example` contains placeholders only, never real secrets.
- [ ] Git history has been checked for exposed credentials.
- [ ] Gemini API key is configured only through backend environment variables.

PowerShell checks:

```powershell
git check-ignore -v .env
git ls-files .env
git log -p --all | Select-String -Pattern 'AIza[0-9A-Za-z_-]{30,}'
```

The second and third commands should return no matching output if no tracked `.env` or matching API-key-like string exists.

---

## 2. Docker and Deployment

- [ ] Docker Desktop is running.
- [ ] Docker Compose builds both services successfully.
- [ ] Application starts without a `.env` file or Gemini API key.
- [ ] Backend health check passes.
- [ ] Frontend opens at `http://localhost:8080`.
- [ ] Backend API opens at `http://localhost:8000`.
- [ ] Interactive API documentation opens at `http://localhost:8000/docs`.
- [ ] Demo mode is clearly labelled.
- [ ] Demo topics can be selected.
- [ ] Complete teaching and assessment workflow works.
- [ ] Final scorecard appears correctly.

Start command:

```powershell
docker compose up --build
```

Stop command:

```powershell
docker compose down
```

### Fresh-clone test

- [ ] Clone the public GitHub repository into a new folder.
- [ ] Confirm that the repository contains all required source files.
- [ ] Run `docker compose up --build`.
- [ ] Open `http://localhost:8080`.
- [ ] Complete a teaching session without using a Gemini API key.

---

## 3. Functional Testing

### Learning workflow

- [ ] Welcome screen loads.
- [ ] Topic selection works.
- [ ] Language selection works.
- [ ] Topic refresher appears.
- [ ] Student can submit an explanation.
- [ ] Explanation feedback appears.
- [ ] Missing concepts are identified.
- [ ] Assessment questions are generated.
- [ ] Three assessment questions can be completed.
- [ ] Hint, repeat and skip actions work.
- [ ] Final scorecard is generated.
- [ ] Revision recommendations appear.
- [ ] Progress/history screen works.

### Voice workflow

- [ ] Browser microphone permission works.
- [ ] Speech recognition works in the tested browser.
- [ ] Recognized text appears correctly.
- [ ] Typing fallback works.
- [ ] Wispr Flow can dictate into the input field.
- [ ] Tutor speech output works.
- [ ] Mute option works.
- [ ] Voice commands work where supported.
- [ ] Microphone failures do not prevent manual text input.

### Backend tests

Run:

```powershell
cd backend
python -m pytest -q
```

- [ ] All backend tests pass.
- [ ] No unexpected backend errors occur.
- [ ] Frontend production build succeeds.

Run:

```powershell
cd frontend
npm run build
```

- [ ] TypeScript and production build complete successfully.

---

## 4. Documentation

- [ ] `README.md` describes the current application.
- [ ] Installation and Docker commands are correct.
- [ ] Demo mode and Gemini mode are explained.
- [ ] API endpoint documentation includes `/api/conversation`.
- [ ] `architecture.md` reflects the current provider and conversation workflow.
- [ ] `DECK_TEXT.md` contains the final pitch deck content.
- [ ] `VIDEO_SCRIPT.md` matches the actual application demonstration.
- [ ] No outdated features are presented as completed functionality.
- [ ] Proposed pilot targets are clearly labelled as targets, not achieved results.

---

## 5. Demo Video

- [ ] Video is no longer than 3 minutes.
- [ ] The application is visibly working.
- [ ] Provider mode is shown.
- [ ] Topic selection is demonstrated.
- [ ] Teaching input is demonstrated.
- [ ] Adaptive assessment is demonstrated.
- [ ] Final scorecard is shown.
- [ ] GitHub repository is displayed.
- [ ] Audio is understandable.
- [ ] No passwords, API keys or private information are visible.
- [ ] YouTube video is Public or Unlisted according to submission rules.
- [ ] Video opens successfully in a private browser window.
- [ ] Final YouTube URL is copied correctly.

---

## 6. Pitch Deck

- [ ] Cover slide introduces ConceptTalk.
- [ ] Problem and solution are clearly explained.
- [ ] Product workflow is illustrated.
- [ ] Target users are identified.
- [ ] Technology and dependencies are explained.
- [ ] Failure and cost fallback strategies are included.
- [ ] Launch plan is included.
- [ ] Risks and mitigation are included.
- [ ] Future improvements are separated from current features.
- [ ] GitHub and demo links are correct.
- [ ] Exported as a real PDF.
- [ ] Text is selectable and readable.
- [ ] No screenshots of text are used in place of actual slide text.

---

## 7. Final Submission Form

- [ ] Participant details are correct.
- [ ] Project name is correct.
- [ ] Project description is checked.
- [ ] GitHub repository URL opens.
- [ ] YouTube demo URL opens.
- [ ] Pitch deck PDF is uploaded correctly.
- [ ] All required fields are completed.
- [ ] Every link has been tested.
- [ ] Final submission is reviewed before submitting.
- [ ] Submission confirmation is saved.

---

## 8. Optional Improvements

Only attempt these after all mandatory submission requirements are complete:

- [ ] Live deployment link.
- [ ] Additional supported topics.
- [ ] More language testing.
- [ ] Additional visual polish.

Do not risk the completed submission by making unnecessary last-minute changes.

---

**Final principle: A working, reproducible and clearly demonstrated product is more valuable than unfinished extra features.**

**ConceptTalk – Learn it. Teach it. Understand it.**