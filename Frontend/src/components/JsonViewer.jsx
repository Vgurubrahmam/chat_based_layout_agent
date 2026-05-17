// components/JsonViewer.jsx — Collapsible JSON display with shadcn
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';

export default function JsonViewer({ layout }) {
  const [collapsed, setCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);

  const jsonString = JSON.stringify(layout, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="text-sm font-semibold text-muted-foreground">Layout JSON</h2>
        <div className="flex gap-1.5">
          <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 text-xs gap-1">
            {copied ? <><Check className="h-3 w-3" /> Copied</> : <><Copy className="h-3 w-3" /> Copy</>}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setCollapsed(!collapsed)} className="h-7 text-xs gap-1">
            {collapsed ? <><ChevronDown className="h-3 w-3" /> Expand</> : <><ChevronUp className="h-3 w-3" /> Collapse</>}
          </Button>
        </div>
      </div>
      {!collapsed ? (
        <div className="flex-1 overflow-hidden min-h-0">
          <ScrollArea className="h-full">
            <pre className="p-4 text-xs leading-5 text-muted-foreground font-mono whitespace-pre-wrap break-words">
              {jsonString}
            </pre>
          </ScrollArea>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
          JSON collapsed
        </div>
      )}
    </div>
  );
}
