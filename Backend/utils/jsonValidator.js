// utils/jsonValidator.js — Validate and repair LLM-returned layout JSON

const REQUIRED_NODE_FIELDS = ['x', 'y', 'width', 'height', 'nx', 'ny', 'nw', 'nh', 'type', 'id'];

/**
 * Repair an LLM-returned layout by merging missing fields from the original.
 * This handles cases where the LLM drops fields from the JSON output.
 *
 * @param {object} updatedLayout — layout returned by the LLM
 * @param {object} originalLayout — the layout that was sent to the LLM
 * @returns {object} — repaired layout with all fields present
 */
export function repairLayout(updatedLayout, originalLayout) {
  if (!updatedLayout || !updatedLayout.nodes) return updatedLayout;

  const repaired = structuredClone(updatedLayout);

  // Ensure rootNodes exists
  if (!repaired.rootNodes && originalLayout.rootNodes) {
    repaired.rootNodes = [...originalLayout.rootNodes];
  }

  // Ensure imageUrl is preserved
  if (!repaired.imageUrl && originalLayout.imageUrl) {
    repaired.imageUrl = originalLayout.imageUrl;
  }

  // For each node in the original, fill in missing fields
  for (const [nodeId, originalNode] of Object.entries(originalLayout.nodes || {})) {
    if (!repaired.nodes[nodeId]) {
      // Node was completely dropped — restore it from original
      repaired.nodes[nodeId] = structuredClone(originalNode);
      continue;
    }

    const updatedNode = repaired.nodes[nodeId];

    // Fill in any missing fields from the original node
    for (const field of REQUIRED_NODE_FIELDS) {
      if (updatedNode[field] === undefined && originalNode[field] !== undefined) {
        updatedNode[field] = originalNode[field];
      }
    }

    // Preserve complex nested fields if missing
    if (!updatedNode.data && originalNode.data) {
      updatedNode.data = structuredClone(originalNode.data);
    }
    if (!updatedNode.style && originalNode.style) {
      updatedNode.style = structuredClone(originalNode.style);
    }
    if (!updatedNode.name && originalNode.name) {
      updatedNode.name = originalNode.name;
    }
    if (!updatedNode.parentId && originalNode.parentId) {
      updatedNode.parentId = originalNode.parentId;
    }
    if (updatedNode.fontSizeRatio === undefined && originalNode.fontSizeRatio !== undefined) {
      updatedNode.fontSizeRatio = originalNode.fontSizeRatio;
    }
    if (updatedNode.children === undefined && originalNode.children !== undefined) {
      updatedNode.children = [...originalNode.children];
    }
  }

  return repaired;
}

/**
 * Validate that a layout object has the expected structure.
 * Throws descriptive errors if validation fails.
 *
 * @param {object} layout — the layout object to validate
 * @returns {true} — returns true if valid, throws otherwise
 */
export function validateLayout(layout) {
  if (!layout || typeof layout !== 'object') {
    throw new Error('Layout is null or not an object');
  }

  if (!Array.isArray(layout.rootNodes) || layout.rootNodes.length === 0) {
    throw new Error('rootNodes must be a non-empty array');
  }

  if (typeof layout.nodes !== 'object' || layout.nodes === null) {
    throw new Error('nodes must be an object');
  }

  // Check each root node exists
  for (const rootId of layout.rootNodes) {
    if (!layout.nodes[rootId]) {
      throw new Error(`Missing root node: ${rootId}`);
    }

    const artboard = layout.nodes[rootId];
    if (artboard.type !== 'artboard') {
      throw new Error(`Root node ${rootId} must be type "artboard", got "${artboard.type}"`);
    }

    if (!Array.isArray(artboard.children)) {
      throw new Error(`Artboard ${rootId} must have a children array`);
    }

    // Validate each child node exists and has required fields
    for (const childId of artboard.children) {
      const child = layout.nodes[childId];
      if (!child) {
        throw new Error(`Missing child node: ${childId}`);
      }

      for (const field of REQUIRED_NODE_FIELDS) {
        if (child[field] === undefined) {
          throw new Error(`Node ${childId} is missing required field: ${field}`);
        }
      }
    }
  }

  return true;
}

/**
 * Safely parse and validate a layout from LLM response.
 *
 * @param {object} response — parsed JSON from LLM ({ explanation, updatedLayout })
 * @returns {{ explanation: string, updatedLayout: object }}
 */
export function validateLLMResponse(response) {
  if (!response || typeof response !== 'object') {
    throw new Error('LLM response is not an object');
  }

  if (typeof response.explanation !== 'string') {
    throw new Error('LLM response missing "explanation" string');
  }

  if (!response.updatedLayout) {
    throw new Error('LLM response missing "updatedLayout" object');
  }

  validateLayout(response.updatedLayout);

  return response;
}
