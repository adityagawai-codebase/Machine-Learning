from pathlib import Path
from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

MODEL_PATH = Path(__file__).parent /  "Mental_Health_Score.pkl"
model = joblib.load(MODEL_PATH)

# Same top-10 list as the notebook (includes the dataset's own "Other").
TOP_COUNTRIES = ["Other", "India", "USA", "Canada", "Australia", "UK", "Germany", "Turkey", "Mexico", "France"]

app = FastAPI(title="Student Mental Health Score API")
app.add_middleware(
    CORSMiddleware, 
    allow_origins=["*"], 
    allow_methods=["*"], 
    allow_headers=["*"])


class StudentData(BaseModel):
    age: int = Field(..., ge=10, le=100)
    gender: Literal["Male", "Female"]
    country: str = Field(..., min_length=1)
    academic_level: Literal["Undergraduate", "Graduate", "High School"]
    most_used_platform: Literal["Facebook", "LinkedIn", "Instagram", "Snapchat", "Twitter", "YouTube",
                                "TikTok", "LINE", "KakaoTalk", "VKontakte", "WhatsApp", "WeChat"]
    purpose_of_use: Literal["Networking", "Education", "Entertainment", "News"]
    avg_daily_usage_hours: float = Field(..., ge=0, le=24)
    daily_unlocks: int = Field(..., ge=0)
    study_hours: float = Field(..., ge=0, le=24)
    physical_activity_hours: float = Field(..., ge=0, le=24)
    sleep_hours_per_night: float = Field(..., ge=0, le=24)
    stress_level: Literal["Low", "Medium", "High", "Very High"]


class PredictionResponse(BaseModel):
    predicted_Mental_Health_Score: float


@app.get("/")
def greet():
    return {"message": "Student Mental Health Score API is running. POST to /predict."}


@app.post("/predict", response_model=PredictionResponse)
def predict(data: StudentData):
    row = pd.DataFrame([{
        "age": data.age,
        "gender": data.gender,
        "academic_level": data.academic_level,
        "most_used_platform": data.most_used_platform,
        "purpose_of_use": data.purpose_of_use,
        "avg_daily_usage_hours": data.avg_daily_usage_hours,
        "daily_unlocks": data.daily_unlocks,
        "study_hours": data.study_hours,
        "physical_activity_hours": data.physical_activity_hours,
        "sleep_hours_per_night": data.sleep_hours_per_night,
        "stress_level": data.stress_level,
        "Grouped_country": data.country if data.country in TOP_COUNTRIES else "Other",
    }])
    prediction = model.predict(row)[0]
    return PredictionResponse(predicted_Mental_Health_Score=round(float(prediction), 2))

    # to run this fastapi run this code in terminal 
    #.\.venv\Scripts\python.exe -m uvicorn main:app --reload