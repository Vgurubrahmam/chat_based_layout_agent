// prompts/systemPrompt.js — Compact prompt to stay within token limits
// Sends a condensed layout summary instead of the full JSON

/**
 * Build a condensed node summary for the LLM.
 * Only includes fields the LLM needs to reason about.
 */
function summarizeNodes(layout) {
  const rootId = layout.rootNodes[0];
  const artboard = layout.nodes[rootId];
  const lines = [];

  lines.push(`ARTBOARD: ${artboard.width}x${artboard.height} (${artboard.data?.preset || 'custom'})`);
  lines.push('');
  lines.push('NODES:');

  for (const childId of artboard.children || []) {
    const node = layout.nodes[childId];
    if (!node) continue;

    let desc = `  [${node.type}] id="${childId}" name="${node.name}"`;
    desc += ` pos=(${node.nx.toFixed(3)}, ${node.ny.toFixed(3)}) size=(${node.nw.toFixed(3)}, ${node.nh.toFixed(3)})`;

    if (node.type === 'text') {
      const content = (node.data?.content || '').replace(/\s+/g, ' ').trim();
      desc += ` fontSize=${node.style?.visual?.fontSize} content="${content.slice(0, 50)}"`;
      desc += ` color="${node.style?.visual?.color?.value || ''}"`;      desc += ` fontStyle="${node.style?.visual?.fontStyle || 'normal'}"`;      desc += ` fontWeight=${node.style?.visual?.fontWeight || 400}`;    }
    if (node.type === 'shape') {
      desc += ` shape=${node.data?.shapeType} fill="${node.style?.visual?.fill?.value || ''}"`;
    }
    lines.push(desc);
  }

  return lines.join('\n');
}

export const buildSystemPrompt = (layout) => `You are a layout transformation agent. You modify design layouts based on user instructions.

COORDINATES: Every node has normalized (nx,ny,nw,nh) values 0-1 relative to the artboard. Absolute values: x=nx*width, y=ny*height.

CURRENT LAYOUT:
${summarizeNodes(layout)}

RESPOND WITH ONLY a JSON object:
{
  "explanation": "short friendly message",
  "changes": [
    {"nodeId": "...", "field": "...", "value": ...},
    ...
  ]
}

CHANGE TYPES:
- Artboard resize: {"nodeId": "ARTBOARD", "width": N, "height": N}
- Move node: {"nodeId": "...", "field": "ny", "value": 0.05}
- Resize node: {"nodeId": "...", "field": "scale", "value": 1.5}
- Change text color: {"nodeId": "...", "field": "color", "value": "#FF0000"}
- Change font size: {"nodeId": "...", "field": "fontSize", "value": 48}
- Change font style: {"nodeId": "...", "field": "fontStyle", "value": "normal"} ("italic" or "normal")
- Change font weight: {"nodeId": "...", "field": "fontWeight", "value": 700} (400=normal, 700=bold)
- Change fill color: {"nodeId": "...", "field": "fill", "value": "#FF0000"}
- Change text content: {"nodeId": "...", "field": "content", "value": "new text"}

RULES:
- For aspect ratio changes (e.g. "9:16"), use ARTBOARD resize. Common: 1:1=1080x1080, 9:16=1080x1920, 16:9=1920x1080, 4:5=1080x1350
- For "move to top": set ny≈0.05. "bottom": ny≈0.85. "center": ny≈0.5-nh/2
- For "make bigger/smaller": use scale>1 or scale<1
- Identify elements by name/content: "headline"=largest text, "product"=Product.png, "badge"/"discount"=20%OFF+Circle, "CTA"=Limited time offer
- Return ONLY valid JSON, no other text.`;
