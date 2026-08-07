import React, { useState } from 'react';
import { Sparkles, X, ArrowRight, RefreshCw, Layers, Repeat, Wrench, Zap } from 'lucide-react';

interface AICopilotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerateWorkflow: (prompt: string) => Promise<void>;
}

export const AICopilotModal: React.FC<AICopilotModalProps> = ({
  isOpen,
  onClose,
  onGenerateWorkflow,
}) => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      await onGenerateWorkflow(prompt);
      onClose();
      setPrompt('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const samplePrompts = [
    'Build an agent workflow that researches a topic, uses a web search tool, drafts a newsletter, and loops to refine quality until score >= 80.',
    'Create an automated code review pipeline that generates code, runs a unit test tool, and loops back to fix bugs if test fails.',
    'Build a customer feedback batch analyzer that iterates over an array of reviews using For-Each loop and calls a sentiment tool.',
  ];

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5 text-slate-100 animate-in fade-in zoom-in duration-200">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-amber-300">
              <Sparkles className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">AI Flow & Tool Copilot</h3>
              <p className="text-xs text-slate-400">Natural language workflow & tool generator</p>
            </div>
          </div>

          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Text Prompt */}
        <div>
          <label className="block text-xs font-bold text-slate-300 mb-2">
            Describe what you want the multi-agent workflow to accomplish:
          </label>
          <textarea
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='e.g. "Create a workflow that takes research topic, uses Web Search tool, evaluates quality score, loops until quality > 80, and formats markdown report"'
            className="w-full bg-slate-950 text-slate-100 text-xs rounded-2xl border border-slate-700 p-3.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed"
          />
        </div>

        {/* Quick Presets */}
        <div>
          <span className="block text-[11px] font-bold text-slate-400 mb-2">Quick Prompt Presets:</span>
          <div className="space-y-2">
            {samplePrompts.map((p, i) => (
              <button
                key={i}
                onClick={() => setPrompt(p)}
                className="w-full text-left p-2.5 rounded-xl bg-slate-950/60 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs transition-colors flex items-center justify-between group"
              >
                <span className="line-clamp-1">{p}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-indigo-400 shrink-0 ml-2" />
              </button>
            ))}
          </div>
        </div>

        {/* Generate Trigger */}
        <button
          id="btn-confirm-generate-copilot"
          onClick={handleGenerate}
          disabled={isGenerating || !prompt.trim()}
          className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin text-white" />
              <span>Synthesizing Multi-Agent Workflow & Tools...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>Write Workflow & Tools into Canvas</span>
            </>
          )}
        </button>

      </div>
    </div>
  );
};
