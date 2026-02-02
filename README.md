# ItinerAI - Smart Travel Planner

A modern AI-powered travel itinerary generator with beautiful glassmorphism UI and secure booking management.

## Features

- **AI-Powered Planning**: Generate personalized travel itineraries using Google's Gemini AI
- **Beautiful UI**: Modern glassmorphism design with responsive layout
- **Secure Backend**: Option to use Flask backend for API key protection
- **Booking Management**: Save and manage your travel selections
- **Export Options**: Copy or download your itineraries
- **Local Storage**: Persistent booking data across sessions

## Quick Start

### Option 1: Frontend Only (Demo Mode)

1. Open `index.html` in your browser
2. Add your Gemini API key to `app.js` in the config object:
   ```javascript
   const config = {
       apiKey: "YOUR_GEMINI_API_KEY_HERE",
       useBackend: false
   };
   ```

### Option 2: Full Stack (Recommended)

1. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Set up your API key:**
   - Open `.env` file
   - Replace `YOUR_API_KEY_HERE` with your actual Gemini API key

3. **Configure frontend to use backend:**
   - In `app.js`, set `useBackend: true`

4. **Run the backend server:**
   ```bash
   python app.py
   ```

5. **Open the application:**
   - Open `index.html` in your browser
   - The app will now communicate with your local backend server

## Configuration

### API Key Setup

You have two options for API key configuration:

1. **Frontend (Demo)**: Add key directly to `app.js`
2. **Backend (Secure)**: Add key to `.env` file and use the Flask server

### Backend Configuration

The Flask server runs on `http://localhost:5000` by default. You can modify this in `app.py`.

## File Structure

```
itinerai/
├── index.html          # Main HTML structure
├── styles.css          # Styling and glassmorphism effects
├── app.js             # Frontend JavaScript logic
├── app.py             # Flask backend server
├── .env               # Environment variables (API key)
├── requirements.txt   # Python dependencies
└── README.md         # This file
```

## Features Details

### Responsive Design
- Mobile-first approach with breakpoints at 768px and 1024px
- Stacked layout on mobile, sidebar layout on desktop
- Touch-friendly buttons and interactions

### Local Storage
- Bookings persist across browser sessions
- Cart count updates in real-time
- Data stored in `localStorage` under `itinerai_bookings`

### Export Functionality
- **Copy to Clipboard**: Formats itinerary as plain text
- **Download**: Saves itinerary as a text file

### Security Features
- Backend option prevents API key exposure
- Environment variable management
- CORS-ready Flask configuration

## Getting a Gemini API Key

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the key to your `.env` file or `app.js` config

## Browser Compatibility

- Chrome/Edge 88+
- Firefox 85+
- Safari 14+

## Development

To modify the application:

1. **Styles**: Edit `styles.css` for visual changes
2. **Logic**: Modify `app.js` for frontend behavior
3. **Backend**: Update `app.py` for server-side changes
4. **Structure**: Adjust `index.html` for layout modifications

## Troubleshooting

**API Key Issues:**
- Ensure your Gemini API key is valid
- Check if you've exceeded API quota
- Verify the key is properly loaded

**Backend Issues:**
- Ensure all dependencies are installed
- Check if port 5000 is available
- Verify `.env` file exists and is readable

**Frontend Issues:**
- Check browser console for errors
- Ensure all files are in the same directory
- Verify CDN links are accessible

## License

This project is for educational purposes. Please ensure you comply with Google's Gemini API terms of service.
