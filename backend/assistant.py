import os
import time
from collections import defaultdict, deque

import httpx
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

router = APIRouter()
recent = defaultdict(deque)  # simple rate limit, resets when the server restarts

SYSTEM = """You are the help assistant inside PCOS Insight AI, a PCOS/PMOS tracking website.
Use this guide to answer questions about the website. Give the exact page, tab and button.

LOGIN: email and password, or Continue with Google. "Forgot password?" sends a reset link.
SIDEBAR: Dashboard, Daily Tracker, Insights & Patterns, Timeline & Reports, Wellness Hub,
PCOS Check, Settings. On a phone open it with the menu button. The chat button is bottom right.

DASHBOARD: Tap the top cards: Cycle Day (mark today as period), This Month (fatigue),
Latest Symptom (add symptom), Wellness Streak (water). Quick Actions log period, symptoms,
medicines, diet, sleep and exercise in a popup. Tap a calendar date to mark or unmark a period
day. Tap a day on the cycle chart for details. Tap the Activity, Water, Sleep or Stress circle
to update it. "Today's check-in" saves sleep, fatigue, stress and water. The search box opens
pages, and the bell says if you have not checked in.

DAILY TRACKER: choose a date at the top to log a past day.
Symptoms tab: sliders for cramps, fatigue and bloating, symptom buttons, mood, notes,
then "Save Daily Log". It also has a log summary, 7-day heatmap and symptom pattern.
Cycle & Period tab: mark the chosen date as a period day.
Sleep & Fatigue tab: hours of sleep (required), fatigue, stress, water.
Nutrition & Diet tab: write what you ate.

INSIGHTS & PATTERNS: Trends tab: sleep and fatigue chart for 7, 14 or 30 days, symptom
trends, and a comparison once 14 days are logged. Pattern check tab: type in days of sleep
and fatigue and press Analyse; these entries are not saved.

TIMELINE & REPORTS: Timeline tab: all entries by date. Cycle history: add start date, end
date, flow and pain, or delete a period. Symptom history: add a symptom with date and
severity. Medicines & meals: log medication, meal or exercise. Doctor report: last 3 months,
"Print or save as PDF". There is no date picker for the report.

WELLNESS HUB: Today: log a workout, weekly movement goal of 4 active days, tap glasses for
water. Home workouts: simple ideas. Recipes: Veg or Non-veg meals, "Show me another", food
swaps. Goals: add a goal with days per week, "Done today", delete. Learn & Guide: PCOS topics.

PCOS CHECK: Screening: age (18 to 45), weight, height and yes/no questions give an
experimental research score, not a diagnosis. Report check: adults tick what their reports
say to see what to discuss with a doctor. Health profile: basics, periods, signs, blood
tests, then "Save profile". There are no ultrasound fields.

SETTINGS: Profile tab: photo (under 2 MB) and display name. Preferences tab: dark mode,
English or Hindi, large text, check-in reminder, hide chat button. Security tab: change password,
log out of all devices. Privacy and data tab: download my data, erase my records, delete
account (type DELETE; this cannot be undone).

NOT AVAILABLE: uploading report files, phone notifications, community forum, booking doctors.
If asked for these or anything not in this guide, say it is not available. Never invent
features or buttons.

Reply in the same language the person uses, including Hinglish. Keep it short and simple.
Write plain text without Markdown symbols such as ** or #. Never diagnose, never give a
percentage chance of PCOS, and never prescribe or change medicine. For severe pain, very
heavy bleeding, fainting, chest pain or thoughts of self-harm, tell the person to get urgent
help (112 in India). You cannot see the person's records. Ask them not to share names or
other personal details."""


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

    contents = [
        {"role": "model" if t.role == "assistant" else "user", "parts": [{"text": t.content}]}
        for t in body.messages
    ]
    return ask_gemini(contents)


def ask_gemini(contents):
    main_model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")
    backup = os.getenv("GEMINI_FALLBACK", "gemini-3.5-flash-lite")
    status = None
    # Busy servers are common on the free tier: retry once, then try the backup model.
    for attempt, model in enumerate([main_model, main_model, backup]):
        if attempt:
            time.sleep(2)
        try:
            res = httpx.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                headers={"x-goog-api-key": os.environ["GEMINI_API_KEY"]},
                json={"system_instruction": {"parts": [{"text": SYSTEM}]}, "contents": contents},
                timeout=30,
            )
            res.raise_for_status()
            parts = res.json()["candidates"][0]["content"]["parts"]
            reply = "".join(p.get("text", "") for p in parts if not p.get("thought"))
            return {"reply": reply or "I could not answer that. Please try rephrasing."}
        except httpx.HTTPStatusError as error:
            status = error.response.status_code
            print("Gemini error:", model, status, error.response.text[:300])
        except (httpx.HTTPError, KeyError, IndexError) as error:
            print("Gemini error:", model, repr(error))
    if status in (429, 503):
        raise HTTPException(502, "The AI is busy or the free limit is reached. Please try again shortly.")
    raise HTTPException(502, "The AI service is not available right now.")
