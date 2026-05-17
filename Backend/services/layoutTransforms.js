// services/layoutTransforms.js — Deterministic layout transformation helpers
// These handle math-heavy operations that are safer done in code than by the LLM.

/**
 * Resize the artboard and recompute all children's absolute positions
 * from their normalized coordinates.
 *
 * @param {object} layout    — full layout JSON
 * @param {number} newWidth  — new artboard width in pixels
 * @param {number} newHeight — new artboard height in pixels
 * @returns {object} — updated layout (deep-cloned, never mutates input)
 */
export function resizeArtboard(layout, newWidth, newHeight) {
  const updated = structuredClone(layout);
  const rootId = updated.rootNodes[0];
  const artboard = updated.nodes[rootId];

  const oldWidth = artboard.width;
  const oldHeight = artboard.height;

  artboard.width = newWidth;
  artboard.height = newHeight;

  // Recompute every child from normalized coordinates
  if (artboard.children) {
    artboard.children.forEach((childId) => {
      const node = updated.nodes[childId];
      if (!node) return;

      node.x = node.nx * newWidth;
      node.y = node.ny * newHeight;
      node.width = node.nw * newWidth;
      node.height = node.nh * newHeight;

      // Scale font size for text nodes
      if (node.type === 'text' && node.fontSizeRatio) {
        node.style.visual.fontSize = Math.round(node.fontSizeRatio * newWidth);
      }
    });
  }

  return updated;
}

/**
 * Move a node to a named position on the artboard.
 *
 * @param {object} layout   — full layout JSON
 * @param {string} nodeId   — ID of the node to move
 * @param {string} position — "top", "bottom", "center", "left", "right",
 *                            "top-left", "top-right", "bottom-left", "bottom-right"
 * @returns {object} — updated layout
 */
export function moveNode(layout, nodeId, position) {
  const updated = structuredClone(layout);
  const rootId = updated.rootNodes[0];
  const artboard = updated.nodes[rootId];
  const node = updated.nodes[nodeId];

  if (!node) throw new Error(`Node not found: ${nodeId}`);

  const margin = 0.05; // 5% margin from edges

  // Compute new normalized positions
  switch (position) {
    case 'top':
      node.ny = margin;
      break;
    case 'bottom':
      node.ny = 1 - node.nh - margin;
      break;
    case 'left':
      node.nx = margin;
      break;
    case 'right':
      node.nx = 1 - node.nw - margin;
      break;
    case 'center':
      node.nx = 0.5 - node.nw / 2;
      node.ny = 0.5 - node.nh / 2;
      break;
    case 'top-left':
      node.nx = margin;
      node.ny = margin;
      break;
    case 'top-right':
      node.nx = 1 - node.nw - margin;
      node.ny = margin;
      break;
    case 'bottom-left':
      node.nx = margin;
      node.ny = 1 - node.nh - margin;
      break;
    case 'bottom-right':
      node.nx = 1 - node.nw - margin;
      node.ny = 1 - node.nh - margin;
      break;
    default:
      throw new Error(`Unknown position: ${position}`);
  }

  // Recompute absolute from normalized
  node.x = node.nx * artboard.width;
  node.y = node.ny * artboard.height;

  return updated;
}

/**
 * Scale a node's size by a factor.
 *
 * @param {object} layout — full layout JSON
 * @param {string} nodeId — ID of the node to resize
 * @param {number} scale  — multiplier (e.g., 1.5 = 150%, 0.75 = 75%)
 * @returns {object} — updated layout
 */
export function resizeNode(layout, nodeId, scale) {
  const updated = structuredClone(layout);
  const rootId = updated.rootNodes[0];
  const artboard = updated.nodes[rootId];
  const node = updated.nodes[nodeId];

  if (!node) throw new Error(`Node not found: ${nodeId}`);

  // Scale normalized dimensions
  node.nw *= scale;
  node.nh *= scale;

  // Recompute absolute dimensions
  node.width = node.nw * artboard.width;
  node.height = node.nh * artboard.height;

  // Scale font for text nodes
  if (node.type === 'text' && node.style?.visual?.fontSize) {
    node.style.visual.fontSize = Math.round(node.style.visual.fontSize * scale);
    if (node.fontSizeRatio) {
      node.fontSizeRatio *= scale;
    }
  }

  return updated;
}
