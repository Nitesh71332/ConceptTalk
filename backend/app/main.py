
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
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


def readable_errors(errors) -> str:
    parts = []

    for err in errors[:3]:
        where = ".".join(
            str(p) for p in err.get("loc", []) if p != "body"
        )
        msg = str(err.get("msg", "Invalid value")).replace(
            "Value error, ", ""
        )
        parts.append(f"{where}: {msg}" if where else msg)

    return "; ".join(parts) or "Invalid request."


@app.exception_handler(ProviderError)
async def provider_error_handler(request: Request, exc: ProviderError):
    return JSONResponse(
        status_code=503,
        content={"detail": str(exc)},
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(
    request: Request,
    exc: RequestValidationError,
):
    logging.warning(
        "422 on %s: %s",
        request.url.path,
        exc.errors(),
    )
    return JSONResponse(
        status_code=422,
        content={"detail": readable_errors(exc.errors())},
    )


@app.exception_handler(Exception)
async def unexpected_error_handler(
    request: Request,
    exc: Exception,
):
    logging.exception(
        "Unexpected error on %s",
        request.url.path,
    )
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Something went wrong on the server. Please try again."
        },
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
