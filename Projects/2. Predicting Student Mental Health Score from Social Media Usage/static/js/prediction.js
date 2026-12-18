/* Prediction form: validation, FastAPI request, and result rendering. */
const API_CONFIG = {
  baseUrl: 'http://127.0.0.1:8000',
  endpoint: '/predict',
  // Use 'most_used_platfrom' here ONLY if you keep the original (misspelled) backend.
  platformField: 'most_used_platform',
  timeoutMs: 15000,
};
const TRAINING_RANGE = { scoreMin: 3.6, scoreMax: 9.4, ageMin: 18, ageMax: 24 };

const form = document.getElementById('predict-form');
const submitBtn = document.getElementById('submit-btn');
const submitLabel = document.getElementById('submit-label');
const formError = document.getElementById('form-error');
let isSubmitting = false;

const INT_FIELDS = ['age', 'daily_unlocks'];
const FLOAT_FIELDS = ['avg_daily_usage_hours', 'study_hours', 'physical_activity_hours', 'sleep_hours_per_night'];
const TEXT_FIELDS = ['gender', 'country', 'academic_level', 'most_used_platform', 'purpose_of_use', 'stress_level'];

function setFieldError(name, message) {
  const field = form.elements[name];
  const holder = document.querySelector(`.err[data-for="${name}"]`);
  field.closest('.field').classList.toggle('invalid', Boolean(message));
  field.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (holder) holder.textContent = message || '';
}

function validateField(name) {
  const el = form.elements[name];
  if (el.value.trim() === '') { setFieldError(name, 'This field is required.'); return false; }
  if (el.type === 'number') {
    const v = Number(el.value);
    if (Number.isNaN(v)) { setFieldError(name, 'Enter a number.'); return false; }
    if (INT_FIELDS.includes(name) && !Number.isInteger(v)) { setFieldError(name, 'Enter a whole number.'); return false; }
    if (el.min !== '' && v < Number(el.min)) { setFieldError(name, `Must be at least ${el.min}.`); return false; }
    if (el.max !== '' && v > Number(el.max)) { setFieldError(name, `Must be at most ${el.max}.`); return false; }
  }
  setFieldError(name, '');
  return true;
}

function buildPayload() {
  const data = {};
  INT_FIELDS.forEach((n) => (data[n] = parseInt(form.elements[n].value, 10)));
  FLOAT_FIELDS.forEach((n) => (data[n] = parseFloat(form.elements[n].value)));
  TEXT_FIELDS.forEach((n) => {
    // The HTML id/name is always most_used_platform; the API field name is configurable.
    const key = n === 'most_used_platform' ? API_CONFIG.platformField : n;
    data[key] = form.elements[n].value;
  });
  return data;
}

function showError(message) { formError.textContent = message; formError.hidden = false; }
function clearError() { formError.hidden = true; formError.textContent = ''; }

function setLoading(on) {
  isSubmitting = on;
  submitBtn.disabled = on;
  submitBtn.classList.toggle('loading', on);
  submitBtn.setAttribute('aria-busy', String(on));
  submitLabel.textContent = on ? 'Predicting...' : 'Predict score';
}

// Turn a FastAPI 422 "detail" array into readable text.
function describeApiError(status, body) {
  if (status === 422 && body && Array.isArray(body.detail)) {
    return 'The server rejected some inputs: ' + body.detail
      .map((d) => `${(d.loc || []).slice(1).join('.') || 'input'} (${d.msg})`).join('; ') + '.';
  }
  if (body && typeof body.detail === 'string') return `Server error: ${body.detail}`;
  return `The server returned an error (HTTP ${status}).`;
}

async function requestPrediction(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_CONFIG.timeoutMs);
  try {
    const res = await fetch(API_CONFIG.baseUrl + API_CONFIG.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    let body = null;
    try { body = await res.json(); } catch (_) { /* non-JSON body */ }
    if (!res.ok) throw new Error(describeApiError(res.status, body));
    if (!body || typeof body.predicted_Mental_Health_Score !== 'number') {
      throw new Error('The server replied, but the response did not contain a prediction.');
    }
    return body.predicted_Mental_Health_Score;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('The request timed out. Check that the backend is running and try again.');
    if (err instanceof TypeError) {
      throw new Error(`Cannot reach the backend at ${API_CONFIG.baseUrl}. Start it with: python -m uvicorn main:app --reload`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function renderResult(score, payload) {
  document.getElementById('result-score').textContent = score.toFixed(2);
  const { scoreMin, scoreMax, ageMin, ageMax } = TRAINING_RANGE;
  const pct = Math.min(1, Math.max(0, (score - scoreMin) / (scoreMax - scoreMin))) * 100;
  const marker = document.getElementById('marker');
  marker.style.left = '0%';
  requestAnimationFrame(() => requestAnimationFrame(() => (marker.style.left = pct + '%')));

  const notes = [];
  if (payload.age < ageMin || payload.age > ageMax) notes.push(`The model was trained on ages ${ageMin} to ${ageMax}, so this estimate is less reliable for age ${payload.age}.`);
  if (score < scoreMin || score > scoreMax) notes.push(`This score is outside the ${scoreMin} to ${scoreMax} range seen in training; the marker is pinned to the edge.`);
  const note = document.getElementById('range-note');
  note.textContent = notes.join(' ');
  note.hidden = notes.length === 0;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (isSubmitting) return; // block duplicate submissions
  clearError();

  const names = [...INT_FIELDS, ...FLOAT_FIELDS, ...TEXT_FIELDS];
  const invalid = names.filter((n) => !validateField(n));
  if (invalid.length) {
    form.elements[invalid[0]].focus();
    showError('Please fix the highlighted fields and try again.');
    return;
  }

  const payload = buildPayload();
  setLoading(true);
  try {
    const score = await requestPrediction(payload);
    window.appState.lastResult = score;
    renderResult(score, payload);
    location.hash = '#result';
  } catch (err) {
    showError(err.message);
  } finally {
    setLoading(false);
  }
});

form.addEventListener('reset', () => {
  [...INT_FIELDS, ...FLOAT_FIELDS, ...TEXT_FIELDS].forEach((n) => setFieldError(n, ''));
  clearError();
});

// Clear an error as soon as the user fixes the field.
form.addEventListener('change', (e) => { if (e.target.name) validateField(e.target.name); });
