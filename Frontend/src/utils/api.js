// utils/api.js — Axios instance for backend communication
import axios from 'axios';

const API_BASE = 'http://localhost:3001';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000, // 120s — large JSON + slower models need more time
  headers: {
    'Content-Type': 'application/json'
  }
});

/**
 * Send a chat message to the backend.
 *
 * @param {string} message  — user's natural language instruction
 * @param {object} layout   — current layout JSON
 * @param {Array}  history  — conversation history [{role, content}, ...]
 * @returns {{ updatedLayout: object, explanation: string }}
 */
export async function sendChatMessage(message, layout, history) {
  const { data } = await api.post('/api/chat', {
    message,
    layout,
    history
  });
  return data;
}

/**
 * Check if backend is reachable.
 * @returns {{ status: string, model: string }}
 */
export async function checkHealth() {
  const { data } = await api.get('/api/health');
  return data;
}

export default api;
