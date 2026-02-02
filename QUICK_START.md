# 🚀 Quick Start Guide - ItinerAI

## ✅ Application is Ready to Run!

The application has been fixed and is now working with demo mode enabled.

### 🎯 Option 1: Demo Mode (Works Immediately)

1. **Open the application:**
   ```bash
   # Double-click index.html or open it in your browser
   ```

2. **Test it:**
   - Enter any destination (e.g., "Paris", "Tokyo", "New York")
   - Select duration (1, 3, 5, 7, or 10 days)
   - Click "Generate Itinerary"
   - **It will work immediately with sample data!**

### 🔧 Option 2: Full API Mode (Requires Gemini API Key)

1. **Get your API key:**
   - Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Create a new API key

2. **Configure the app:**
   - Open `app.js`
   - Change `demoMode: true` to `demoMode: false`
   - Add your API key: `apiKey: "YOUR_ACTUAL_API_KEY"`

3. **Or use the secure backend:**
   - Add your API key to `.env` file: `GEMINI_API_KEY=your_key_here`
   - Install dependencies: `pip install -r requirements.txt`
   - Run backend: `python app.py`
   - In `app.js`, set `useBackend: true`

### 🎮 What Works Now

✅ **Demo Mode**: Generate sample itineraries immediately  
✅ **Beautiful UI**: Glassmorphism design with animations  
✅ **Booking System**: Save activities to your wallet  
✅ **Local Storage**: Bookings persist after refresh  
✅ **Copy/Download**: Export your itineraries  
✅ **Responsive**: Works on mobile and desktop  
✅ **Error Handling**: User-friendly error messages  

### 🎨 Features You Can Test

- **Generate Itineraries**: Try different destinations and durations
- **Secure Bookings**: Click "SECURE" on activities to save them
- **View Wallet**: Check your saved bookings in the cart
- **Copy Itinerary**: Use the copy button to share your plan
- **Download**: Save your itinerary as a text file
- **Responsive Design**: Resize browser to see mobile/desktop layouts

### 🐛 Troubleshooting

**If something doesn't work:**
1. Make sure all files are in the same folder
2. Check browser console (F12) for errors
3. Ensure you're opening `index.html` (not app.jsx)
4. For API mode, verify your API key is valid

**Files you should have:**
- ✅ index.html (main application)
- ✅ app.js (frontend logic - FIXED)
- ✅ styles.css (styling)
- ✅ app.py (backend server - FIXED)
- ✅ .env (API key configuration)
- ✅ requirements.txt (Python dependencies)

### 🎉 Ready to Go!

The application is now fully functional. Just open `index.html` and start planning your dream vacation!
