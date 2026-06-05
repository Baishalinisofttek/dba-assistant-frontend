/**
 * DBA Assistant — Runtime Configuration
 *
 * HOW TO UPDATE FOR DEPLOYMENT:
 *  1. Deploy backend to Render → copy your Render URL (e.g. https://dba-assistant-api.onrender.com)
 *  2. Replace the value of API_BASE below with that URL
 *  3. Redeploy frontend to Vercel
 *
 * For local development leave as: http://localhost:8000
 */
const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:8000'
  : 'https://dba-assistant-api.onrender.com';   // ← UPDATE THIS after Render deploy
