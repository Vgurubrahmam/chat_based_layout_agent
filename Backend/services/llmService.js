// services/llmService.js — Groq API wrapper (OpenAI-compatible)
import OpenAI from 'openai';

let client = null;

/**
 * Lazy-initialize the Groq client (OpenAI-compatible).
 */
function getClient() {
  if (!client) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey || apiKey === 'your_groq_api_key_here') {
      throw new Error(
        'GROQ_API_KEY is not configured. Add your key to Backend/.env'
      );
    }
    client = new OpenAI({
      baseURL: 'https://api.groq.com/openai/v1',
      apiKey
    });
  }
  return client;
}

/**
 * Call the Groq API (OpenAI-compatible).
 *
 * @param {string} systemPrompt  — full system prompt including current layout
 * @param {Array}  history       — previous messages [{role, content}, ...]
 * @param {string} userMessage   — the user's latest instruction
 * @returns {{ explanation: string, updatedLayout: object }}
 */
export async function callLLM(systemPrompt, history, userMessage) {
  const groq = getClient();
  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage }
  ];

  const response = await groq.chat.completions.create({
    model,
    messages,
    max_tokens: 8192,
    temperature: 0.2,
    top_p: 0.7,
    stream: false
  });

  const text = response.choices[0]?.message?.content;
  if (!text) {
    throw new Error('Empty response from LLM');
  }

  // Try to extract JSON — the LLM might wrap it in ```json blocks
  let jsonText = text.trim();

  // Strip markdown code fences if present
  const fenceMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) {
    jsonText = fenceMatch[1].trim();
  }

  try {
    return JSON.parse(jsonText);
  } catch (parseErr) {
    console.error('Failed to parse LLM response as JSON:');
    console.error(jsonText.slice(0, 500));
    throw new Error('LLM returned invalid JSON. Please try rephrasing your request.');
  }
}
