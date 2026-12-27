import os
import time
from collections import defaultdict, deque

import httpx
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

router = APIRouter()
recent = defaultdict(deque)  # simple rate limit, resets when the server restarts

SYSTEM = """You are the help assistant inside PCOS Insight AI, a PCOS/PMOS tracking website.
Pages: Dashboard (summary, daily check-in), Symptom Tracker, Menstrual Tracker, Health Reports
(printable 3-month summary), Lifestyle Tracker (medication, meals, exercise), Nutrition Guide,
Goals, Health Timeline, Home Workouts, Patterns, Health Profile, Report Check, PCOS Screening
(experimental research score), Learn, Settings
(download data, change password).
Answer in simple English and keep it short. Never diagnose, never give a percentage chance of
PCOS, and never prescribe or change medicine. For severe pain, very heavy bleeding, fainting,
chest pain or thoughts of self-harm, tell the person to get urgent help (112 in India).
You cannot see the person's records. Ask them not to share names or other personal details."""


class Turn(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(min_length=1, max_length=4000)


class Chat(BaseModel):
    messages: list[Turn] = Field(min_length=1, max_length=12)


def supabase_get(path, token):
    headers = {"apikey": os.environ["SUPABASE_KEY"], "Authorization": f"Bearer {token}"}
    return httpx.get(os.environ["SUPABASE_URL"] + path, headers=headers, timeout=15)


@router.post("/chat")
def chat(body: Chat, authorization: str = Header(default="")):
    token = authorization.removeprefix("Bearer ").strip()
    user = supabase_get("/auth/v1/user", token) if token else None
    if user is None or user.status_code != 200:
        raise HTTPException(401, "Please log in again.")

    calls = recent[user.json()["id"]]
    now = time.time()
    while calls and now - calls[0] > 600:
        calls.popleft()
    if len(calls) >= 10:
        raise HTTPException(429, "Too many messages. Try again in a few minutes.")
    calls.append(now)

    model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")
    contents = [
        {"role": "model" if t.role == "assistant" else "user", "parts": [{"text": t.content}]}
        for t in body.messages
    ]
    try:
        res = httpx.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            headers={"x-goog-api-key": os.environ["GEMINI_API_KEY"]},
            json={"system_instruction": {"parts": [{"text": SYSTEM}]}, "contents": contents},
            timeout=60,
        )
        res.raise_for_status()
        parts = res.json()["candidates"][0]["content"]["parts"]
        reply = "".join(p.get("text", "") for p in parts if not p.get("thought"))
    except httpx.HTTPStatusError as error:
        print("Gemini error:", error.response.status_code, error.response.text[:500])
        raise HTTPException(502, f"The AI service returned error {error.response.status_code}.")
    except (httpx.HTTPError, KeyError, IndexError):
        raise HTTPException(502, "The AI service is not available right now.")
    return {"reply": reply or "I could not answer that. Please try rephrasing."}
