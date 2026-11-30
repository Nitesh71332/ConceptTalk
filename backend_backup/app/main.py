
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .llm.adapter import ProviderError
from .routers.api import router


app = FastAPI(
    title="ConceptTalk API",
    version="1.1.0",
    description=(
        "Voice-first learn-by-teaching AI tutor. "
        "Supports labelled Demo mode and Gemini AI mode."
    ),
)

# Explicit development origins. Add your deployed frontend origin
# here when you deploy the application.
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:8080",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:8080",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.exception_handler(ProviderError)
async def provider_error_handler(
    request: Request,
    exc: ProviderError,
):
    return JSONResponse(
        status_code=503,
        content={"detail": str(exc)},
    )


@app.get("/")
def root():
    return {
        "name": "ConceptTalk API",
        "status": "running",
        "health": "/api/health",
        "documentation": "/docs",
    }


app.include_router(router)
