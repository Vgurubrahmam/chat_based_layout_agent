// hooks/useLayoutAgent.js — Core state management for the layout agent
import { useState, useCallback } from 'react';
import { sendChatMessage } from '../utils/api.js';
import initialLayout from '../data/initialLayout.json';

const WELCOME_MESSAGE = {
  role: 'assistant',
  content:
    '👋 Hi! I\'m your layout agent. I can help you transform this design layout.'
};

/**
 * Custom hook that manages the full chat + layout state.
 *
 * Returns:
 *   - layout: current layout JSON
 *   - messages: chat history
 *   - loading: whether an LLM call is in progress
 *   - error: last error message (or null)
 *   - sendMessage: function to send a user instruction
 *   - resetLayout: function to reset to initial layout
 */
export function useLayoutAgent() {
  const [layout, setLayout] = useState(initialLayout);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const sendMessage = useCallback(async (text) => {
    if (!text.trim() || loading) return;

    const userMsg = { role: 'user', content: text.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    setError(null);

    try {
      // Send last 6 messages for context (not including the welcome)
      const history = [...messages, userMsg]
        .filter((m) => m !== WELCOME_MESSAGE)
        .slice(-6);

      const response = await sendChatMessage(text.trim(), layout, history);

      setLayout(response.updatedLayout);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: response.explanation }
      ]);
    } catch (err) {
      const errorMsg =
        err.response?.data?.error ||
        err.message ||
        'Something went wrong. Please try again.';

      setError(errorMsg);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `⚠️ ${errorMsg}`
        }
      ]);
    } finally {
      setLoading(false);
    }
  }, [layout, messages, loading]);

  const resetLayout = useCallback(() => {
    setLayout(initialLayout);
    setMessages([
      WELCOME_MESSAGE,
      { role: 'assistant', content: '🔄 Layout has been reset to the original design.' }
    ]);
    setError(null);
  }, []);

  return { layout, messages, loading, error, sendMessage, resetLayout };
}
