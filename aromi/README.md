# 🏋️ AroMi — Adaptive Health & Wellness AI Agent

> A full-stack AI-powered wellness coaching platform with personalized fitness plans, adaptive nutrition guidance, and conversational AI coaching.

---

## ✨ Features

- **AI Coach Chat** — Conversational agent that adapts responses based on your profile, goals, and health conditions
- **Personalized Workout Plans** — Dynamic exercise routines by fitness level (Beginner/Intermediate/Advanced) and goal
- **Adaptive Nutrition Guidance** — Daily meal plans with full macro breakdowns tailored to your goals
- **Progress Tracking** — Weekly charts, streak tracking, habit logging, and achievement system
- **Smart Onboarding** — 4-step profile builder that powers all personalization
- **Habit Tracker** — Daily wellness checklist with visual week overview
- **Hydration Tracker** — Visual glass-by-glass water tracker
- **BMI & Calorie Calculator** — Mifflin-St Jeor formula for precise targets
- **Liquid Glass UI** — Stunning frosted glass aesthetic with ambient animations

---

## 🚀 Quick Start

### 1. Backend (Flask)

```bash
cd backend
pip install -r requirements.txt
python app.py
```

Backend runs at `http://localhost:5000`

### 2. Frontend

Open `frontend/index.html` in your browser directly, **or** serve via the Flask backend:

```bash
# With Flask running, visit:
http://localhost:5000
```

> **Note:** The app works fully offline with smart fallbacks — no API key needed!

---

## 📁 Project Structure

```
aromi/
├── backend/
│   ├── app.py              # Flask API server
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # Main app (single page)
│   ├── css/
│   │   └── style.css       # Liquid glass design system
│   └── js/
│       └── app.js          # Full app logic
└── README.md
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/profile` | Save/update user profile + calculate BMI & calories |
| GET | `/api/profile/:id` | Fetch user profile |
| POST | `/api/workout` | Generate personalized workout plan |
| POST | `/api/nutrition` | Generate daily meal plan |
| POST | `/api/chat` | Send message to AI coach |
| POST | `/api/log-workout` | Log completed workout |
| GET | `/api/progress/:id` | Get progress stats & charts data |
| GET | `/api/health` | Health check |

---

## 🎨 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML5, CSS3, Vanilla JS |
| Backend | Python, Flask, Flask-CORS |
| AI Logic | Rule-based NLP + contextual response engine |
| Design | Liquid Glass + Backdrop Filter + CSS Animations |
| Fonts | Syne (headings) + DM Sans (body) |
| Storage | LocalStorage (client) + In-memory (server) |

---

## 🧠 AI Capabilities

The AroMi AI Coach handles:
- **Greeting & motivation** — Personalized welcome messages
- **Workout guidance** — Exercise recommendations based on level & goal
- **Nutrition advice** — Macro targets, meal timing, food recommendations
- **Health conditions** — Safe modifications for injuries and conditions
- **Hydration & sleep** — Science-backed recommendations
- **Progress feedback** — Motivational progress updates
- **Adaptive suggestions** — Context-aware quick reply buttons

---

## 🏆 Hackathon Highlights

1. **Full-stack working solution** — Not just a prototype
2. **Zero API key dependency** — Works completely offline
3. **Genuine personalization** — BMI, TDEE, Mifflin-St Jeor calculations
4. **Production-grade UI** — Liquid glass design worthy of App Store
5. **Extensible architecture** — Easy to plug in GPT-4/Claude API for real AI

---

## 🔮 Future Enhancements (Roadmap)

- [ ] Integration with Claude/GPT-4 for real LLM conversations
- [ ] Wearable device sync (Apple Health, Fitbit)
- [ ] Computer vision exercise form checker
- [ ] Social features & challenges
- [ ] React Native mobile app
- [ ] PostgreSQL persistent storage
- [ ] JWT authentication

---

*Built with ❤️ for the AroMi Hackathon*
