# Chat-Based Layout Agent

An AI-powered web application that lets users transform design layouts through natural language chat instructions. Chat with an AI assistant, view layout JSON in real-time, and preview the wireframe via a modal — all in a responsive, modern UI.

## Features

- **Chat Interface** — Natural language instructions to transform layouts
- **Wireframe Preview Modal** — Click the 👁 Preview button to view the layout visually
- **Live JSON Viewer** — Real-time, scrollable JSON display with copy and collapse
- **Deterministic Transforms** — Aspect ratio changes (9:16, 16:9, etc.) handled instantly with code, no LLM needed
- **LLM Reasoning** — Semantic operations ("make headline smaller", "remove italic") powered by Groq/Llama
- **Conversation Context** — Follow-up instructions like "make it bigger" work naturally
- **Quick Prompts** — One-click suggested transformations
- **Responsive UI** — Mobile-first with shadcn/ui components
- **Reset** — Instantly revert to the original layout

## Tech Stack

| Layer            | Technology                  |
|------------------|-----------------------------|
| Frontend         | React + Vite                |
| UI Components    | shadcn/ui (Radix + Nova)    |
| Styling          | Tailwind CSS v4             |
| Icons            | Lucide React                |
| Backend          | Node.js + Express           |
| LLM              | Groq (Llama 3.3 70B)        |
| State Management | React Hooks                 |

## Prerequisites

- **Node.js** v18+ (recommended v20+)
- **npm** v9+
- **Groq API Key** — [Get one free here](https://console.groq.com/keys)

## Setup

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd Chat-Based\ Layout\ Agent
```

### 2. Backend setup

```bash
cd Backend
npm install
cp .env.example .env
```

Edit `Backend/.env` and add your Groq API key:

```env
GROQ_API_KEY=gsk_your-key-here
GROQ_MODEL=llama-3.3-70b-versatile
PORT=3001
```

### 3. Frontend setup

```bash
cd Frontend
npm install
```

### 4. Run the application

**Terminal 1 — Backend:**
```bash
cd Backend
nodemon index.js
# or: node index.js
```

**Terminal 2 — Frontend:**
```bash
cd Frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## How to Use

### Example Prompts

| Instruction | What It Does | Handler |
|---|---|---|
| "Convert this to 9:16" | Changes artboard to 1080×1920 | Deterministic |
| "Convert to story" | Changes artboard to 9:16 story format | Deterministic |
| "Make the headline smaller" | Reduces headline font size | LLM |
| "Remove the italic from headline" | Sets fontStyle to normal | LLM |
| "Move the headline to the top" | Repositions the headline text | LLM |
| "Change the headline color to red" | Updates the headline text color | LLM |
| "Make the discount badge bigger" | Scales up the 20% OFF badge | LLM |
| "Make it bold" (follow-up) | Understands context from previous instruction | LLM |

### Workflow

1. The app loads with a 1080×1080 Instagram Post layout
2. Type an instruction in the chat or click a suggested prompt
3. **Deterministic handler** runs first for aspect ratio / format changes (instant, zero tokens)
4. **LLM handler** runs for reasoning-based changes (font, color, position, scale)
5. JSON viewer and preview modal reflect the updated layout
6. Use follow-up instructions — the AI remembers context

## Architecture

```
┌────────────────────────────────────────────────────┐
│                    Frontend (Vite)                  │
│                                                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐ │
│  │   Chat   │  │  JSON    │  │ Preview Modal    │ │
│  │  Panel   │  │  Viewer  │  │ (shadcn Dialog)  │ │
│  └────┬─────┘  └──────────┘  └──────────────────┘ │
│       │ POST /api/chat                             │
└───────┼────────────────────────────────────────────┘
        │
┌───────▼────────────────────────────────────────────┐
│                  Backend (Express)                  │
│                                                    │
│  ┌─────────────────────────────────────┐           │
│  │        Deterministic Handlers       │           │
│  │  (aspect ratio, story, youtube)     │ ← instant │
│  └────────────┬────────────────────────┘           │
│               │ fallthrough                        │
│  ┌────────────▼────────────────────────┐           │
│  │          Groq LLM (Llama 3.3)      │           │
│  │  system prompt + compact layout     │ ← ~2-5s  │
│  └────────────┬────────────────────────┘           │
│               │ change commands                    │
│  ┌────────────▼────────────────────────┐           │
│  │       applyChanges() engine         │           │
│  │  (scale, move, color, font, fill)   │           │
│  └─────────────────────────────────────┘           │
└────────────────────────────────────────────────────┘
```

## Project Structure

```
Chat-Based Layout Agent/
├── Frontend/                         # React + Vite + shadcn/ui
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/                   # shadcn/ui primitives
│   │   │   │   ├── button.jsx
│   │   │   │   ├── dialog.jsx        # Preview modal
│   │   │   │   ├── scroll-area.jsx
│   │   │   │   ├── card.jsx
│   │   │   │   └── badge.jsx
│   │   │   ├── ChatWindow.jsx        # Scrollable chat messages
│   │   │   ├── MessageBubble.jsx     # Single chat message
│   │   │   ├── ChatInput.jsx         # Text input + send button
│   │   │   ├── JsonViewer.jsx        # Collapsible JSON display
│   │   │   └── WireframePreview.jsx  # Visual layout preview
│   │   ├── data/
│   │   │   └── initialLayout.json    # Initial design JSON
│   │   ├── hooks/
│   │   │   └── useLayoutAgent.js     # Chat + layout state logic
│   │   ├── lib/
│   │   │   └── utils.js              # cn() utility (clsx + twMerge)
│   │   ├── utils/
│   │   │   └── api.js                # Axios API calls
│   │   ├── App.jsx                   # Main responsive layout
│   │   ├── index.css                 # Tailwind + shadcn theme
│   │   └── main.jsx                  # Entry point
│   ├── components.json               # shadcn/ui configuration
│   ├── jsconfig.json                 # Path alias (@/)
│   └── package.json
│
├── Backend/                          # Node.js + Express
│   ├── routes/
│   │   └── chat.js                   # POST /api/chat + applyChanges engine
│   ├── services/
│   │   ├── llmService.js             # Groq API wrapper (OpenAI-compatible)
│   │   └── layoutTransforms.js       # resizeArtboard helper
│   ├── prompts/
│   │   └── systemPrompt.js           # Compact LLM prompt + layout summary
│   ├── utils/
│   │   └── jsonValidator.js          # Validate + repair LLM output
│   ├── index.js                      # Express entry point
│   ├── .env.example                  # Environment template
│   └── package.json
│
├── APPROACH.md                       # Design decisions
├── README.md                         # This file
└── .gitignore
```

## Supported Change Types

The `applyChanges()` engine in the backend supports these transformations:

| Field | Example | Description |
|---|---|---|
| `ARTBOARD` | `{width: 1080, height: 1920}` | Resize artboard + recompute all children |
| `nx`, `ny` | `0.05` | Move node (normalized 0–1) |
| `nw`, `nh` | `0.5` | Resize node (normalized 0–1) |
| `scale` | `1.5` or `0.8` | Scale node proportionally |
| `fontSize` | `48` | Set text font size |
| `fontStyle` | `"italic"` or `"normal"` | Set text font style |
| `fontWeight` | `700` or `400` | Set text weight (bold/normal) |
| `color` | `"#FF0000"` | Set text color |
| `fill` | `"#F4CF1B"` | Set shape fill + stroke color |
| `content` | `"New text"` | Set text content |

## API Endpoints

### `POST /api/chat`

Send a layout transformation instruction.

**Request Body:**
```json
{
  "message": "Convert this to 9:16",
  "layout": { ... },
  "history": [{ "role": "user", "content": "..." }, ...]
}
```

**Response:**
```json
{
  "updatedLayout": { ... },
  "explanation": "✅ Converted the layout to 9:16 (1080×1920)..."
}
```

### `GET /api/health`

Health check endpoint.

## Switching LLM Providers

The backend uses the OpenAI-compatible SDK, so you can swap providers by changing the base URL in `llmService.js`:

| Provider | Base URL | Model |
|---|---|---|
| **Groq** (default) | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
| NVIDIA | `https://integrate.api.nvidia.com/v1` | `meta/llama-3.1-70b-instruct` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |

## License

MIT
