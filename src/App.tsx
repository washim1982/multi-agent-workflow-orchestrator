import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Canvas } from './components/Canvas';
import { ToolStudio } from './components/ToolStudio';
import { AgentsManager } from './components/AgentsManager';
import { ExecutionHistoryView } from './components/ExecutionHistoryView';
import { SettingsView } from './components/SettingsView';
import { TestFlowDrawer } from './components/TestFlowDrawer';
import { AICopilotModal } from './components/AICopilotModal';
import { Workflow, Tool, Agent, ExecutionRun, ModelSettings } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'canvas' | 'tools' | 'agents' | 'history' | 'settings'>('canvas');
  
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [tools, setTools] = useState<Tool[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [historyRuns, setHistoryRuns] = useState<ExecutionRun[]>([]);
  const [modelSettings, setModelSettings] = useState<ModelSettings>({
    local: {
      ollama: { baseUrl: 'http://localhost:11434', defaultModel: 'llama3.2', enabled: true },
      lmstudio: { baseUrl: 'http://localhost:1234/v1', defaultModel: 'local-model', enabled: true },
      llamacpp: { baseUrl: 'http://localhost:8080', apiPath: '/v1/chat/completions', contextSize: 4096, enabled: true },
    },
    cloud: {
      gemini: { apiKey: '', defaultModel: 'gemini-3.6-flash', enabled: true },
      openai: { apiKey: '', defaultModel: 'gpt-4o', enabled: false },
      anthropic: { apiKey: '', defaultModel: 'claude-3-5-sonnet-20241022', enabled: false },
      custom: { name: 'Custom API', baseUrl: 'https://api.groq.com/openai/v1', defaultModel: 'llama-3.3-70b-versatile', enabled: false },
    },
    defaultProvider: 'gemini',
  });

  const [hasGeminiKey, setHasGeminiKey] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [currentRun, setCurrentRun] = useState<ExecutionRun | null>(null);

  const [isTestDrawerOpen, setIsTestDrawerOpen] = useState<boolean>(false);
  const [isAICopilotOpen, setIsAICopilotOpen] = useState<boolean>(false);

  // Real-time canvas node execution state
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [runningNodeId, setRunningNodeId] = useState<string | null>(null);
  const [nodeStatuses, setNodeStatuses] = useState<Record<string, 'idle' | 'running' | 'success' | 'error' | 'looping'>>({});
  const [loopIterations, setLoopIterations] = useState<Record<string, number>>({});

  // Fetch initial state from backend API
  const fetchData = async () => {
    try {
      const [healthRes, wfRes, toolsRes, agentsRes, historyRes, settingsRes] = await Promise.all([
        fetch('/api/health').then((r) => r.json()).catch(() => ({ hasGeminiKey: true })),
        fetch('/api/workflows').then((r) => r.json()),
        fetch('/api/tools').then((r) => r.json()),
        fetch('/api/agents').then((r) => r.json()),
        fetch('/api/history').then((r) => r.json()),
        fetch('/api/settings').then((r) => r.json()).catch(() => null),
      ]);

      setHasGeminiKey(healthRes.hasGeminiKey);
      if (Array.isArray(wfRes) && wfRes.length > 0) {
        setWorkflows(wfRes);
        setSelectedWorkflow(wfRes[0]);
      }
      if (Array.isArray(toolsRes)) setTools(toolsRes);
      if (Array.isArray(agentsRes)) setAgents(agentsRes);
      if (Array.isArray(historyRes)) setHistoryRuns(historyRes);
      if (settingsRes && typeof settingsRes === 'object') setModelSettings(settingsRes);
    } catch (err) {
      console.error('Error loading initial data:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Settings Handlers
  const handleSaveModelSettings = async (updated: ModelSettings) => {
    setModelSettings(updated);
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
    } catch (err) {
      console.error('Failed to save settings:', err);
    }
  };

  const handleTestConnection = async (provider: string, config: any) => {
    try {
      const res = await fetch('/api/settings/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, config }),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, message: `Network request error: ${err.message}` };
    }
  };

  // Workflow Handlers
  const handleUpdateWorkflow = async (updated: Workflow) => {
    setWorkflows(workflows.map((w) => (w.id === updated.id ? updated : w)));
    setSelectedWorkflow(updated);

    try {
      await fetch(`/api/workflows/${updated.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
    } catch (e) {
      console.error('Failed to update workflow:', e);
    }
  };

  const handleCreateNewWorkflow = () => {
    const newWf: Workflow = {
      id: `wf_custom_${Date.now()}`,
      name: `New Workflow ${workflows.length + 1}`,
      description: 'Multi-agent orchestration workflow canvas',
      category: 'Custom',
      sampleInputs: { topic: 'Sample task input' },
      nodes: [
        { id: 'node_in', type: 'input', label: 'Inputs', position: { x: 100, y: 200 }, config: { inputSchema: { topic: 'Sample task input' } } },
        { id: 'node_ag', type: 'agent', label: 'Agent Task', position: { x: 380, y: 200 }, config: { agentId: agents[0]?.id } },
        { id: 'node_out', type: 'output', label: 'Output', position: { x: 660, y: 200 }, config: { outputFormat: 'json' } },
      ],
      edges: [
        { id: 'e1', source: 'node_in', target: 'node_ag' },
        { id: 'e2', source: 'node_ag', target: 'node_out' },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setWorkflows([newWf, ...workflows]);
    setSelectedWorkflow(newWf);
  };

  // Tool Handlers
  const handleSaveTool = async (tool: Tool) => {
    const exists = tools.some((t) => t.id === tool.id);
    const updatedList = exists ? tools.map((t) => (t.id === tool.id ? tool : t)) : [tool, ...tools];
    setTools(updatedList);

    try {
      await fetch('/api/tools' + (exists ? `/${tool.id}` : ''), {
        method: exists ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tool),
      });
    } catch (e) {
      console.error('Failed to save tool:', e);
    }
  };

  const handleDeleteTool = async (toolId: string) => {
    setTools(tools.filter((t) => t.id !== toolId));
    try {
      await fetch(`/api/tools/${toolId}`, { method: 'DELETE' });
    } catch (e) {
      console.error('Failed to delete tool:', e);
    }
  };

  const handleGenerateToolWithAI = async (prompt: string): Promise<Tool> => {
    const res = await fetch('/api/tools/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    const generatedTool = await res.json();
    setTools([generatedTool, ...tools]);
    return generatedTool;
  };

  // Agent Handlers
  const handleSaveAgent = async (agent: Agent) => {
    const exists = agents.some((a) => a.id === agent.id);
    const updatedList = exists ? agents.map((a) => (a.id === agent.id ? agent : a)) : [...agents, agent];
    setAgents(updatedList);

    try {
      await fetch('/api/agents' + (exists ? `/${agent.id}` : ''), {
        method: exists ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(agent),
      });
    } catch (e) {
      console.error('Failed to save agent:', e);
    }
  };

  const handleDeleteAgent = (agentId: string) => {
    setAgents(agents.filter((a) => a.id !== agentId));
  };

  // AI Copilot Workflow Generator
  const handleGenerateWorkflowAI = async (prompt: string) => {
    const res = await fetch('/api/generate-workflow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    const newWorkflow = await res.json();
    setWorkflows([newWorkflow, ...workflows]);
    setSelectedWorkflow(newWorkflow);
    setActiveTab('canvas');
    // Refresh tools list in case new tools were auto-created
    const refreshedTools = await fetch('/api/tools').then((r) => r.json());
    setTools(refreshedTools);
  };

  // WORKFLOW EXECUTION RUNNER (With Real-Time Visual Highlights & Loop Tracing)
  const handleExecuteWorkflow = async (overrideInputs?: Record<string, any>) => {
    if (!selectedWorkflow) return;

    setIsRunning(true);
    setIsTestDrawerOpen(true);
    setCurrentRun(null);

    const inputsToUse = overrideInputs || selectedWorkflow.sampleInputs || {};

    try {
      const res = await fetch('/api/execute-workflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflowId: selectedWorkflow.id,
          workflow: selectedWorkflow,
          inputs: inputsToUse,
        }),
      });

      const runResult: ExecutionRun = await res.json();
      setCurrentRun(runResult);
      setHistoryRuns([runResult, ...historyRuns]);

      // Animate execution nodes step by step on canvas
      if (runResult.steps) {
        for (const step of runResult.steps) {
          setRunningNodeId(step.nodeId);
          setNodeStatuses((prev) => ({ ...prev, [step.nodeId]: 'running' }));

          if (step.iterationIndex) {
            setLoopIterations((prev) => ({ ...prev, [step.nodeId]: step.iterationIndex }));
          }

          // Short delay for visual tracer
          await new Promise((r) => setTimeout(r, 600));

          setNodeStatuses((prev) => ({ ...prev, [step.nodeId]: 'success' }));
        }
      }
    } catch (err) {
      console.error('Workflow execution failed:', err);
    } finally {
      setIsRunning(false);
      setRunningNodeId(null);
    }
  };

  return (
    <div id="app-root-container" className="min-h-screen bg-slate-950 flex flex-col font-sans text-slate-100 antialiased">
      
      {/* App Header Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        workflows={workflows}
        selectedWorkflow={selectedWorkflow}
        onSelectWorkflow={setSelectedWorkflow}
        onOpenAICopilot={() => setIsAICopilotOpen(true)}
        onOpenNewWorkflow={handleCreateNewWorkflow}
        onRunWorkflow={() => handleExecuteWorkflow()}
        isRunning={isRunning}
        hasGeminiKey={hasGeminiKey}
      />

      {/* Main Workspace Body */}
      <main className="flex-1 flex overflow-hidden">
        {activeTab === 'canvas' && selectedWorkflow && (
          <Canvas
            workflow={selectedWorkflow}
            workflows={workflows}
            onSelectWorkflow={setSelectedWorkflow}
            onOpenNewWorkflow={handleCreateNewWorkflow}
            agents={agents}
            tools={tools}
            onUpdateWorkflow={handleUpdateWorkflow}
            activeNodeId={activeNodeId}
            runningNodeId={runningNodeId}
            nodeStatuses={nodeStatuses}
            loopIterations={loopIterations}
            onRunTest={() => setIsTestDrawerOpen(true)}
          />
        )}

        {activeTab === 'tools' && (
          <ToolStudio
            tools={tools}
            onSaveTool={handleSaveTool}
            onDeleteTool={handleDeleteTool}
            onGenerateToolWithAI={handleGenerateToolWithAI}
          />
        )}

        {activeTab === 'agents' && (
          <AgentsManager
            agents={agents}
            tools={tools}
            onSaveAgent={handleSaveAgent}
            onDeleteAgent={handleDeleteAgent}
          />
        )}

        {activeTab === 'history' && (
          <ExecutionHistoryView historyRuns={historyRuns} />
        )}

        {activeTab === 'settings' && (
          <div className="flex-1 overflow-y-auto bg-slate-950 p-4 sm:p-6">
            <SettingsView
              settings={modelSettings}
              onSaveSettings={handleSaveModelSettings}
              onTestConnection={handleTestConnection}
            />
          </div>
        )}
      </main>

      {/* Test Flow Side Drawer */}
      {selectedWorkflow && (
        <TestFlowDrawer
          workflow={selectedWorkflow}
          isOpen={isTestDrawerOpen}
          onClose={() => setIsTestDrawerOpen(false)}
          onRunWorkflow={handleExecuteWorkflow}
          isRunning={isRunning}
          currentRun={currentRun}
        />
      )}

      {/* AI Copilot Workflow Writer Modal */}
      <AICopilotModal
        isOpen={isAICopilotOpen}
        onClose={() => setIsAICopilotOpen(false)}
        onGenerateWorkflow={handleGenerateWorkflowAI}
      />

    </div>
  );
}
