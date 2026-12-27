import os

import joblib
import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter()


class Answers(BaseModel):
    age: int = Field(ge=18, le=45)
    weight: float = Field(ge=30, le=200)
    height: float = Field(ge=120, le=210)
    cycle: int = Field(ge=0, le=1)
    weight_gain: int = Field(ge=0, le=1)
    hair_growth: int = Field(ge=0, le=1)
    skin_darkening: int = Field(ge=0, le=1)
    hair_loss: int = Field(ge=0, le=1)
    pimples: int = Field(ge=0, le=1)
    fast_food: int = Field(ge=0, le=1)
    exercise: int = Field(ge=0, le=1)


@router.post("/screening")
def screening(answers: Answers):
    # Off unless switched on, so the public server does not serve it by accident.
    if os.getenv("ENABLE_SCREENING") != "true" or not os.path.exists("model.joblib"):
        raise HTTPException(503, "The screening model is not available.")
    model = joblib.load("model.joblib")  # only ever load a file you trained yourself
    score = model.predict_proba(pd.DataFrame([answers.model_dump()]))[0, 1]
    return {"score": round(float(score) * 100)}
