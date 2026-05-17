# Approach Note

## Hybrid Architecture: Code-First, LLM-Second

The key design decision is a **two-tier handler system**:

1. **Deterministic handlers** run first — they detect common operations (aspect ratio changes, story/reel conversions) directly from the user's message text and apply them with code. These are instant, free (zero API calls), and guaranteed correct.

2. **LLM handler** is the fallback — for reasoning-based tasks ("make headline smaller", "remove italic"), the request is forwarded to Groq's Llama 3.3 70B model, which returns small change commands that the backend applies programmatically.

This hybrid approach solves three problems:
- **Cost**: Aspect ratio changes don't consume any tokens
- **Speed**: Code-based transforms are instant vs 2-5 seconds for LLM
- **Reliability**: No risk of the LLM hallucinating bad coordinate math

## Token-Efficient Prompt Design

The system prompt is compact (~500 tokens) instead of sending the full layout JSON (~8K tokens):

1. **Condensed Layout Summary** — Instead of the full JSON, we send a text summary: node IDs, types, positions, and key properties (fontSize, fontStyle, color, content).

2. **Change Commands** — The LLM returns small change objects (`{nodeId, field, value}`) instead of the full updated layout. The `applyChanges()` engine on the backend applies them.

3. **Result**: Total request is ~1K tokens instead of ~16K tokens — fits within Groq's free tier (12K TPM limit).

## Change Application Engine

The `applyChanges()` function in `chat.js` supports 10 field types:
- **Position**: `nx`, `ny` (normalized 0–1)
- **Size**: `nw`, `nh`, `scale`
- **Typography**: `fontSize`, `fontStyle`, `fontWeight`, `color`, `content`
- **Shape**: `fill`
- **Artboard**: resize with automatic child recomputation

Every change recalculates both normalized and absolute coordinates to keep the layout consistent.

## Layout Repair

`jsonValidator.js` includes a `repairLayout()` function that merges missing fields from the original layout into the LLM's output. This handles cases where the LLM drops fields — common with smaller models.

## Conversation Context

Follow-up instructions work through:
- **Message History** — The last 6 messages are sent with each request
- **Current Layout** — The *current* (not initial) layout JSON is always sent
- **Semantic Identification** — The prompt teaches the LLM to identify elements by name/content: "headline" = largest italic text, "product" = Product.png, "badge" = 20% OFF circle

## Frontend Architecture

- **shadcn/ui** — Button, Dialog, Badge, ScrollArea, Card components (Radix + Nova preset)
- **Responsive Design** — Chat fills the screen; JSON panel toggleable; preview accessible via Dialog modal
- **ScrollArea Pattern** — Wrapped in `overflow-hidden min-h-0` containers to provide height constraints for flex layouts
- **Wireframe Preview** — Positioned divs using normalized coordinates (nx/ny/nw/nh as percentages)

## LLM Provider Flexibility

The backend uses the OpenAI-compatible SDK with a configurable base URL, making it trivial to switch between:
- **Groq** (current) — Fastest free inference
- **NVIDIA** — Free tier with Llama models
- **OpenAI** — GPT-4o/4o-mini
- Any OpenAI-compatible API

## Trade-offs & Future Improvements

| Current Approach | Improvement with More Time |
|---|---|
| Compact text summary in prompt | Structured JSON schema with Groq's JSON mode |
| 10 supported change fields | Full CSS property support |
| Basic wireframe (colored blocks) | Actual image rendering with `<img>` tags |
| No undo/redo | Full undo/redo stack with layout history |
| Single artboard | Multi-artboard support |
| No drag-and-drop | Interactive wireframe with drag-to-reposition |
| Message-based context | Embedding-based semantic memory |
