from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers.api import router

app = FastAPI(title="ConceptTalk API", version="1.0.0",
              description="Voice-first learn-by-teaching tutor. Works with no API key (Demo mode).")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:8080", "http://127.0.0.1:5173"],
    allow_methods=["*"], allow_headers=["*"],
)
app.include_router(router)
