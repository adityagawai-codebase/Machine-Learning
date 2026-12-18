# Student Mental Health Score Prediction (frontend)

A plain HTML, CSS and JavaScript website that sends student inputs to a FastAPI backend and shows the Random Forest prediction. No frameworks, no build step.

## Run it
1. Put `Mental_Health_Score.pkl` next to `backend/main.py` (or use your own `main.py`, see below).
2. Install: `pip install fastapi uvicorn scikit-learn==1.9.0 pandas joblib`
   (use the same scikit-learn version the model was saved with).
3. Start the API from the `backend` folder: `python -m uvicorn main:app --reload`
4. Open `index.html` in a browser, or run `python -m http.server 5500` in this folder and visit http://localhost:5500.

## Using your original backend
The original `main.py` names the field `most_used_platfrom` (typo). Either replace it with `backend/main.py`, or set `platformField: 'most_used_platfrom'` in `js/prediction.js`.

## API contract
`POST http://127.0.0.1:8000/predict` with JSON:
`age, gender, country, academic_level, most_used_platform, purpose_of_use, avg_daily_usage_hours, daily_unlocks, study_hours, physical_activity_hours, sleep_hours_per_night, stress_level`
Response: `{ "predicted_Mental_Health_Score": 6.42 }`

## Structure
```
index.html        all four pages (Home, Predict, Result, About)
css/style.css     styles
js/main.js        hash-based page navigation
js/prediction.js  validation, fetch, result rendering
backend/main.py   corrected FastAPI file (optional)
```

## Fixes recommended for the notebook
- The text says an 80/20 split but the code uses `test_size=0.30`; correct one of them.
- The text mentions `SimpleImputer`, but the pipeline has none.
- The tuned Random Forest scored lower on test than the default one; the saved `rf_pipeline` is the default model. Say so in your write-up.
- The next-steps note refers to `mental_health_pipeline.pkl`; the file is `Mental_Health_Score.pkl`.
- Training R² 0.981 vs test R² 0.876 shows overfitting; consider cross-validating the default model too.

## Disclaimer
Predictions are educational estimates, not medical assessments.
