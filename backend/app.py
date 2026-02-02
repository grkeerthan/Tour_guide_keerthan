import os
import json
import requests
from flask import Flask, request, jsonify, session
from flask_cors import CORS
from dotenv import load_dotenv
from database import db

# Load dotenv from project-level env/.env to reflect separated environment folder
dotenv_path = os.path.join(os.path.dirname(__file__), '..', 'env', '.env')
load_dotenv(dotenv_path)

app = Flask(__name__)
app.secret_key = os.urandom(24)  # Secret key for sessions
CORS(app, supports_credentials=True, origins="*")

# In a real development environment, the API key is never hardcoded.
# It is stored in a .env file and loaded via environment variables.
AI_PROVIDER = os.getenv("AI_PROVIDER", "gemini").lower()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent"
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama3-70b-8192")

def extract_json(text):
    """Parse JSON from model output, handling markdown-wrapped responses."""
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1 and end > start:
            return json.loads(text[start : end + 1])
        raise

# Authentication routes
@app.route('/api/register', methods=['POST'])
def register():
    """Register a new user"""
    data = request.json
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    
    if not all([username, email, password]):
        return jsonify({"error": "All fields are required"}), 400
    
    user_id = db.create_user(username, email, password)
    if user_id:
        return jsonify({"success": True, "user_id": user_id})
    else:
        return jsonify({"error": "Username or email already exists"}), 400

@app.route('/api/login', methods=['POST'])
def login():
    """Login user"""
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if not all([username, password]):
        return jsonify({"error": "Username and password are required"}), 400
    
    user = db.authenticate_user(username, password)
    if user:
        session['user_id'] = user[0]
        session['username'] = user[1]
        return jsonify({
            "success": True, 
            "user": {"id": user[0], "username": user[1], "email": user[2]}
        })
    else:
        return jsonify({"error": "Invalid username or password"}), 401

@app.route('/api/logout', methods=['POST'])
def logout():
    """Logout user"""
    session.clear()
    return jsonify({"success": True})

@app.route('/api/user', methods=['GET'])
def get_user():
    """Get current user info"""
    if 'user_id' not in session:
        return jsonify({"error": "Not logged in"}), 401
    
    return jsonify({
        "user": {
            "id": session['user_id'],
            "username": session['username']
        }
    })

# Booking routes
@app.route('/api/bookings', methods=['GET'])
def get_bookings():
    """Get user's bookings"""
    if 'user_id' not in session:
        return jsonify({"error": "Not logged in"}), 401
    
    favorites_only = request.args.get('favorites', 'false').lower() == 'true'
    bookings = db.get_user_bookings(session['user_id'], favorites_only)
    
    booking_list = []
    for booking in bookings:
        booking_list.append({
            "id": booking[0],
            "task": booking[1],
            "cost": booking[2],
            "type": booking[3],
            "destination": booking[4],
            "is_favorite": bool(booking[5])
        })
    
    return jsonify({"bookings": booking_list})

@app.route('/api/bookings', methods=['POST'])
def add_booking():
    """Add a new booking"""
    if 'user_id' not in session:
        return jsonify({"error": "Not logged in"}), 401
    
    data = request.json
    task = data.get('task')
    cost = data.get('cost')
    type = data.get('type')
    destination = data.get('destination')
    is_favorite = data.get('is_favorite', False)
    
    if not all([task, cost, type]):
        return jsonify({"error": "Task, cost, and type are required"}), 400
    
    booking_id = db.add_booking(
        session['user_id'], task, cost, type, destination, is_favorite=is_favorite
    )
    
    return jsonify({"success": True, "booking_id": booking_id})

@app.route('/api/bookings/<int:booking_id>/favorite', methods=['PUT'])
def toggle_favorite(booking_id):
    """Toggle favorite status of a booking"""
    if 'user_id' not in session:
        return jsonify({"error": "Not logged in"}), 401
    
    new_status = db.toggle_favorite(booking_id, session['user_id'])
    if new_status is not None:
        return jsonify({"success": True, "is_favorite": new_status})
    else:
        return jsonify({"error": "Booking not found"}), 404

@app.route('/api/bookings/<int:booking_id>', methods=['DELETE'])
def delete_booking(booking_id):
    """Delete a booking"""
    if 'user_id' not in session:
        return jsonify({"error": "Not logged in"}), 401
    
    success = db.delete_booking(booking_id, session['user_id'])
    if success:
        return jsonify({"success": True})
    else:
        return jsonify({"error": "Booking not found"}), 404

@app.route('/api/itinerary', methods=['POST'])
def generate_itinerary():
    """
    Handles secure communication between the frontend and the AI provider.
    By using a backend, we protect the API key from being exposed to the client.
    """
    if AI_PROVIDER == "groq" and not GROQ_API_KEY:
        return jsonify({"error": "Please set your GROQ_API_KEY in the .env file"}), 500
    if AI_PROVIDER == "gemini" and not GEMINI_API_KEY:
        return jsonify({"error": "Please set your GEMINI_API_KEY in the .env file"}), 500

    data = request.json
    destination = data.get('destination')
    days = data.get('days')

    prompt = (
        f"Plan a {days}-day trip to {destination}. "
        "Respond ONLY in JSON with this structure: "
        "{{\"title\":\"Trip Title\",\"weather\":\"Sunny\","
        "\"vibe\":\"Relaxed\",\"days\":[{{\"label\":\"Day 1\","
        "\"items\":[{{\"task\":\"Visit Spot\",\"cost\":50,\"type\":\"culture\"}}]}}]}}"
    )

    try:
        def call_groq():
            payload = {
                "model": GROQ_MODEL,
                "messages": [
                    {"role": "system", "content": "You output only valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                "temperature": 0.3
            }
            response = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json"
                },
                json=payload,
                timeout=60
            )
            response.raise_for_status()
            result = response.json()
            content_text = result["choices"][0]["message"]["content"]
            print(f"[Groq raw response] {content_text[:200]}")
            return extract_json(content_text)

        def call_gemini():
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"responseMimeType": "application/json"}
            }
            response = requests.post(f"{GEMINI_ENDPOINT}?key={GEMINI_API_KEY}", json=payload, timeout=60)
            response.raise_for_status()
            result = response.json()
            content_text = result['candidates'][0]['content']['parts'][0]['text']
            print(f"[Gemini raw response] {content_text[:200]}")
            return extract_json(content_text)

        if AI_PROVIDER == "gemini":
            try:
                itinerary_data = call_gemini()
            except Exception:
                if GROQ_API_KEY:
                    itinerary_data = call_groq()
                else:
                    raise
        else:
            try:
                itinerary_data = call_groq()
            except Exception:
                if GEMINI_API_KEY:
                    itinerary_data = call_gemini()
                else:
                    raise

        if 'user_id' in session:
            db.save_itinerary(session['user_id'], destination, days, itinerary_data)

        return jsonify({
            "candidates": [
                {"content": {"parts": [{"text": json.dumps(itinerary_data)}]}}
            ]
        })
    except Exception as e:
        print(f"[Itinerary error] {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)