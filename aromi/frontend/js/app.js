// ═══════════════════════════════════════════════════════════════════
//  AroMi — App Logic
// ═══════════════════════════════════════════════════════════════════

const API = 'http://localhost:5000/api';
let USER_ID = 'user_' + Math.random().toString(36).substr(2, 9);
let userProfile = {};
let currentStep = 1;
let selectedGoal = '';
let selectedLevel = '';
let selectedGender = 'male';
let selectedDiet = 'balanced';
let selectedMood = 'good';
let workoutData = null;
let completedExercises = new Set();
let habitState = { workout: false, water: false, sleep: false, meals: false };
let waterGlasses = 0;

// ─── Splash + Init ──────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    const splash = document.getElementById('splash-screen');
    splash.classList.add('fade-out');
    setTimeout(() => {
      splash.classList.add('hidden');
      const hasProfile = localStorage.getItem('aromi_profile');
      if (hasProfile) {
        userProfile = JSON.parse(hasProfile);
        USER_ID = userProfile.user_id || USER_ID;
        initApp();
      } else {
        document.getElementById('onboarding').classList.remove('hidden');
        initPillSelects();
      }
    }, 600);
  }, 2200);
});

function initPillSelects() {
  // Gender
  document.querySelectorAll('#gender-select .pill').forEach(p => {
    p.addEventListener('click', () => {
      document.querySelectorAll('#gender-select .pill').forEach(x => x.classList.remove('active'));
      p.classList.add('active');
      selectedGender = p.dataset.val;
    });
  });
  // Diet
  document.querySelectorAll('#diet-select .pill').forEach(p => {
    p.addEventListener('click', () => {
      document.querySelectorAll('#diet-select .pill').forEach(x => x.classList.remove('active'));
      p.classList.add('active');
      selectedDiet = p.dataset.val;
    });
  });
  // Goals
  document.querySelectorAll('.goal-card').forEach(c => {
    c.addEventListener('click', () => {
      document.querySelectorAll('.goal-card').forEach(x => x.classList.remove('selected'));
      c.classList.add('selected');
      selectedGoal = c.dataset.val;
    });
  });
  // Levels
  document.querySelectorAll('.level-card').forEach(c => {
    c.addEventListener('click', () => {
      document.querySelectorAll('.level-card').forEach(x => x.classList.remove('selected'));
      c.classList.add('selected');
      selectedLevel = c.dataset.val;
    });
  });
  // Mood (modal)
  document.querySelectorAll('#mood-select .pill').forEach(p => {
    p.addEventListener('click', () => {
      document.querySelectorAll('#mood-select .pill').forEach(x => x.classList.remove('active'));
      p.classList.add('active');
      selectedMood = p.dataset.val;
    });
  });
}

// ─── Onboarding ─────────────────────────────────────────────────────────────
function nextStep() {
  if (!validateStep(currentStep)) return;
  if (currentStep < 4) {
    document.getElementById(`step-${currentStep}`).classList.remove('active');
    currentStep++;
    document.getElementById(`step-${currentStep}`).classList.add('active');
    updateStepUI();
  } else {
    submitOnboarding();
  }
}

function prevStep() {
  if (currentStep > 1) {
    document.getElementById(`step-${currentStep}`).classList.remove('active');
    currentStep--;
    document.getElementById(`step-${currentStep}`).classList.add('active');
    updateStepUI();
  }
}

function updateStepUI() {
  document.getElementById('current-step').textContent = currentStep;
  document.querySelectorAll('.dot').forEach(d => {
    d.classList.toggle('active', parseInt(d.dataset.step) === currentStep);
  });
  document.getElementById('prev-step').style.display = currentStep > 1 ? 'block' : 'none';
  document.getElementById('next-step').textContent = currentStep === 4 ? 'Start My Journey 🚀' : 'Continue →';
}

function validateStep(step) {
  if (step === 1) {
    const name = document.getElementById('ob-name').value.trim();
    const age = document.getElementById('ob-age').value;
    const weight = document.getElementById('ob-weight').value;
    const height = document.getElementById('ob-height').value;
    if (!name) { showToast('Please enter your name', 'error'); return false; }
    if (!age || age < 13) { showToast('Please enter a valid age', 'error'); return false; }
    if (!weight) { showToast('Please enter your weight', 'error'); return false; }
    if (!height) { showToast('Please enter your height', 'error'); return false; }
  }
  if (step === 2 && !selectedGoal) { showToast('Please select a goal', 'error'); return false; }
  if (step === 3 && !selectedLevel) { showToast('Please select your fitness level', 'error'); return false; }
  return true;
}

async function submitOnboarding() {
  const conditions = [];
  document.querySelectorAll('.checkbox-grid input[type="checkbox"]:checked').forEach(c => {
    if (c.value !== 'none') conditions.push(c.value);
  });

  userProfile = {
    user_id: USER_ID,
    name: document.getElementById('ob-name').value.trim(),
    age: parseInt(document.getElementById('ob-age').value),
    gender: selectedGender,
    weight: parseFloat(document.getElementById('ob-weight').value),
    height: parseFloat(document.getElementById('ob-height').value),
    goal: selectedGoal,
    fitness_level: selectedLevel,
    activity_level: document.getElementById('ob-activity').value,
    diet: selectedDiet,
    conditions: conditions,
    workout_days: parseInt(document.getElementById('ob-days').value) || 4,
    session_duration: parseInt(document.getElementById('ob-duration').value) || 45,
  };

  try {
    const res = await fetch(`${API}/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userProfile)
    });
    const data = await res.json();
    if (data.success) {
      userProfile.bmi = data.bmi;
      userProfile.bmi_category = data.bmi_category;
      userProfile.daily_calories = data.daily_calories;
      localStorage.setItem('aromi_profile', JSON.stringify(userProfile));
      document.getElementById('onboarding').classList.add('hidden');
      initApp();
    }
  } catch (e) {
    // Offline fallback
    userProfile.bmi = (userProfile.weight / ((userProfile.height / 100) ** 2)).toFixed(1);
    userProfile.daily_calories = 2000;
    localStorage.setItem('aromi_profile', JSON.stringify(userProfile));
    document.getElementById('onboarding').classList.add('hidden');
    initApp();
  }
}

// ─── App Init ───────────────────────────────────────────────────────────────
function initApp() {
  document.getElementById('app').classList.remove('hidden');
  updateSidebar();
  updateGreeting();
  loadDashboard();
  loadHabitTracker();
  initChat();
}

function updateSidebar() {
  const n = userProfile.name || 'You';
  document.getElementById('sidebar-name').textContent = n;
  document.getElementById('sidebar-avatar').textContent = n.charAt(0).toUpperCase();
  document.getElementById('sidebar-goal').textContent = (userProfile.goal || '').replace('_', ' ');
}

function updateGreeting() {
  const h = new Date().getHours();
  const part = h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
  document.getElementById('greeting-time').textContent = part;
  document.getElementById('greeting-name').textContent = userProfile.name || 'Champion';
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const now = new Date();
  document.getElementById('greeting-date').textContent = `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()} · Your wellness journey continues`;
}

async function loadDashboard() {
  // Stats
  document.getElementById('bmi-val').textContent = userProfile.bmi || '—';
  document.getElementById('bmi-cat').textContent = userProfile.bmi_category || '—';
  document.getElementById('cal-val').textContent = userProfile.daily_calories ? userProfile.daily_calories.toLocaleString() : '—';
  const hydration = ((userProfile.weight || 70) * 0.033).toFixed(1);
  document.getElementById('water-val').textContent = hydration + 'L';

  // Streak
  const logs = JSON.parse(localStorage.getItem('aromi_logs') || '[]');
  document.getElementById('streak-val').textContent = Math.min(logs.length, 7);

  // Load workout preview
  await loadDashboardWorkout();
  await loadDashboardMeals();
}

async function loadDashboardWorkout() {
  try {
    const res = await fetch(`${API}/workout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: USER_ID })
    });
    const data = await res.json();
    workoutData = data;

    document.getElementById('workout-badge').textContent = `${data.level} · ${data.estimated_duration} min`;
    const exercises = data.exercises.slice(0, 3);
    document.getElementById('dashboard-workout-preview').innerHTML = exercises.map((ex, i) => `
      <div class="exercise-preview-item">
        <div class="ex-num">${i+1}</div>
        <div class="ex-info">
          <div class="ex-name">${ex.name}</div>
          <div class="ex-detail">${ex.sets} sets × ${ex.reps} reps · Rest ${ex.rest}s</div>
        </div>
        <div class="ex-cal">~${ex.calories * ex.sets} cal</div>
      </div>
    `).join('') + `<div style="text-align:center;font-size:0.8rem;color:var(--text3);margin-top:0.5rem">+${data.exercises.length - 3} more exercises</div>`;
  } catch (e) {
    document.getElementById('dashboard-workout-preview').innerHTML = '<div style="color:var(--text3);font-size:0.85rem">Connect to backend to load your plan</div>';
  }
}

async function loadDashboardMeals() {
  try {
    const res = await fetch(`${API}/nutrition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: USER_ID })
    });
    const data = await res.json();
    const plan = data.daily_plan;

    document.getElementById('meal-badge').textContent = `${data.totals.calories} kcal`;
    const meals = [
      { type: 'Breakfast', ...plan.breakfast },
      { type: 'Lunch', ...plan.lunch },
      { type: 'Dinner', ...plan.dinner },
    ];
    document.getElementById('dashboard-meal-preview').innerHTML = meals.map(m => `
      <div class="meal-preview-item">
        <div>
          <div class="meal-type">${m.type}</div>
          <div class="meal-name">${m.name}</div>
        </div>
        <div class="meal-cals">${m.calories} kcal</div>
      </div>
    `).join('');
    document.getElementById('nutrition-goal-label').textContent = data.goal;
  } catch (e) {
    document.getElementById('dashboard-meal-preview').innerHTML = '<div style="color:var(--text3);font-size:0.85rem">Connect to backend to load meals</div>';
  }
}

function refreshDashboard() {
  loadDashboard();
  showToast('Dashboard refreshed ✓');
}

// ─── Habit Tracker ───────────────────────────────────────────────────────────
function loadHabitTracker() {
  const stored = JSON.parse(localStorage.getItem('aromi_habits') || '{}');
  habitState = { ...habitState, ...stored };

  const days = ['M','T','W','T','F','S','S'];
  const today = (new Date().getDay() + 6) % 7;
  const habitLogs = JSON.parse(localStorage.getItem('aromi_habit_logs') || '[]');

  document.getElementById('habit-week').innerHTML = days.map((d, i) => `
    <div class="habit-day ${habitLogs.includes(i) ? 'done' : ''} ${i === today ? 'today' : ''}">
      ${d}<span class="habit-day-num">${i < today ? '✓' : i === today ? '•' : ''}</span>
    </div>
  `).join('');

  updateHabitUI();
}

function toggleHabit(key) {
  habitState[key] = !habitState[key];
  localStorage.setItem('aromi_habits', JSON.stringify(habitState));
  updateHabitUI();
}

function updateHabitUI() {
  const keys = ['workout', 'water', 'sleep', 'meals'];
  let count = 0;
  keys.forEach(k => {
    const item = document.getElementById(`habit-${k}`);
    const check = item.querySelector('.habit-check');
    if (habitState[k]) {
      check.textContent = '✓';
      check.classList.add('done');
      item.classList.add('done');
      count++;
    } else {
      check.textContent = '○';
      check.classList.remove('done');
      item.classList.remove('done');
    }
  });
  document.getElementById('habit-progress-badge').textContent = `${count}/4`;
}

// ─── Tab Navigation ──────────────────────────────────────────────────────────
function showTab(name) {
  document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item, .mob-nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`tab-${name}`)?.classList.add('active');
  document.querySelectorAll(`[data-tab="${name}"]`).forEach(n => n.classList.add('active'));

  if (name === 'workout') loadWorkout();
  if (name === 'nutrition') loadNutrition();
  if (name === 'progress') loadProgress();
  if (name === 'profile') loadProfile();
}

// ─── Chat ────────────────────────────────────────────────────────────────────
function initChat() {
  const name = userProfile.name || 'Champion';
  const goal = (userProfile.goal || 'fitness').replace('_', ' ');
  appendMessage('ai', `Hi ${name}! 👋 I'm AroMi, your personal AI wellness coach. I know you're working toward **${goal}** and I'm here to guide you every step of the way.\n\nAsk me anything — workouts, nutrition, recovery, motivation — I've got you covered! What can I help with today?`);
}

function appendMessage(role, text, time = null) {
  const messages = document.getElementById('chat-messages');
  const now = time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const name = role === 'user' ? (userProfile.name || 'You') : 'AroMi';
  const initial = role === 'user' ? (userProfile.name || 'Y').charAt(0).toUpperCase() : '✦';

  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.innerHTML = `
    <div class="msg-avatar">${initial}</div>
    <div>
      <div class="msg-bubble">${formatText(text)}</div>
      <span class="msg-time">${name} · ${now}</span>
    </div>
  `;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

function formatText(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

function showTyping() {
  const messages = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'msg ai typing-indicator';
  div.id = 'typing-indicator';
  div.innerHTML = `
    <div class="msg-avatar">✦</div>
    <div class="msg-bubble">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>
  `;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

function hideTyping() {
  document.getElementById('typing-indicator')?.remove();
}

async function sendMessage() {
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';

  appendMessage('user', text);
  showTyping();

  try {
    const res = await fetch(`${API}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: USER_ID, message: text })
    });
    const data = await res.json();
    hideTyping();
    appendMessage('ai', data.response, data.timestamp);

    if (data.suggestions?.length) {
      const sDiv = document.getElementById('chat-suggestions');
      sDiv.innerHTML = data.suggestions.map(s => `
        <button class="sugg-pill" onclick="sendSuggestion('${s.replace(/'/g,"\\'")}')">
          ${s}
        </button>
      `).join('');
    }
  } catch (e) {
    hideTyping();
    appendMessage('ai', 'I\'m having trouble connecting to the server. Make sure the Flask backend is running on port 5000. In the meantime, check out your personalized workout and nutrition plans in the tabs!');
  }
}

function sendSuggestion(text) {
  document.getElementById('chat-input').value = text;
  sendMessage();
}

// ─── Quick Chat (Dashboard) ──────────────────────────────────────────────────
function quickChatFill(text) {
  document.getElementById('quick-chat-input').value = text;
}

async function quickChat() {
  const input = document.getElementById('quick-chat-input');
  const text = input.value.trim();
  if (!text) return;

  const respDiv = document.getElementById('quick-chat-response');
  respDiv.textContent = '...';
  respDiv.classList.remove('hidden');

  try {
    const res = await fetch(`${API}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: USER_ID, message: text })
    });
    const data = await res.json();
    respDiv.innerHTML = formatText(data.response);
  } catch (e) {
    respDiv.textContent = 'Backend not connected. Start Flask server on port 5000.';
  }
}

// ─── Workout Tab ─────────────────────────────────────────────────────────────
async function loadWorkout() {
  completedExercises.clear();
  const cont = document.getElementById('workout-content');
  cont.innerHTML = '<div class="loading-pulse">Generating your workout...</div>';

  try {
    const res = await fetch(`${API}/workout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: USER_ID })
    });
    workoutData = await res.json();
  } catch (e) {
    // Offline fallback
    workoutData = {
      day: 'Today', level: userProfile.fitness_level || 'Beginner', goal: (userProfile.goal || 'wellness').replace('_', ' '),
      exercises: [
        { name: 'Jumping Jacks', sets: 3, reps: 20, rest: 30, calories: 8 },
        { name: 'Bodyweight Squats', sets: 3, reps: 15, rest: 45, calories: 6 },
        { name: 'Push-ups', sets: 3, reps: 10, rest: 45, calories: 5 },
        { name: 'Plank Hold', sets: 3, reps: '20 sec', rest: 30, calories: 3 },
        { name: 'Walking Lunges', sets: 2, reps: 12, rest: 30, calories: 7 },
      ],
      estimated_calories: 280, estimated_duration: 40,
      warmup: ['Light jogging — 2 min', 'Arm circles — 30 sec', 'Hip rotations — 30 sec'],
      cooldown: ['Full body stretch — 3 min', 'Deep breathing — 1 min']
    };
  }

  document.getElementById('workout-day-label').textContent = `${workoutData.day} · ${workoutData.goal} Plan`;

  cont.innerHTML = `
    <div class="workout-meta-row">
      <div class="workout-meta-card">
        <div class="meta-val">${workoutData.estimated_duration} min</div>
        <div class="meta-label">Duration</div>
      </div>
      <div class="workout-meta-card">
        <div class="meta-val">${workoutData.estimated_calories}</div>
        <div class="meta-label">Calories</div>
      </div>
      <div class="workout-meta-card">
        <div class="meta-val">${workoutData.exercises.length}</div>
        <div class="meta-label">Exercises</div>
      </div>
    </div>

    <div class="warmup-section glass-card">
      <div class="section-title">🌡️ Warm-up</div>
      <div class="warmup-list">
        ${workoutData.warmup.map(w => `<span class="warmup-item">${w}</span>`).join('')}
      </div>
    </div>

    <div class="section-title" style="margin-bottom:0.75rem">💪 Main Workout</div>
    <div class="exercises-grid" id="exercises-grid">
      ${workoutData.exercises.map((ex, i) => `
        <div class="exercise-card" id="ex-card-${i}" onclick="toggleExercise(${i})">
          <div class="ex-circle" id="ex-circle-${i}">${i + 1}</div>
          <div class="ex-details">
            <div class="ex-title">${ex.name}</div>
            <div class="ex-specs">
              <div class="ex-spec">Sets: <span>${ex.sets}</span></div>
              <div class="ex-spec">Reps: <span>${ex.reps}</span></div>
              <div class="ex-spec">Rest: <span>${ex.rest}s</span></div>
            </div>
          </div>
          <div class="ex-calories">~${ex.calories * ex.sets} cal</div>
          <div class="ex-check" id="ex-check-${i}">○</div>
        </div>
      `).join('')}
    </div>

    <div class="cooldown-section glass-card">
      <div class="section-title">❄️ Cool-down</div>
      <div class="cooldown-list">
        ${workoutData.cooldown.map(c => `<span class="cooldown-item">${c}</span>`).join('')}
      </div>
    </div>

    <div class="workout-complete-banner" id="workout-complete-banner">
      <span class="complete-emoji">🎉</span>
      <div class="complete-title">Workout Complete!</div>
      <p class="complete-sub">Amazing work! You crushed today's session. Your body is getting stronger.</p>
      <button class="btn-primary" onclick="logCompletedWorkout()">Log This Workout</button>
    </div>
  `;
}

function toggleExercise(i) {
  if (completedExercises.has(i)) {
    completedExercises.delete(i);
    document.getElementById(`ex-card-${i}`).classList.remove('done');
    document.getElementById(`ex-check-${i}`).textContent = '○';
    document.getElementById(`ex-circle-${i}`).textContent = i + 1;
  } else {
    completedExercises.add(i);
    document.getElementById(`ex-card-${i}`).classList.add('done');
    document.getElementById(`ex-check-${i}`).textContent = '✓';
    document.getElementById(`ex-circle-${i}`).textContent = '✓';
    showToast(`"${workoutData.exercises[i].name}" done! 💪`);
  }

  if (workoutData && completedExercises.size === workoutData.exercises.length) {
    document.getElementById('workout-complete-banner').classList.add('visible');
  }
}

function logCompletedWorkout() {
  openLogModal();
  if (workoutData) {
    document.getElementById('log-duration').value = workoutData.estimated_duration;
    document.getElementById('log-calories').value = workoutData.estimated_calories;
    document.getElementById('log-exercises').value = workoutData.exercises.length;
  }
}

// ─── Nutrition Tab ───────────────────────────────────────────────────────────
async function loadNutrition() {
  const cont = document.getElementById('nutrition-content');
  cont.innerHTML = '<div class="loading-pulse">Crafting your meal plan...</div>';

  let data;
  try {
    const res = await fetch(`${API}/nutrition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: USER_ID })
    });
    data = await res.json();
  } catch (e) {
    data = {
      goal: 'Wellness', hydration_goal: 2.3,
      daily_plan: {
        breakfast: { name: 'Greek Yogurt Parfait', calories: 280, protein: 20, carbs: 35, fat: 5, prep: '5 min' },
        lunch: { name: 'Grilled Chicken Salad', calories: 380, protein: 35, carbs: 18, fat: 16, prep: '15 min' },
        dinner: { name: 'Baked Salmon + Veggies', calories: 450, protein: 40, carbs: 20, fat: 22, prep: '25 min' },
        snack: { name: 'Apple + Almond Butter', calories: 190, protein: 4, carbs: 25, fat: 9 }
      },
      totals: { calories: 1300, protein: 99, carbs: 98, fat: 52 },
      tips: ['Eat protein within 30 min post-workout', 'Stay hydrated throughout the day', 'Eat slowly and mindfully']
    };
  }

  const t = data.totals;
  const plan = data.daily_plan;
  const meals = [
    { key: 'breakfast', label: '☀️ Breakfast', time: '7:00 – 9:00 AM', ...plan.breakfast },
    { key: 'lunch', label: '🌤️ Lunch', time: '12:00 – 2:00 PM', ...plan.lunch },
    { key: 'snack', label: '🍎 Snack', time: '3:00 – 4:00 PM', ...plan.snack, prep: plan.snack?.prep || '2 min' },
    { key: 'dinner', label: '🌙 Dinner', time: '6:00 – 8:00 PM', ...plan.dinner },
  ];

  const macroColors = ['var(--teal)', 'var(--violet)', 'var(--amber)', 'var(--rose)'];

  cont.innerHTML = `
    <div class="macro-overview">
      ${[
        { label: 'Calories', val: t.calories, unit: 'kcal', color: macroColors[0] },
        { label: 'Protein', val: t.protein, unit: 'g', color: macroColors[1] },
        { label: 'Carbs', val: t.carbs, unit: 'g', color: macroColors[2] },
        { label: 'Fat', val: t.fat, unit: 'g', color: macroColors[3] },
      ].map(m => `
        <div class="macro-card">
          <div class="macro-val" style="color:${m.color}">${m.val}</div>
          <div class="macro-unit">${m.unit}</div>
          <div class="macro-label">${m.label}</div>
          <div class="macro-bar" style="background:${m.color}40"><div style="height:100%;width:${Math.min(100, m.val / (m.label === 'Calories' ? 25 : 2))}%;background:${m.color};border-radius:2px;transition:width 1s ease"></div></div>
        </div>
      `).join('')}
    </div>

    <div class="meals-grid">
      ${meals.map(m => `
        <div class="meal-card glass-card">
          <div class="meal-time-badge">${m.label} · ${m.time}</div>
          <div class="meal-card-name">${m.name}</div>
          <div class="meal-macros">
            <span class="macro-tag">🥩 ${m.protein}g protein</span>
            <span class="macro-tag">🌾 ${m.carbs}g carbs</span>
            <span class="macro-tag">🥑 ${m.fat}g fat</span>
          </div>
          <div class="meal-cal-row">
            <div>
              <div class="meal-cal">${m.calories} <small style="font-size:.6em;font-family:'DM Sans'">kcal</small></div>
            </div>
            <div class="prep-time">⏱ ${m.prep || '10 min'}</div>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="glass-card hydration-card" style="margin-bottom:1.5rem">
      <div class="card-header">
        <h3>💧 Hydration Tracker</h3>
        <span class="badge badge-teal">Goal: ${data.hydration_goal}L</span>
      </div>
      <p style="font-size:0.85rem;color:var(--text2);margin-bottom:0.5rem">Click glasses to track your intake</p>
      <div class="water-glasses" id="water-glasses">
        ${Array(8).fill(0).map((_, i) => `<span class="glass-icon ${i < waterGlasses ? 'filled' : ''}" onclick="fillGlass(${i})" title="Glass ${i+1}">🥛</span>`).join('')}
      </div>
      <p style="font-size:0.8rem;color:var(--teal);margin-top:0.5rem">${waterGlasses}/8 glasses · ${(waterGlasses * 0.25).toFixed(2)}L of ${data.hydration_goal}L</p>
    </div>

    <div class="glass-card nutrition-tips">
      <div class="card-header"><h3>💡 Nutrition Tips</h3></div>
      <div>
        ${data.tips.map(t => `
          <div class="tip-item">
            <div class="tip-dot"></div>
            <span>${t}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function fillGlass(i) {
  waterGlasses = i + 1;
  const glasses = document.querySelectorAll('.glass-icon');
  glasses.forEach((g, idx) => g.classList.toggle('filled', idx <= i));
  const p = document.querySelector('.water-glasses').nextElementSibling;
  if (p) p.textContent = `${waterGlasses}/8 glasses · ${(waterGlasses * 0.25).toFixed(2)}L`;
  if (waterGlasses >= 8) showToast('Hydration goal reached! 💧');
}

// ─── Progress Tab ────────────────────────────────────────────────────────────
async function loadProgress() {
  const cont = document.getElementById('progress-content');
  cont.innerHTML = '<div class="loading-pulse">Loading your stats...</div>';

  let data;
  try {
    const res = await fetch(`${API}/progress/${USER_ID}`);
    data = await res.json();
  } catch (e) {
    const logs = JSON.parse(localStorage.getItem('aromi_logs') || '[]');
    data = {
      stats: {
        total_workouts: logs.length,
        total_calories_burned: logs.reduce((s, l) => s + (l.calories || 0), 0),
        total_duration_mins: logs.reduce((s, l) => s + (l.duration || 0), 0),
        current_streak: Math.min(logs.length, 7),
        weekly_goal_progress: Math.min(logs.length / 5 * 100, 100)
      },
      weekly_data: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day, i) => ({
        day, calories: i < 5 ? [320, 280, 400, 350, 290][i] : 0,
        duration: i < 5 ? [35, 40, 55, 45, 30][i] : 0, completed: i < 5
      })),
      recent_logs: logs.slice(-5)
    };
  }

  const s = data.stats;
  const maxCal = Math.max(...data.weekly_data.map(d => d.calories), 1);

  cont.innerHTML = `
    <div class="progress-stats">
      <div class="progress-stat-card">
        <div class="progress-stat-val" style="color:var(--teal)">${s.total_workouts}</div>
        <div class="progress-stat-label">Total Workouts</div>
      </div>
      <div class="progress-stat-card">
        <div class="progress-stat-val" style="color:var(--violet)">${s.total_calories_burned.toLocaleString()}</div>
        <div class="progress-stat-label">Calories Burned</div>
      </div>
      <div class="progress-stat-card">
        <div class="progress-stat-val" style="color:var(--amber)">${s.current_streak}</div>
        <div class="progress-stat-label">Day Streak 🔥</div>
      </div>
    </div>

    <div class="chart-container">
      <div class="chart-title">
        Weekly Activity
        <span class="badge badge-teal">${data.weekly_data.filter(d => d.completed).length}/5 sessions</span>
      </div>
      <div class="bar-chart" id="bar-chart">
        ${data.weekly_data.map(d => `
          <div class="bar-col">
            <div class="bar-val">${d.calories || ''}</div>
            <div class="bar-wrap">
              <div class="bar ${!d.completed ? 'rest' : ''}" style="height: ${Math.max((d.calories / maxCal) * 100, 4)}px"></div>
            </div>
            <div class="bar-day">${d.day}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="glass-card goal-progress-card">
      <div class="goal-progress-title">🎯 Goal Progress</div>
      ${[
        { label: 'Weekly Workout Goal (5 days)', pct: Math.min(s.weekly_goal_progress, 100), color: 'var(--teal)' },
        { label: 'Calorie Deficit / Surplus', pct: 65, color: 'var(--violet)' },
        { label: 'Consistency Score', pct: Math.min(s.total_workouts * 12, 100), color: 'var(--amber)' },
      ].map(g => `
        <div class="goal-bar-row">
          <div class="goal-bar-label">
            <span>${g.label}</span>
            <span style="color:${g.color}">${Math.round(g.pct)}%</span>
          </div>
          <div class="goal-bar-track">
            <div class="goal-bar-fill" style="width:${g.pct}%;background:${g.color}"></div>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="glass-card recent-logs">
      <div class="card-header">
        <h3>📋 Recent Sessions</h3>
        <button class="btn-primary" onclick="openLogModal()">+ Log</button>
      </div>
      ${data.recent_logs.length === 0 ? `
        <div style="text-align:center;color:var(--text3);padding:2rem;font-size:0.9rem">
          No workouts logged yet. Complete your first session and log it! 💪
        </div>
      ` : data.recent_logs.reverse().map(l => `
        <div class="log-item">
          <div class="log-icon">🏋️</div>
          <div class="log-info">
            <div class="log-date">${l.date} at ${l.time}</div>
            <div class="log-sub">${l.duration} min · ${l.exercises_completed} exercises · Mood: ${l.mood}</div>
          </div>
          <div class="log-badges">
            <span class="badge badge-teal">${l.calories} kcal</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// ─── Profile Tab ─────────────────────────────────────────────────────────────
function loadProfile() {
  const cont = document.getElementById('profile-content');
  const p = userProfile;
  const logs = JSON.parse(localStorage.getItem('aromi_logs') || '[]');

  cont.innerHTML = `
    <div class="profile-header">
      <div class="profile-avatar-large">${(p.name || 'U').charAt(0)}</div>
      <div class="profile-info">
        <h2>${p.name || 'User'}</h2>
        <p>${p.age || '—'} years · ${(p.gender || '').charAt(0).toUpperCase() + (p.gender || '').slice(1)}</p>
        <div class="profile-badges">
          <span class="badge badge-teal">${(p.fitness_level || 'beginner').charAt(0).toUpperCase() + (p.fitness_level || '').slice(1)}</span>
          <span class="badge badge-violet">${(p.goal || '').replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'No goal set'}</span>
          <span class="badge badge-amber">${(p.diet || 'balanced').replace(/\b\w/g, c => c.toUpperCase())}</span>
        </div>
      </div>
      <div style="margin-left:auto">
        <button class="btn-ghost" onclick="resetProfile()">Reset Profile</button>
      </div>
    </div>

    <div class="profile-stats-grid">
      <div class="profile-stat">
        <div class="p-stat-val">${p.weight || '—'} kg</div>
        <div class="p-stat-label">Weight</div>
      </div>
      <div class="profile-stat">
        <div class="p-stat-val">${p.height || '—'} cm</div>
        <div class="p-stat-label">Height</div>
      </div>
      <div class="profile-stat">
        <div class="p-stat-val">${p.bmi || '—'}</div>
        <div class="p-stat-label">BMI (${p.bmi_category || '—'})</div>
      </div>
      <div class="profile-stat">
        <div class="p-stat-val">${p.daily_calories ? p.daily_calories.toLocaleString() : '—'}</div>
        <div class="p-stat-label">Daily Calories</div>
      </div>
      <div class="profile-stat">
        <div class="p-stat-val">${p.workout_days || 4}x</div>
        <div class="p-stat-label">Weekly Workouts</div>
      </div>
      <div class="profile-stat">
        <div class="p-stat-val">${logs.length}</div>
        <div class="p-stat-label">Sessions Logged</div>
      </div>
    </div>

    <div class="glass-card" style="padding:2rem">
      <h3 style="font-family:'Syne',sans-serif;margin-bottom:1rem">🏆 Achievements</h3>
      <div style="display:flex;flex-wrap:wrap;gap:0.75rem">
        ${[
          { emoji: '🌟', title: 'Profile Created', desc: 'Started the journey', earned: true },
          { emoji: '🔥', title: 'First Workout', desc: 'Logged first session', earned: logs.length > 0 },
          { emoji: '💪', title: '5 Day Streak', desc: 'Consistent champion', earned: logs.length >= 5 },
          { emoji: '🥗', title: 'Nutrition Nerd', desc: 'Checked meal plan 3x', earned: false },
          { emoji: '💧', title: 'Hydration Hero', desc: 'Met water goal', earned: waterGlasses >= 8 },
          { emoji: '⚡', title: 'Power Week', desc: 'Completed 5 workouts', earned: logs.length >= 5 },
        ].map(a => `
          <div style="
            background: ${a.earned ? 'rgba(94,234,212,0.1)' : 'var(--glass)'};
            border: 1px solid ${a.earned ? 'rgba(94,234,212,0.3)' : 'var(--border)'};
            border-radius: 12px; padding: 0.85rem 1rem;
            text-align: center; min-width: 100px;
            opacity: ${a.earned ? '1' : '0.4'};
            transition: all 0.3s;
          ">
            <div style="font-size:1.8rem">${a.emoji}</div>
            <div style="font-size:0.75rem;font-weight:600;color:var(--text);margin-top:4px">${a.title}</div>
            <div style="font-size:0.65rem;color:var(--text3)">${a.desc}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function resetProfile() {
  if (confirm('Reset your profile? This will clear all data.')) {
    localStorage.clear();
    location.reload();
  }
}

// ─── Log Modal ───────────────────────────────────────────────────────────────
function openLogModal() {
  document.getElementById('log-modal').classList.remove('hidden');
}
function closeLogModal() {
  document.getElementById('log-modal').classList.add('hidden');
}

async function submitLog() {
  const duration = parseInt(document.getElementById('log-duration').value) || 0;
  const calories = parseInt(document.getElementById('log-calories').value) || 0;
  const exercises = parseInt(document.getElementById('log-exercises').value) || 0;
  const notes = document.getElementById('log-notes').value;

  const entry = {
    date: new Date().toLocaleDateString(),
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    duration, calories, exercises_completed: exercises,
    mood: selectedMood, notes
  };

  // Save locally
  const logs = JSON.parse(localStorage.getItem('aromi_logs') || '[]');
  logs.push(entry);
  localStorage.setItem('aromi_logs', JSON.stringify(logs));

  // Try API
  try {
    await fetch(`${API}/log-workout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: USER_ID, ...entry })
    });
  } catch (e) {}

  // Update streak
  document.getElementById('streak-val').textContent = Math.min(logs.length, 7);

  closeLogModal();
  showToast('Workout logged! Keep crushing it 🔥', 'success');

  // Auto-toggle habit
  habitState.workout = true;
  localStorage.setItem('aromi_habits', JSON.stringify(habitState));
  updateHabitUI();
}

// ─── Toast ───────────────────────────────────────────────────────────────────
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type}`;
  setTimeout(() => toast.classList.add('hidden'), 3000);
}
