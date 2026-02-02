import sqlite3
import hashlib
import os
from datetime import datetime

class Database:
    def __init__(self, db_path="itinerai.db"):
        self.db_path = db_path
        self.init_database()
    
    def init_database(self):
        """Initialize database tables"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Users table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Itineraries table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS itineraries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                destination TEXT NOT NULL,
                days INTEGER NOT NULL,
                title TEXT NOT NULL,
                weather TEXT,
                vibe TEXT,
                itinerary_data TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        ''')
        
        # Bookings table (replaces localStorage)
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS bookings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                task TEXT NOT NULL,
                cost REAL NOT NULL,
                type TEXT NOT NULL,
                destination TEXT,
                itinerary_id INTEGER,
                is_favorite BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id),
                FOREIGN KEY (itinerary_id) REFERENCES itineraries (id)
            )
        ''')
        
        conn.commit()
        conn.close()
    
    def hash_password(self, password):
        """Hash password using SHA-256"""
        return hashlib.sha256(password.encode()).hexdigest()
    
    def create_user(self, username, email, password):
        """Create a new user"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            password_hash = self.hash_password(password)
            cursor.execute('''
                INSERT INTO users (username, email, password_hash)
                VALUES (?, ?, ?)
            ''', (username, email, password_hash))
            conn.commit()
            return cursor.lastrowid
        except sqlite3.IntegrityError:
            return None
        finally:
            conn.close()
    
    def authenticate_user(self, username, password):
        """Authenticate user login"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        password_hash = self.hash_password(password)
        cursor.execute('''
            SELECT id, username, email FROM users 
            WHERE username = ? AND password_hash = ?
        ''', (username, password_hash))
        
        user = cursor.fetchone()
        conn.close()
        return user
    
    def save_itinerary(self, user_id, destination, days, itinerary_data):
        """Save generated itinerary"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO itineraries (user_id, destination, days, title, weather, vibe, itinerary_data)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (
            user_id, 
            destination, 
            days,
            itinerary_data.get('title', f'{days}-Day {destination} Trip'),
            itinerary_data.get('weather', 'Unknown'),
            itinerary_data.get('vibe', 'Unknown'),
            str(itinerary_data)
        ))
        
        itinerary_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return itinerary_id
    
    def add_booking(self, user_id, task, cost, type, destination=None, itinerary_id=None, is_favorite=False):
        """Add a booking for a user"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO bookings (user_id, task, cost, type, destination, itinerary_id, is_favorite)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (user_id, task, cost, type, destination, itinerary_id, is_favorite))
        
        booking_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return booking_id
    
    def get_user_bookings(self, user_id, favorites_only=False):
        """Get user's bookings"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        if favorites_only:
            cursor.execute('''
                SELECT id, task, cost, type, destination, is_favorite 
                FROM bookings 
                WHERE user_id = ? AND is_favorite = TRUE
                ORDER BY created_at DESC
            ''', (user_id,))
        else:
            cursor.execute('''
                SELECT id, task, cost, type, destination, is_favorite 
                FROM bookings 
                WHERE user_id = ?
                ORDER BY created_at DESC
            ''', (user_id,))
        
        bookings = cursor.fetchall()
        conn.close()
        return bookings
    
    def toggle_favorite(self, booking_id, user_id):
        """Toggle favorite status of a booking"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Check if booking belongs to user
        cursor.execute('SELECT is_favorite FROM bookings WHERE id = ? AND user_id = ?', (booking_id, user_id))
        result = cursor.fetchone()
        
        if result:
            new_status = not result[0]
            cursor.execute('''
                UPDATE bookings SET is_favorite = ? WHERE id = ?
            ''', (new_status, booking_id))
            conn.commit()
            conn.close()
            return new_status
        else:
            conn.close()
            return None
    
    def delete_booking(self, booking_id, user_id):
        """Delete a booking"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('DELETE FROM bookings WHERE id = ? AND user_id = ?', (booking_id, user_id))
        affected_rows = cursor.rowcount
        conn.commit()
        conn.close()
        return affected_rows > 0
    
    def get_user_itineraries(self, user_id):
        """Get user's saved itineraries"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, destination, days, title, weather, vibe, created_at
            FROM itineraries 
            WHERE user_id = ?
            ORDER BY created_at DESC
        ''', (user_id,))
        
        itineraries = cursor.fetchall()
        conn.close()
        return itineraries

# Initialize database instance
db = Database()
