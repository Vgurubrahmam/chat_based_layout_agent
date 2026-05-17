// App.jsx — Responsive layout with shadcn/ui and preview modal
import { useLayoutAgent } from './hooks/useLayoutAgent.js';
import ChatWindow from './components/ChatWindow.jsx';
import ChatInput from './components/ChatInput.jsx';
import WireframePreview from './components/WireframePreview.jsx';
import JsonViewer from './components/JsonViewer.jsx';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useState } from 'react';
import { RotateCcw, Eye, Code2, PanelRightClose, PanelRightOpen } from 'lucide-react';

const SUGGESTED_PROMPTS = [
  'Convert this to 9:16',
  'Make the headline smaller',
  'Move the headline to the top',
  'Change headline color to red',
  'Make the discount badge bigger',
  'Center the product',
];

export default function App() {
  const { layout, messages, loading, sendMessage, resetLayout } = useLayoutAgent();
  const [showJson, setShowJson] = useState(false);

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* ═══ Top Bar ═══ */}
      <header className="flex items-center justify-between px-4 md:px-6 py-3 border-b border-border bg-card shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg bg-primary text-primary-foreground font-bold">
            ✦
          </div>
          <div>
            <h1 className="text-base font-bold text-foreground">Layout Agent</h1>
            <p className="text-[10px] text-muted-foreground -mt-0.5 hidden sm:block">
              AI-powered design transformation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Preview Modal — for mobile or quick fullscreen view */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <Eye className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Preview</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl w-[95vw] h-[85vh] flex flex-col p-0 gap-0">
              <DialogHeader className="px-6 py-4 border-b border-border shrink-0">
                <DialogTitle className="flex items-center gap-2">
                  Wireframe Preview
                  <Badge variant="secondary" className="font-mono text-xs">
                    {layout.nodes[layout.rootNodes[0]]?.width} × {layout.nodes[layout.rootNodes[0]]?.height}
                  </Badge>
                </DialogTitle>
              </DialogHeader>
              <div className="flex-1 overflow-auto">
                <WireframePreview layout={layout} />
              </div>
            </DialogContent>
          </Dialog>

          {/* Toggle JSON panel (desktop only) */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowJson(!showJson)}
            className="gap-1.5 text-xs"
          >
            {showJson ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
            <span>{showJson ? 'Hide JSON' : 'JSON'}</span>
          </Button>

          {/* Reset */}
          <Button variant="outline" size="sm" onClick={resetLayout} className="gap-1.5 text-xs">
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>
        </div>
      </header>

      {/* ═══ Main Content ═══ */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Chat Panel — fills available space */}
        <div className="flex-1 flex flex-col bg-card min-w-0">
          {/* Suggested prompts */}
          <div className="px-3 pt-3 pb-2 flex flex-wrap gap-1.5 border-b border-border shrink-0">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                onClick={() => sendMessage(prompt)}
                disabled={loading}
                className="text-[10px] px-2.5 py-1 rounded-full bg-secondary text-muted-foreground hover:text-foreground hover:bg-accent transition-all cursor-pointer border border-border disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {prompt}
              </button>
            ))}
          </div>

          <ChatWindow messages={messages} loading={loading} />
          <ChatInput onSend={sendMessage} disabled={loading} />
        </div>

        {/* JSON Viewer Panel (toggleable) */}
        {showJson && (
          <div className="w-full sm:w-[400px] md:w-[450px] border-l border-border bg-card animate-fade-in shrink-0 flex flex-col">
            <JsonViewer layout={layout} />
          </div>
        )}
      </div>
    </div>
  );
}
