// components/WireframePreview.jsx — Visual layout preview
import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';

function getNodeStyle(node) {
  const base = {
    image: { bg: 'var(--node-image)', border: 'rgba(99, 150, 255, 0.5)' },
    text: { bg: 'var(--node-text)', border: 'rgba(255, 190, 80, 0.6)' },
    shape: { bg: 'var(--node-shape)', border: 'rgba(255, 90, 90, 0.5)' }
  };
  return base[node.type] || { bg: '#333', border: '#555' };
}

function getNodeLabel(node) {
  if (node.data?.content) {
    const text = node.data.content.trim().replace(/\s+/g, ' ');
    return text.length > 30 ? text.slice(0, 30) + '…' : text;
  }
  return node.name || node.id;
}

export default function WireframePreview({ layout }) {
  const rootId = layout.rootNodes[0];
  const artboard = layout.nodes[rootId];
  const aspectRatio = artboard.height / artboard.width;
  const dimensionLabel = `${artboard.width} × ${artboard.height}`;

  const sortedChildren = useMemo(() => {
    const order = { shape: 0, image: 1, text: 2 };
    return [...(artboard.children || [])].sort((a, b) => {
      const nodeA = layout.nodes[a];
      const nodeB = layout.nodes[b];
      return (order[nodeA?.type] ?? 1) - (order[nodeB?.type] ?? 1);
    });
  }, [artboard.children, layout.nodes]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="text-sm font-semibold text-muted-foreground">Preview</h2>
        <Badge variant="secondary" className="font-mono text-xs">{dimensionLabel}</Badge>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 overflow-hidden">
        <div
          id="wireframe-container"
          className="relative w-full shadow-lg rounded-lg overflow-hidden border border-border"
          style={{
            maxWidth: '100%',
            paddingBottom: `${aspectRatio * 100}%`,
            background: artboard.data?.backgroundColor || 'oklch(0.175 0 0)'
          }}
        >
          {sortedChildren.map((childId, index) => {
            const node = layout.nodes[childId];
            if (!node) return null;

            const nodeStyle = getNodeStyle(node);
            const isShape = node.type === 'shape';
            const isCircle = node.data?.shapeType === 'circle';
            const isText = node.type === 'text';

            const fillColor = node.style?.visual?.fill?.value;
            const bgColor = isShape && fillColor && fillColor !== 'none' ? fillColor : nodeStyle.bg;

            return (
              <div
                key={childId}
                title={`${node.name || node.id}\n${Math.round(node.width)}×${Math.round(node.height)}`}
                className="absolute transition-all duration-500 ease-out overflow-hidden"
                style={{
                  left: `${node.nx * 100}%`,
                  top: `${node.ny * 100}%`,
                  width: `${node.nw * 100}%`,
                  height: `${node.nh * 100}%`,
                  background: bgColor,
                  border: `1px solid ${nodeStyle.border}`,
                  borderRadius: isCircle ? '50%' : '3px',
                  zIndex: index + 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '2px'
                }}
              >
                {isText ? (
                  <span
                    className="text-center leading-tight pointer-events-none select-none"
                    style={{
                      color: node.style?.visual?.color?.value || '#fff',
                      fontSize: `clamp(5px, ${node.nh * 8}vw, 14px)`,
                      fontWeight: node.style?.visual?.fontWeight || 400,
                      fontStyle: node.style?.visual?.fontStyle || 'normal',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      width: '100%'
                    }}
                  >
                    {getNodeLabel(node)}
                  </span>
                ) : (
                  <span className="text-center pointer-events-none select-none" style={{ fontSize: 'clamp(6px, 1vw, 10px)', color: 'rgba(255,255,255,0.7)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
                    {node.name}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
