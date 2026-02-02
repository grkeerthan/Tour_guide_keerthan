/**
 * ItinerAI | Core Application Logic
 * Developer: AI System
 */

// If running under Node (server-side tooling or local dev), try to load dotenv
// and prefer environment variables for sensitive keys. This block is safe to
// leave in the client bundle since it no-ops in browser environments.
var NODE_GEMINI_KEY = null;
var NODE_BACKEND_URL = null;
try {
    if (typeof process !== 'undefined' && process.env) {
        // Attempt to require dotenv if available (local dev only)
        if (typeof require === 'function') {
            try { require('dotenv').config(); } catch (e) { /* dotenv not installed in this environment */ }
        }
        NODE_GEMINI_KEY = process.env.GEMINI_API_KEY || process.env.GEMINI_KEY || null;
        NODE_BACKEND_URL = process.env.BACKEND_URL || process.env.API_BACKEND_URL || null;
    }
} catch (e) {
    // No-op when running in strict browser environments
}

const config = {
    apiKey: NODE_GEMINI_KEY || "", // Backend-only mode; prefer env var when available
    endpoint: "",
    useBackend: true, // Use database backend
    backendUrl: NODE_BACKEND_URL || "http://localhost:5000/api",
    demoMode: false // Use real AI via backend
};

const state = {
    currentDays: 3,
    bookings: [],
    activeView: 'home',
    currentItinerary: null,
    currentUser: null,
    currentTab: 'all' // 'all' or 'favorites'
};

/**
 * AUTHENTICATION CONTROLLER
 */
const auth = {
    async checkAuth() {
        const userStr = sessionStorage.getItem('user');
        if (userStr) {
            state.currentUser = JSON.parse(userStr);
            this.updateUI();
            return true;
        }
        return false;
    },

    updateUI() {
        const userInfo = document.getElementById('userInfo');
        const authButtons = document.getElementById('authButtons');
        const username = document.getElementById('username');

        if (state.currentUser) {
            userInfo.classList.remove('hidden');
            authButtons.classList.add('hidden');
            username.textContent = state.currentUser.username;
        } else {
            userInfo.classList.add('hidden');
            authButtons.classList.remove('hidden');
        }
    },

    async logout() {
        try {
            await fetch(`${config.backendUrl}/logout`, {
                method: 'POST'
            });
        } catch (error) {
            console.log('Logout error:', error);
        }
        
        sessionStorage.removeItem('user');
        state.currentUser = null;
        state.bookings = [];
        this.updateUI();
        router.navigate('home');
    }
};

/**
 * BOOKING CONTROLLER
 */
const bookingController = {
    async loadBookings(favoritesOnly = false) {
        if (!state.currentUser) {
            console.log('[loadBookings] No current user; skipping');
            return;
        }

        try {
            const response = await fetch(`${config.backendUrl}/bookings${favoritesOnly ? '?favorites=true' : ''}`);
            
            if (response.ok) {
                const data = await response.json();
                state.bookings = data.bookings;
                this.updateBadge();
                return data.bookings;
            } else if (response.status === 401) {
                console.log('[loadBookings] 401 Unauthorized; user may need to log in again');
            }
        } catch (error) {
            console.error('Failed to load bookings:', error);
        }
        return [];
    },

    async addBooking(item, destination = null) {
        if (!state.currentUser) {
            app.showError('Please login to save bookings');
            return null;
        }

        try {
            const response = await fetch(`${config.backendUrl}/bookings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    task: item.task,
                    cost: item.cost,
                    type: item.type,
                    destination: destination,
                    is_favorite: false
                })
            });

            if (response.ok) {
                const data = await response.json();
                this.loadBookings(state.currentTab === 'favorites');
                return data.booking_id;
            }
        } catch (error) {
            console.error('Failed to add booking:', error);
        }
        return null;
    },

    async toggleFavorite(bookingId) {
        if (!state.currentUser) return;

        try {
            const response = await fetch(`${config.backendUrl}/bookings/${bookingId}/favorite`, {
                method: 'PUT'
            });

            if (response.ok) {
                const data = await response.json();
                this.loadBookings(state.currentTab === 'favorites');
                return data.is_favorite;
            }
        } catch (error) {
            console.error('Failed to toggle favorite:', error);
        }
        return null;
    },

    async deleteBooking(bookingId) {
        if (!state.currentUser) return false;

        try {
            const response = await fetch(`${config.backendUrl}/bookings/${bookingId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.loadBookings(state.currentTab === 'favorites');
                return true;
            }
        } catch (error) {
            console.error('Failed to delete booking:', error);
        }
        return false;
    },

    updateBadge() {
        const badge = document.getElementById('cart-count');
        badge.innerText = state.bookings.length;
        badge.classList.toggle('hidden', state.bookings.length === 0);
    }
};

/**
 * CART CONTROLLER
 */
const cart = {
    showTab(tab) {
        state.currentTab = tab;
        
        // Update tab styling
        const allTab = document.getElementById('tab-all');
        const favTab = document.getElementById('tab-favorites');
        
        if (tab === 'all') {
            allTab.className = 'px-6 py-3 glass rounded-xl text-sm font-black text-cyan-400 border-2 border-cyan-500/50';
            favTab.className = 'px-6 py-3 glass rounded-xl text-sm font-black text-slate-400 border border-white/5';
        } else {
            favTab.className = 'px-6 py-3 glass rounded-xl text-sm font-black text-cyan-400 border-2 border-cyan-500/50';
            allTab.className = 'px-6 py-3 glass rounded-xl text-sm font-black text-slate-400 border border-white/5';
        }
        
        this.render();
    },

    async render() {
        const list = document.getElementById('cart-items');
        const empty = document.getElementById('cart-empty');
        const footer = document.getElementById('cart-footer');
        
        const bookings = await bookingController.loadBookings(state.currentTab === 'favorites');
        
        list.innerHTML = '';
        if (bookings.length === 0) {
            empty.classList.remove('hidden');
            footer.classList.add('hidden');
        } else {
            empty.classList.add('hidden');
            footer.classList.remove('hidden');
            
            let total = 0;
            bookings.forEach(booking => {
                total += booking.cost;
                const div = document.createElement('div');
                div.className = 'glass-dark p-6 rounded-2xl flex justify-between items-center border border-white/5';
                div.innerHTML = `
                    <div class="flex-1">
                        <p class="font-bold">${booking.task}</p>
                        <p class="text-xs text-cyan-500">$${booking.cost} • ${booking.type}</p>
                        ${booking.destination ? `<p class="text-xs text-slate-500">${booking.destination}</p>` : ''}
                    </div>
                    <div class="flex items-center gap-2">
                        <button onclick="bookingController.toggleFavorite(${booking.id})" class="p-2 glass rounded-lg ${booking.is_favorite ? 'text-yellow-400' : 'text-slate-500'} hover:text-yellow-400">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="${booking.is_favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                            </svg>
                        </button>
                        <button onclick="bookingController.deleteBooking(${booking.id})" class="p-2 glass rounded-lg text-slate-500 hover:text-red-400">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M18 6 6 18M6 6l12 12"/>
                            </svg>
                        </button>
                    </div>
                `;
                list.appendChild(div);
            });
            document.getElementById('cart-total').innerText = `$${total}`;
        }
    }
};

/**
 * UI CONTROLLER
 */
const app = {
    init() {
        this.renderDurationButtons();
        this.setupEventListeners();
        auth.checkAuth(); // Check authentication on load
    },

    setupEventListeners() {
        document.getElementById('generate-trigger').addEventListener('click', () => this.handleGeneration());
    },

    renderDurationButtons() {
        const container = document.getElementById('duration-selector');
        const options = [1, 3, 5, 7, 10];
        
        container.innerHTML = options.map(d => `
            <button onclick="app.setDays(${d})" class="day-btn min-w-[64px] px-4 py-3 rounded-xl font-black text-xs transition-all 
                ${state.currentDays === d ? 'glass-dark border-2 border-cyan-500/50 text-cyan-400' : 'glass border border-white/5 text-slate-400'}">
                ${d}D
            </button>
        `).join(' ');
    },

    setDays(d) {
        state.currentDays = d;
        this.renderDurationButtons();
    },

    async handleGeneration() {
        const destination = document.getElementById('destination-input').value.trim();
        if (!destination) {
            this.showError('Please enter a destination');
            return;
        }

        this.setLoading(true);

        try {
            let data;
            
            if (config.useBackend) {
                // Use backend server
                const response = await fetch(`${config.backendUrl}/itinerary`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        destination: destination,
                        days: state.currentDays
                    })
                });
                
                const result = await response.json();
                console.log('API Response:', result); // Debug log
                
                if (result.error) {
                    throw new Error(result.error);
                }
                
                // Parse the JSON response from Gemini
                if (result.candidates && result.candidates[0] && result.candidates[0].content) {
                    data = JSON.parse(result.candidates[0].content.parts[0].text);
                } else {
                    throw new Error('Invalid API response structure');
                }
            } else {
                // Direct API call (for demo purposes)
                if (!config.apiKey) {
                    this.showError('Please add your Gemini API key to config.apiKey or enable demo mode');
                    return;
                }
                
                const prompt = `Plan a ${state.currentDays}-day trip to ${destination}. Return ONLY JSON: { "title": "Trip Title", "weather": "Sunny", "vibe": "Relaxed", "days": [{"label": "Day 1", "items": [{"task": "Visit Spot", "cost": 50, "type": "culture"}]}] }`;
                
                const response = await fetch(`${config.endpoint}?key=${config.apiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: { responseMimeType: "application/json" }
                    })
                });

                const result = await response.json();
                data = JSON.parse(result.candidates[0].content.parts[0].text);
            }
            
            console.log('Parsed data:', data); // Debug log
            state.currentItinerary = data;
            this.renderTripResult(data);
            router.navigate('result');
        } catch (error) {
            console.error("AI Generation Failed", error);
            this.showError(`Failed to generate itinerary: ${error.message}`);
        } finally {
            this.setLoading(false);
        }
    },

    setLoading(isLoading) {
        const btnText = document.getElementById('btn-text');
        const loader = document.getElementById('loader');
        btnText.classList.toggle('hidden', isLoading);
        loader.classList.toggle('hidden', !isLoading);
        document.getElementById('generate-trigger').disabled = isLoading;
    },

    showError(message) {
        // Create a simple error notification
        const errorDiv = document.createElement('div');
        errorDiv.className = 'fixed top-20 right-4 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
        errorDiv.textContent = message;
        document.body.appendChild(errorDiv);
        
        setTimeout(() => {
            errorDiv.remove();
        }, 3000);
    },

    renderTripResult(data) {
        // Validate data structure
        if (!data || !data.days || !Array.isArray(data.days)) {
            this.showError('Invalid itinerary data received');
            return;
        }

        document.getElementById('trip-title').innerText = data.title || 'Trip Title';
        document.getElementById('trip-badges').innerHTML = `
            <span class="glass px-3 py-1.5 rounded-lg text-[9px] font-black uppercase text-cyan-400">${data.weather || 'Unknown'}</span>
            <span class="glass px-3 py-1.5 rounded-lg text-[9px] font-black uppercase text-slate-400">${data.vibe || 'Unknown'}</span>
        `;

        const container = document.getElementById('itinerary-content');
        container.innerHTML = '';
        let total = 0;

        data.days.forEach(day => {
            if (!day || !day.items || !Array.isArray(day.items)) {
                return; // Skip invalid day data
            }

            const section = document.createElement('div');
            section.className = 'timeline-item pl-8 border-l border-white/10 relative mb-8';
            section.innerHTML = `
                <div class="dot absolute -left-[6px] top-0 w-3 h-3 bg-cyan-400 rounded-full shadow-lg shadow-cyan-500/50"></div>
                <h3 class="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-4">${day.label || 'Day'}</h3>
                <div class="space-y-4">
                    ${day.items.map(item => {
                        if (!item) return '';
                        total += item.cost || 0;
                        const booked = state.bookings.some(b => b.task === item.task);
                        return `
                            <div class="glass-dark p-6 rounded-2xl border border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div>
                                    <h4 class="font-bold text-lg">${item.task || 'Activity'}</h4>
                                    <p class="text-xs text-cyan-500 font-black uppercase">$${item.cost || 0} • ${item.type || 'activity'}</p>
                                </div>
                                <button onclick='app.toggleBooking(${JSON.stringify(item).replace(/'/g, "&apos;")}, "${(data.title || '').split(' ')[0]}")' 
                                    class="px-6 py-3 rounded-xl text-[10px] font-black transition-all ${booked ? 'bg-cyan-500 text-white' : 'glass text-slate-400'}">
                                    ${booked ? 'SECURED' : 'SECURE'}
                                </button>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
            container.appendChild(section);
        });

        document.getElementById('total-cost').innerText = `$${total}`;
        document.getElementById('avg-cost').innerText = `$${Math.round(total / data.days.length)}`;
    },

    async toggleBooking(item, destination = null) {
        if (!state.currentUser) {
            this.showError('Please login to save bookings');
            return;
        }

        // Check if already booked
        const existingBooking = state.bookings.find(b => b.task === item.task);
        
        if (existingBooking) {
            // Remove booking
            await bookingController.deleteBooking(existingBooking.id);
        } else {
            // Add booking
            await bookingController.addBooking(item, destination);
        }
        
        // Update button if in result view
        if (event && event.currentTarget) {
            const isBooked = state.bookings.some(b => b.task === item.task);
            event.currentTarget.innerText = isBooked ? 'SECURED' : 'SECURE';
            event.currentTarget.className = `px-6 py-3 rounded-xl text-[10px] font-black transition-all ${isBooked ? 'bg-cyan-500 text-white' : 'glass text-slate-400'}`;
        }
    },

    updateGlobalBadge() {
        bookingController.updateBadge();
    },

    // New functionality: Copy itinerary to clipboard
    copyItinerary() {
        if (!state.currentItinerary) return;
        
        let text = `${state.currentItinerary.title}\n`;
        text += `Weather: ${state.currentItinerary.weather}\n`;
        text += `Vibe: ${state.currentItinerary.vibe}\n\n`;
        
        state.currentItinerary.days.forEach(day => {
            text += `${day.label}:\n`;
            day.items.forEach(item => {
                text += `• ${item.task} - $${item.cost} (${item.type})\n`;
            });
            text += '\n';
        });
        
        navigator.clipboard.writeText(text).then(() => {
            this.showSuccess('Itinerary copied to clipboard!');
        });
    },

    // New functionality: Download itinerary as PDF (simplified version)
    downloadItinerary() {
        if (!state.currentItinerary) return;
        
        let text = `${state.currentItinerary.title}\n`;
        text += `Weather: ${state.currentItinerary.weather}\n`;
        text += `Vibe: ${state.currentItinerary.vibe}\n\n`;
        
        state.currentItinerary.days.forEach(day => {
            text += `${day.label}:\n`;
            day.items.forEach(item => {
                text += `• ${item.task} - $${item.cost} (${item.type})\n`;
            });
            text += '\n';
        });
        
        const blob = new Blob([text], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${state.currentItinerary.title.replace(/\s+/g, '_')}_itinerary.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        this.showSuccess('Itinerary downloaded!');
    },

    showSuccess(message) {
        const successDiv = document.createElement('div');
        successDiv.className = 'fixed top-20 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
        successDiv.textContent = message;
        document.body.appendChild(successDiv);
        
        setTimeout(() => {
            successDiv.remove();
        }, 3000);
    }
};

/**
 * ROUTER
 */
const router = {
    navigate(viewId) {
        ['home', 'result', 'cart'].forEach(v => document.getElementById(`view-${v}`).classList.add('hidden'));
        document.getElementById(`view-${viewId}`).classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (viewId === 'cart') cart.render();
    }
};

document.addEventListener('DOMContentLoaded', () => app.init());
