import React from 'react';
import { 
  Workflow as WorkflowIcon, 
  Wrench, 
  Users, 
  Play, 
  Sparkles, 
  History, 
  Cpu, 
  Plus, 
  CheckCircle2, 
  Layers, 
  RefreshCw,
  Settings
} from 'lucide-react';
import { Workflow } from '../types';

interface HeaderProps {
  activeTab: 'canvas' | 'tools' | 'agents' | 'history' | 'settings';
  setActiveTab: (tab: 'canvas' | 'tools' | 'agents' | 'history' | 'settings') => void;
  workflows: Workflow[];
  selectedWorkflow: Workflow | null;
  onSelectWorkflow: (wf: Workflow) => void;
  onOpenAICopilot: () => void;
  onOpenNewWorkflow: () => void;
  onRunWorkflow: () => void;
  isRunning: boolean;
  hasGeminiKey: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  workflows,
  selectedWorkflow,
  onSelectWorkflow,
  onOpenAICopilot,
  onOpenNewWorkflow,
  onRunWorkflow,
  isRunning,
  hasGeminiKey,
}) => {
  return (
    <header id="main-header" className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* App Branding & Logo */}
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/20">
              <WorkflowIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                  AgentOrchestrator
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-medium">
                  v2.5
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                Multi-Agent Workflows & Tool Creation Platform
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav id="header-nav-tabs" className="hidden md:flex items-center space-x-1 bg-slate-950/60 p-1 rounded-xl border border-slate-800/80">
            <button
              id="tab-btn-canvas"
              onClick={() => setActiveTab('canvas')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'canvas'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>Canvas Flow</span>
            </button>

            <button
              id="tab-btn-tools"
              onClick={() => setActiveTab('tools')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'tools'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Wrench className="h-4 w-4" />
              <span>Tool Studio</span>
            </button>

            <button
              id="tab-btn-agents"
              onClick={() => setActiveTab('agents')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'agents'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Agents Roster</span>
            </button>

            <button
              id="tab-btn-history"
              onClick={() => setActiveTab('history')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'history'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <History className="h-4 w-4" />
              <span>Execution Runs</span>
            </button>

            <button
              id="tab-btn-settings"
              onClick={() => setActiveTab('settings')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'settings'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Settings className="h-4 w-4" />
              <span>Model Settings</span>
            </button>
          </nav>

          {/* Actions & Selector */}
          <div className="flex items-center space-x-3">
            {/* Active Workflow Selector */}
            {activeTab === 'canvas' && (
              <div className="flex items-center space-x-2">
                <select
                  id="workflow-selector-dropdown"
                  value={selectedWorkflow?.id || ''}
                  onChange={(e) => {
                    const wf = workflows.find((w) => w.id === e.target.value);
                    if (wf) onSelectWorkflow(wf);
                  }}
                  className="bg-slate-950 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none max-w-[200px] truncate"
                >
                  {workflows.map((wf) => (
                    <option key={wf.id} value={wf.id}>
                      {wf.name}
                    </option>
                  ))}
                </select>

                <button
                  id="btn-create-workflow"
                  onClick={onOpenNewWorkflow}
                  title="Create Blank Workflow"
                  className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg border border-slate-700 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* AI Workflow Copilot Generator */}
            <button
              id="btn-ai-copilot"
              onClick={onOpenAICopilot}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-sm transition-all hover:shadow-indigo-500/20 active:scale-95"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300 animate-pulse" />
              <span>AI Flow Writer</span>
            </button>

            {/* Run Workflow Test Button */}
            {activeTab === 'canvas' && selectedWorkflow && (
              <button
                id="btn-run-workflow-test"
                onClick={onRunWorkflow}
                disabled={isRunning}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-md ${
                  isRunning
                    ? 'bg-amber-600 text-white cursor-wait opacity-80'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30 active:scale-95'
                }`}
              >
                {isRunning ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin text-white" />
                    <span>Executing Loop...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    <span>Test Flow</span>
                  </>
                )}
              </button>
            )}

            {/* Model Provider Indicator */}
            <div className="hidden lg:flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-400">
              <Cpu className="h-3.5 w-3.5 text-indigo-400" />
              <span>{hasGeminiKey ? 'Gemini 3.6 Flash' : 'Local Sandbox'}</span>
              <span className={`h-2 w-2 rounded-full ${hasGeminiKey ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            </div>

          </div>
        </div>
      </div>
    </header>
  );
};
