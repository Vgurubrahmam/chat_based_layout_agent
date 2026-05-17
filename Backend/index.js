// server/index.js — Express entry point
import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import chatRoute from './routes/chat.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' })); // Layout JSON can be large

// Routes
app.use('/api/chat', chatRoute);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile' });
});

app.listen(PORT, () => {
  console.log(`🚀 Layout Agent server running on http://localhost:${PORT}`);
  console.log(`📡 Model: ${process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'}`);
  if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === 'your_groq_api_key_here') {
    console.warn('⚠️  GROQ_API_KEY not set — LLM calls will fail. Add it to .env');
  }
});
