// routes/chat.js — POST /api/chat endpoint
import { Router } from 'express';
import { buildSystemPrompt } from '../prompts/systemPrompt.js';
import { callLLM } from '../services/llmService.js';
import { resizeArtboard } from '../services/layoutTransforms.js';

const router = Router();

// ═══════════════════════════════════════════════════
// DETERMINISTIC HANDLERS — code-first, no LLM needed
// ═══════════════════════════════════════════════════

const ASPECT_RATIOS = {
  '9:16':  { width: 1080, height: 1920 },
  '16:9':  { width: 1920, height: 1080 },
  '1:1':   { width: 1080, height: 1080 },
  '4:5':   { width: 1080, height: 1350 },
  '4:3':   { width: 1080, height: 810 },
  '3:4':   { width: 810,  height: 1080 },
};

/**
 * Try to handle the message with deterministic code.
 * Returns { updatedLayout, explanation } if handled, or null if LLM should handle it.
 */
function tryDeterministicHandler(message, layout) {
  const msg = message.toLowerCase().trim();

  // --- Aspect ratio conversion ---
  for (const [ratio, dims] of Object.entries(ASPECT_RATIOS)) {
    if (msg.includes(ratio) && (msg.includes('convert') || msg.includes('resize') || msg.includes('change') || msg.includes('make it') || msg.includes('to '))) {
      const updated = resizeArtboard(layout, dims.width, dims.height);
      return {
        updatedLayout: updated,
        explanation: `✅ Converted the layout to ${ratio} (${dims.width}×${dims.height}). All elements repositioned using normalized coordinates.`
      };
    }
  }

  // --- Story / Reel detection ---
  if ((msg.includes('story') || msg.includes('reel') || msg.includes('stories')) && (msg.includes('convert') || msg.includes('to') || msg.includes('make'))) {
    const updated = resizeArtboard(layout, 1080, 1920);
    return {
      updatedLayout: updated,
      explanation: `✅ Converted to Story/Reel format (1080×1920, 9:16 aspect ratio).`
    };
  }

  // --- YouTube detection ---
  if (msg.includes('youtube') && (msg.includes('convert') || msg.includes('to') || msg.includes('make'))) {
    const updated = resizeArtboard(layout, 1920, 1080);
    return {
      updatedLayout: updated,
      explanation: `✅ Converted to YouTube format (1920×1080, 16:9 aspect ratio).`
    };
  }

  // --- Instagram portrait ---
  if (msg.includes('portrait') && (msg.includes('convert') || msg.includes('to') || msg.includes('make'))) {
    const updated = resizeArtboard(layout, 1080, 1350);
    return {
      updatedLayout: updated,
      explanation: `✅ Converted to Instagram Portrait (1080×1350, 4:5 aspect ratio).`
    };
  }

  return null; // Let LLM handle it
}

// ═══════════════════════════════════════════════════
// LLM CHANGE APPLICATION
// ═══════════════════════════════════════════════════

/**
 * Apply a list of change commands from the LLM to the layout.
 */
function applyChanges(layout, changes) {
  let updated = structuredClone(layout);

  for (const change of changes) {
    const rootId = updated.rootNodes[0];
    const artboard = updated.nodes[rootId];

    // Handle artboard resize (multiple formats the LLM might use)
    if (change.nodeId === 'ARTBOARD' || change.nodeId === rootId || change.field === 'artboard') {
      const w = change.width || change.value?.width || artboard.width;
      const h = change.height || change.value?.height || artboard.height;
      updated = resizeArtboard(updated, w, h);
      continue;
    }

    const node = updated.nodes[change.nodeId];
    if (!node) {
      console.warn(`⚠️ Node not found: ${change.nodeId}`);
      continue;
    }

    switch (change.field) {
      case 'nx':
        node.nx = change.value;
        node.x = node.nx * artboard.width;
        break;
      case 'ny':
        node.ny = change.value;
        node.y = node.ny * artboard.height;
        break;
      case 'nw':
        node.nw = change.value;
        node.width = node.nw * artboard.width;
        break;
      case 'nh':
        node.nh = change.value;
        node.height = node.nh * artboard.height;
        break;
      case 'scale': {
        const s = change.value;
        node.nw *= s;
        node.nh *= s;
        node.width = node.nw * artboard.width;
        node.height = node.nh * artboard.height;
        if (node.type === 'text' && node.style?.visual?.fontSize) {
          node.style.visual.fontSize = Math.round(node.style.visual.fontSize * s);
          if (node.fontSizeRatio) node.fontSizeRatio *= s;
        }
        break;
      }
      case 'fontSize':
        if (node.style?.visual) {
          node.style.visual.fontSize = change.value;
          if (artboard.width > 0) {
            node.fontSizeRatio = change.value / artboard.width;
          }
        }
        break;
      case 'color':
        if (node.style?.visual?.color) {
          node.style.visual.color.value = change.value;
        }
        break;
      case 'fontStyle':
        if (node.style?.visual) {
          node.style.visual.fontStyle = change.value; // "italic" or "normal"
        }
        break;
      case 'fontWeight':
        if (node.style?.visual) {
          node.style.visual.fontWeight = change.value; // 400, 700, etc.
        }
        break;
      case 'fill':
        if (node.style?.visual?.fill) {
          node.style.visual.fill.value = change.value;
        }
        if (node.style?.visual?.stroke) {
          node.style.visual.stroke.value = change.value;
        }
        break;
      case 'content':
        if (node.data) {
          node.data.content = change.value;
        }
        break;
      default:
        console.warn(`⚠️ Unknown field: ${change.field}`);
    }
  }

  return updated;
}

// ═══════════════════════════════════════════════════
// MAIN ROUTE
// ═══════════════════════════════════════════════════

router.post('/', async (req, res) => {
  try {
    const { message, layout, history = [] } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid "message" field' });
    }
    if (!layout || typeof layout !== 'object') {
      return res.status(400).json({ error: 'Missing or invalid "layout" field' });
    }

    console.log(`\n💬 User: "${message}"`);

    // Try deterministic handler first (aspect ratio, etc.)
    const deterministicResult = tryDeterministicHandler(message, layout);
    if (deterministicResult) {
      console.log(`✅ [Deterministic] ${deterministicResult.explanation}`);
      return res.json(deterministicResult);
    }

    // Fall through to LLM for reasoning-based changes
    const systemPrompt = buildSystemPrompt(layout);
    const rawResponse = await callLLM(systemPrompt, history, message);

    const explanation = rawResponse.explanation || 'Layout updated.';
    const changes = rawResponse.changes || [];

    const updatedLayout = applyChanges(layout, changes);

    console.log(`✅ [LLM] "${explanation}" (${changes.length} changes)`);

    return res.json({ updatedLayout, explanation });
  } catch (err) {
    console.error('❌ Chat error:', err.message);

    const statusCode = err.message.includes('API_KEY') ? 401 : 500;
    return res.status(statusCode).json({
      error: err.message || 'Something went wrong processing your request.'
    });
  }
});

export default router;
