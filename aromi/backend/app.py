from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import os
import random
from datetime import datetime

app = Flask(__name__, static_folder='../frontend', static_url_path='')
CORS(app)

# ─── In-memory user store ────────────────────────────────────────────────────
user_profiles = {}
chat_histories = {}
workout_logs = {}

# ─── Workout library ─────────────────────────────────────────────────────────
WORKOUTS = {
    "beginner": {
        "weight_loss": [
            {"name": "Jumping Jacks", "sets": 3, "reps": 20, "rest": 30, "calories": 8},
            {"name": "Bodyweight Squats", "sets": 3, "reps": 15, "rest": 45, "calories": 6},
            {"name": "Push-ups (Knee)", "sets": 3, "reps": 10, "rest": 45, "calories": 5},
            {"name": "Walking Lunges", "sets": 2, "reps": 12, "rest": 30, "calories": 7},
            {"name": "Plank Hold", "sets": 3, "reps": "20 sec", "rest": 30, "calories": 3},
        ],
        "muscle_gain": [
            {"name": "Push-ups", "sets": 4, "reps": 12, "rest": 60, "calories": 6},
            {"name": "Dumbbell Rows", "sets": 3, "reps": 10, "rest": 60, "calories": 5},
            {"name": "Goblet Squats", "sets": 3, "reps": 12, "rest": 60, "calories": 7},
            {"name": "Dumbbell Shoulder Press", "sets": 3, "reps": 10, "rest": 60, "calories": 5},
            {"name": "Dumbbell Bicep Curls", "sets": 3, "reps": 12, "rest": 45, "calories": 4},
        ],
        "endurance": [
            {"name": "Brisk Walk", "sets": 1, "reps": "20 min", "rest": 0, "calories": 90},
            {"name": "Step-ups", "sets": 3, "reps": 15, "rest": 30, "calories": 6},
            {"name": "Mountain Climbers", "sets": 3, "reps": 20, "rest": 30, "calories": 8},
            {"name": "High Knees", "sets": 3, "reps": "30 sec", "rest": 30, "calories": 10},
        ],
    },
    "intermediate": {
        "weight_loss": [
            {"name": "Burpees", "sets": 4, "reps": 12, "rest": 45, "calories": 12},
            {"name": "Jump Squats", "sets": 4, "reps": 15, "rest": 45, "calories": 10},
            {"name": "Push-up Variations", "sets": 3, "reps": 15, "rest": 45, "calories": 7},
            {"name": "Sprint Intervals", "sets": 6, "reps": "30 sec", "rest": 60, "calories": 15},
            {"name": "Box Jumps", "sets": 3, "reps": 10, "rest": 60, "calories": 9},
        ],
        "muscle_gain": [
            {"name": "Barbell Squats", "sets": 4, "reps": 8, "rest": 90, "calories": 10},
            {"name": "Bench Press", "sets": 4, "reps": 8, "rest": 90, "calories": 8},
            {"name": "Deadlifts", "sets": 3, "reps": 6, "rest": 120, "calories": 12},
            {"name": "Pull-ups", "sets": 3, "reps": 8, "rest": 90, "calories": 7},
            {"name": "Overhead Press", "sets": 3, "reps": 8, "rest": 90, "calories": 6},
        ],
        "endurance": [
            {"name": "Running", "sets": 1, "reps": "30 min", "rest": 0, "calories": 250},
            {"name": "Cycling", "sets": 1, "reps": "25 min", "rest": 0, "calories": 200},
            {"name": "HIIT Circuit", "sets": 5, "reps": "45 sec", "rest": 15, "calories": 20},
        ],
    },
    "advanced": {
        "weight_loss": [
            {"name": "HIIT Tabata", "sets": 8, "reps": "20 sec", "rest": 10, "calories": 18},
            {"name": "Plyometric Push-ups", "sets": 4, "reps": 12, "rest": 45, "calories": 10},
            {"name": "Pistol Squats", "sets": 3, "reps": 8, "rest": 60, "calories": 8},
            {"name": "Battle Ropes", "sets": 5, "reps": "30 sec", "rest": 30, "calories": 15},
        ],
        "muscle_gain": [
            {"name": "Heavy Deadlifts", "sets": 5, "reps": 5, "rest": 150, "calories": 15},
            {"name": "Weighted Pull-ups", "sets": 4, "reps": 6, "rest": 120, "calories": 9},
            {"name": "Incline Bench Press", "sets": 4, "reps": 6, "rest": 120, "calories": 10},
            {"name": "Bulgarian Split Squats", "sets": 4, "reps": 8, "rest": 90, "calories": 11},
        ],
        "endurance": [
            {"name": "Long Run", "sets": 1, "reps": "60 min", "rest": 0, "calories": 500},
            {"name": "Triathlon Training", "sets": 1, "reps": "45 min", "rest": 0, "calories": 400},
        ],
    }
}

# ─── Nutrition database ───────────────────────────────────────────────────────
MEAL_PLANS = {
    "weight_loss": {
        "breakfast": [
            {"name": "Greek Yogurt Parfait", "calories": 280, "protein": 20, "carbs": 35, "fat": 5, "prep": "5 min"},
            {"name": "Veggie Omelette", "calories": 250, "protein": 18, "carbs": 8, "fat": 14, "prep": "10 min"},
            {"name": "Overnight Oats with Berries", "calories": 310, "protein": 12, "carbs": 52, "fat": 6, "prep": "2 min"},
        ],
        "lunch": [
            {"name": "Grilled Chicken Salad", "calories": 380, "protein": 35, "carbs": 18, "fat": 16, "prep": "15 min"},
            {"name": "Quinoa Buddha Bowl", "calories": 420, "protein": 15, "carbs": 58, "fat": 12, "prep": "20 min"},
            {"name": "Turkey Lettuce Wraps", "calories": 320, "protein": 28, "carbs": 15, "fat": 14, "prep": "10 min"},
        ],
        "dinner": [
            {"name": "Baked Salmon + Veggies", "calories": 450, "protein": 40, "carbs": 20, "fat": 22, "prep": "25 min"},
            {"name": "Stir-fry Tofu & Broccoli", "calories": 380, "protein": 22, "carbs": 35, "fat": 14, "prep": "20 min"},
            {"name": "Chicken Zucchini Noodles", "calories": 360, "protein": 38, "carbs": 18, "fat": 12, "prep": "20 min"},
        ],
        "snacks": [
            {"name": "Apple + Almond Butter", "calories": 190, "protein": 4, "carbs": 25, "fat": 9},
            {"name": "Celery + Hummus", "calories": 120, "protein": 4, "carbs": 14, "fat": 5},
            {"name": "Hard Boiled Eggs (2)", "calories": 140, "protein": 12, "carbs": 1, "fat": 10},
        ],
    },
    "muscle_gain": {
        "breakfast": [
            {"name": "Protein Pancakes", "calories": 520, "protein": 38, "carbs": 58, "fat": 12, "prep": "15 min"},
            {"name": "Eggs & Whole Wheat Toast", "calories": 480, "protein": 28, "carbs": 45, "fat": 18, "prep": "10 min"},
            {"name": "Banana Protein Shake", "calories": 450, "protein": 40, "carbs": 52, "fat": 6, "prep": "3 min"},
        ],
        "lunch": [
            {"name": "Chicken Rice Bowl", "calories": 650, "protein": 48, "carbs": 72, "fat": 14, "prep": "20 min"},
            {"name": "Ground Turkey Pasta", "calories": 680, "protein": 42, "carbs": 75, "fat": 18, "prep": "25 min"},
            {"name": "Tuna Sandwich + Milk", "calories": 590, "protein": 45, "carbs": 55, "fat": 16, "prep": "10 min"},
        ],
        "dinner": [
            {"name": "Steak + Sweet Potato", "calories": 720, "protein": 52, "carbs": 65, "fat": 22, "prep": "30 min"},
            {"name": "Salmon + Brown Rice", "calories": 680, "protein": 48, "carbs": 68, "fat": 20, "prep": "25 min"},
            {"name": "Cottage Cheese + Berries", "calories": 280, "protein": 28, "carbs": 25, "fat": 6, "prep": "2 min"},
        ],
        "snacks": [
            {"name": "Protein Bar", "calories": 220, "protein": 20, "carbs": 25, "fat": 7},
            {"name": "Greek Yogurt + Nuts", "calories": 280, "protein": 18, "carbs": 20, "fat": 12},
            {"name": "Cheese + Crackers", "calories": 250, "protein": 14, "carbs": 22, "fat": 12},
        ],
    },
    "maintenance": {
        "breakfast": [
            {"name": "Avocado Toast + Eggs", "calories": 420, "protein": 18, "carbs": 38, "fat": 22, "prep": "10 min"},
            {"name": "Smoothie Bowl", "calories": 380, "protein": 14, "carbs": 62, "fat": 8, "prep": "5 min"},
        ],
        "lunch": [
            {"name": "Mixed Grain Bowl", "calories": 520, "protein": 22, "carbs": 68, "fat": 16, "prep": "15 min"},
            {"name": "Veggie Wrap", "calories": 480, "protein": 18, "carbs": 60, "fat": 14, "prep": "10 min"},
        ],
        "dinner": [
            {"name": "Mediterranean Plate", "calories": 580, "protein": 32, "carbs": 55, "fat": 24, "prep": "20 min"},
            {"name": "Chicken Curry + Rice", "calories": 620, "protein": 38, "carbs": 72, "fat": 16, "prep": "30 min"},
        ],
        "snacks": [
            {"name": "Mixed Nuts", "calories": 160, "protein": 5, "carbs": 8, "fat": 14},
            {"name": "Fruit Salad", "calories": 110, "protein": 2, "carbs": 28, "fat": 1},
        ],
    }
}

# ─── AI Chat Logic ────────────────────────────────────────────────────────────
def generate_ai_response(message, user_id, profile):
    msg = message.lower()
    name = profile.get("name", "there")
    goal = profile.get("goal", "general fitness")
    fitness_level = profile.get("fitness_level", "beginner")

    greetings = ["hi", "hello", "hey", "good morning", "good evening"]
    workout_keywords = ["workout", "exercise", "training", "gym", "routine", "plan"]
    nutrition_keywords = ["food", "diet", "meal", "eat", "nutrition", "calories", "protein"]
    progress_keywords = ["progress", "weight", "how am i doing", "track", "log"]
    motivation_keywords = ["tired", "unmotivated", "lazy", "give up", "hard", "difficult", "can't"]
    pain_keywords = ["pain", "injury", "hurt", "sore", "ache"]

    if any(g in msg for g in greetings):
        return {
            "message": f"Hey {name}! 👋 Great to see you today. How are you feeling? Ready to crush your {goal.replace('_', ' ')} goals? I'm here to guide you every step of the way!",
            "suggestions": ["Show my workout plan", "What should I eat today?", "Track my progress", "I need motivation"]
        }

    elif any(k in msg for k in pain_keywords):
        return {
            "message": f"I'm sorry to hear you're experiencing discomfort, {name}. 🩺 **Rest is critical** — your body is sending an important signal. Here's what I recommend:\n\n• **Stop the activity** causing pain immediately\n• Apply **ice for 20 min** if it's acute (first 48h)\n• Try **gentle stretching** if it's soreness\n• See a **physiotherapist** if pain persists over 3 days\n\nWould you like me to suggest some **low-impact recovery exercises** instead?",
            "suggestions": ["Show recovery exercises", "Stretching routine", "When can I train again?"]
        }

    elif any(k in msg for k in motivation_keywords):
        quotes = [
            "Every champion was once a contender who refused to give up. 💪",
            "The body achieves what the mind believes. 🧠",
            "Small steps every day lead to massive results. 🚀",
            "Progress, not perfection. You're doing amazing! ⭐"
        ]
        return {
            "message": f"I hear you, {name}. Those feelings are completely normal — every athlete goes through them! 💙\n\n**\"{random.choice(quotes)}\"**\n\nRemember: You've already taken the hardest step by showing up. Even a **10-minute workout** today is infinitely better than zero. Your {goal.replace('_', ' ')} journey is a marathon, not a sprint.\n\nWhat's holding you back today? Let's solve it together! 🤝",
            "suggestions": ["Quick 10-min workout", "Show my progress", "Adjust my plan"]
        }

    elif any(k in msg for k in workout_keywords):
        return {
            "message": f"Perfect timing, {name}! 🏋️ Based on your **{fitness_level}** level and **{goal.replace('_', ' ')}** goal, I've prepared today's personalized workout. Remember to warm up for 5 minutes first!\n\n⏱️ **Estimated duration:** 35-45 minutes\n🔥 **Estimated calories burned:** 280-350 kcal\n\nHead to the **Workout tab** to see your full plan with sets, reps, and rest times. Ready to go?",
            "suggestions": ["Open workout plan", "I need an easier workout", "Add more intensity", "Skip today"]
        }

    elif any(k in msg for k in nutrition_keywords):
        return {
            "message": f"Nutrition is 70% of your results, {name}! 🥗 Based on your **{goal.replace('_', ' ')}** goal, here's your daily target:\n\n📊 **Daily Calorie Target:** {'1,400-1,600' if 'loss' in goal else '2,800-3,200' if 'gain' in goal else '2,000-2,200'} kcal\n🥩 **Protein:** {'120-140g' if 'gain' in goal else '80-100g'}\n🌾 **Carbs:** {'180-220g' if 'gain' in goal else '120-150g'}\n🥑 **Healthy Fats:** {'55-70g'}\n\nCheck the **Nutrition tab** for your personalized meal plan with prep times and macros. Want specific recipe ideas?",
            "suggestions": ["Show meal plan", "Vegetarian options", "Quick meal ideas", "Track my meals"]
        }

    elif any(k in msg for k in progress_keywords):
        return {
            "message": f"Let's review your journey, {name}! 📈\n\nYour consistency is your superpower. Check the **Progress tab** to see:\n\n✅ Workouts completed this week\n📉 Trend toward your {goal.replace('_', ' ')} goal\n🏆 Personal records broken\n💧 Hydration & sleep averages\n\nWant to **log today's stats** or see a detailed breakdown?",
            "suggestions": ["Log today's workout", "See weekly summary", "Update my measurements", "Set new goal"]
        }

    elif "water" in msg or "hydrat" in msg:
        return {
            "message": f"Hydration is crucial, {name}! 💧 The golden rule:\n\n**Your daily water goal:** {round(float(profile.get('weight', 70)) * 0.033, 1)} liters\n\n🕗 **Morning:** 500ml right after waking\n🏋️ **Pre-workout:** 400ml (1-2h before)\n⚡ **During workout:** 150-200ml every 20 min\n🌙 **Evening:** Space remaining intake before 8pm\n\n**Pro tip:** Add lemon or cucumber for electrolytes! 🍋",
            "suggestions": ["Log water intake", "Electrolyte tips", "Show today's plan"]
        }

    elif "sleep" in msg or "rest" in msg or "recover" in msg:
        return {
            "message": f"Sleep is your secret weapon, {name}! 😴 During sleep your body:\n\n🔧 **Repairs muscle tissue** from workouts\n⚡ **Restores energy** glycogen stores\n🧠 **Consolidates** motor skills & memory\n💪 **Releases growth hormone** (peak at 11pm-1am)\n\n**Optimal for your goals:**\n• 7-9 hours minimum\n• Consistent sleep/wake schedule\n• Cool, dark room (18-20°C)\n• No screens 30 min before bed\n\nAre you getting enough quality sleep?",
            "suggestions": ["Show recovery tips", "Adjust training load", "Sleep tracking tips"]
        }

    else:
        responses = [
            f"That's a great question, {name}! Based on your {goal.replace('_', ' ')} goal and {fitness_level} fitness level, I'd recommend focusing on consistency above all. What specific aspect of your wellness journey would you like to explore — workouts, nutrition, or recovery?",
            f"I'm here to help you achieve your {goal.replace('_', ' ')} goals, {name}! 🎯 Every question brings you closer to your best self. Would you like personalized workout advice, nutrition guidance, or help tracking your progress?",
            f"Great to chat, {name}! Your dedication to {goal.replace('_', ' ')} is inspiring. I can help you with customized workout plans, meal strategies, and progress tracking. What would be most helpful right now?",
        ]
        return {
            "message": random.choice(responses),
            "suggestions": ["Show workout plan", "Nutrition advice", "Check my progress", "Set a new goal"]
        }

# ─── API Routes ───────────────────────────────────────────────────────────────

@app.route('/')
def index():
    return send_from_directory('../frontend', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('../frontend', path)

@app.route('/api/profile', methods=['POST'])
def save_profile():
    data = request.json
    uid = data.get('user_id', 'default')
    user_profiles[uid] = data
    
    # Calculate BMI and daily calories
    weight = float(data.get('weight', 70))
    height = float(data.get('height', 170))
    age = int(data.get('age', 25))
    gender = data.get('gender', 'male')
    activity = data.get('activity_level', 'moderate')
    goal = data.get('goal', 'maintenance')
    
    bmi = weight / ((height / 100) ** 2)
    
    # Mifflin-St Jeor BMR
    if gender == 'male':
        bmr = 10 * weight + 6.25 * height - 5 * age + 5
    else:
        bmr = 10 * weight + 6.25 * height - 5 * age - 161
    
    activity_multipliers = {
        'sedentary': 1.2, 'light': 1.375, 'moderate': 1.55,
        'active': 1.725, 'very_active': 1.9
    }
    tdee = bmr * activity_multipliers.get(activity, 1.55)
    
    if 'loss' in goal:
        target_calories = tdee - 500
    elif 'gain' in goal:
        target_calories = tdee + 300
    else:
        target_calories = tdee
    
    return jsonify({
        "success": True,
        "bmi": round(bmi, 1),
        "bmi_category": "Underweight" if bmi < 18.5 else "Normal" if bmi < 25 else "Overweight" if bmi < 30 else "Obese",
        "daily_calories": round(target_calories),
        "bmr": round(bmr),
        "message": f"Profile saved! Your BMI is {round(bmi, 1)} and daily calorie target is {round(target_calories)} kcal."
    })

@app.route('/api/profile/<user_id>', methods=['GET'])
def get_profile(user_id):
    profile = user_profiles.get(user_id, {})
    return jsonify(profile)

@app.route('/api/workout', methods=['POST'])
def get_workout():
    data = request.json
    uid = data.get('user_id', 'default')
    profile = user_profiles.get(uid, {})
    
    level = profile.get('fitness_level', 'beginner')
    goal = profile.get('goal', 'weight_loss')
    
    # Map goals
    goal_map = {
        'weight_loss': 'weight_loss',
        'muscle_gain': 'muscle_gain',
        'endurance': 'endurance',
        'maintenance': 'weight_loss',
        'flexibility': 'endurance'
    }
    mapped_goal = goal_map.get(goal, 'weight_loss')
    
    exercises = WORKOUTS.get(level, WORKOUTS['beginner']).get(mapped_goal, [])
    
    total_calories = sum(e.get('calories', 5) * (e.get('sets', 1) if isinstance(e.get('reps'), str) else e.get('sets', 1)) for e in exercises)
    
    day_names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    today = day_names[datetime.now().weekday()]
    
    return jsonify({
        "success": True,
        "day": today,
        "level": level,
        "goal": goal.replace('_', ' ').title(),
        "exercises": exercises,
        "total_exercises": len(exercises),
        "estimated_calories": total_calories * 3,
        "estimated_duration": len(exercises) * 8,
        "warmup": ["Light jogging in place — 2 min", "Arm circles — 30 sec each", "Hip rotations — 30 sec", "Dynamic leg swings — 1 min"],
        "cooldown": ["Full body stretch — 3 min", "Deep breathing — 1 min", "Foam rolling (optional) — 5 min"]
    })

@app.route('/api/nutrition', methods=['POST'])
def get_nutrition():
    data = request.json
    uid = data.get('user_id', 'default')
    profile = user_profiles.get(uid, {})
    
    goal = profile.get('goal', 'maintenance')
    goal_map = {'weight_loss': 'weight_loss', 'muscle_gain': 'muscle_gain'}
    plan_key = goal_map.get(goal, 'maintenance')
    
    plan = MEAL_PLANS.get(plan_key, MEAL_PLANS['maintenance'])
    
    # Pick one from each category
    daily_plan = {
        "breakfast": random.choice(plan['breakfast']),
        "lunch": random.choice(plan['lunch']),
        "dinner": random.choice(plan['dinner']),
        "snack": random.choice(plan['snacks'])
    }
    
    total_cals = sum(m['calories'] for m in daily_plan.values())
    total_protein = sum(m['protein'] for m in daily_plan.values())
    total_carbs = sum(m['carbs'] for m in daily_plan.values())
    total_fat = sum(m['fat'] for m in daily_plan.values())
    
    return jsonify({
        "success": True,
        "goal": goal.replace('_', ' ').title(),
        "daily_plan": daily_plan,
        "totals": {
            "calories": total_cals,
            "protein": total_protein,
            "carbs": total_carbs,
            "fat": total_fat
        },
        "hydration_goal": round(float(profile.get('weight', 70)) * 0.033, 1),
        "tips": [
            "Eat protein within 30 min post-workout",
            "Space meals 3-4 hours apart",
            "Include fiber with every meal",
            "Avoid processed sugars after 6pm"
        ]
    })

@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.json
    uid = data.get('user_id', 'default')
    message = data.get('message', '')
    
    if uid not in chat_histories:
        chat_histories[uid] = []
    
    profile = user_profiles.get(uid, {"name": "Champion", "goal": "general fitness", "fitness_level": "beginner", "weight": 70})
    response = generate_ai_response(message, uid, profile)
    
    chat_histories[uid].append({"role": "user", "content": message, "time": datetime.now().strftime("%H:%M")})
    chat_histories[uid].append({"role": "assistant", "content": response["message"], "time": datetime.now().strftime("%H:%M")})
    
    return jsonify({
        "success": True,
        "response": response["message"],
        "suggestions": response.get("suggestions", []),
        "timestamp": datetime.now().strftime("%H:%M")
    })

@app.route('/api/log-workout', methods=['POST'])
def log_workout():
    data = request.json
    uid = data.get('user_id', 'default')
    
    if uid not in workout_logs:
        workout_logs[uid] = []
    
    log_entry = {
        "date": datetime.now().strftime("%Y-%m-%d"),
        "time": datetime.now().strftime("%H:%M"),
        "duration": data.get('duration', 0),
        "calories": data.get('calories', 0),
        "exercises_completed": data.get('exercises_completed', 0),
        "mood": data.get('mood', 'good'),
        "notes": data.get('notes', '')
    }
    workout_logs[uid].append(log_entry)
    
    return jsonify({"success": True, "message": "Workout logged successfully!", "entry": log_entry})

@app.route('/api/progress/<user_id>', methods=['GET'])
def get_progress(user_id):
    logs = workout_logs.get(user_id, [])
    total_workouts = len(logs)
    total_calories = sum(l.get('calories', 0) for l in logs)
    total_duration = sum(l.get('duration', 0) for l in logs)
    
    # Generate mock weekly data for charts
    weekly_data = []
    days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    for i, day in enumerate(days):
        weekly_data.append({
            "day": day,
            "calories": random.randint(200, 450) if i < 5 else random.randint(0, 200),
            "duration": random.randint(20, 55) if i < 5 else random.randint(0, 30),
            "completed": random.choice([True, True, True, False]) if i < datetime.now().weekday() else False
        })
    
    return jsonify({
        "success": True,
        "stats": {
            "total_workouts": total_workouts,
            "total_calories_burned": total_calories,
            "total_duration_mins": total_duration,
            "current_streak": min(total_workouts, 7),
            "longest_streak": max(total_workouts, 1),
            "weekly_goal_progress": min(total_workouts / 5 * 100, 100)
        },
        "weekly_data": weekly_data,
        "recent_logs": logs[-5:] if logs else []
    })

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({"status": "ok", "version": "1.0.0", "name": "AroMi AI Agent"})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
