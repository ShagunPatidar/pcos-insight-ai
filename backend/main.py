from dotenv import load_dotenv
load_dotenv()

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from assistant import router
from patterns import sleep_fatigue_pattern
from screening import router as screening_router

app = FastAPI(title="PCOS Insight AI")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:5173")],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router)
app.include_router(screening_router)


class DayRecord(BaseModel):
    sleep_hours: float = Field(ge=0, le=24)
    fatigue: int = Field(ge=0, le=10)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/analysis/sleep-fatigue")
def analyse_sleep_fatigue(records: list[DayRecord]):
    return sleep_fatigue_pattern([r.model_dump() for r in records])
