import React, { useState } from 'react';
import { Users, Plus, Cpu, Wrench, Check, Trash2, Settings, ShieldCheck, UserCheck } from 'lucide-react';
import { Agent, Tool, LLMProvider } from '../types';

interface AgentsManagerProps {
  agents: Agent[];
  tools: Tool[];
  onSaveAgent: (agent: Agent) => void;
  onDeleteAgent: (agentId: string) => void;
}

export const AgentsManager: React.FC<AgentsManagerProps> = ({
  agents,
  tools,
  onSaveAgent,
  onDeleteAgent,
}) => {
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(agents[0] || null);
  const [isEditing, setIsEditing] = useState(false);

  // Form states
  const [formName, setFormName] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formSystemPrompt, setFormSystemPrompt] = useState('');
  const [formProvider, setFormProvider] = useState<LLMProvider>('gemini');
  const [formModelName, setFormModelName] = useState('gemini-3.6-flash');
  const [formTemperature, setFormTemperature] = useState(0.5);
  const [formToolIds, setFormToolIds] = useState<string[]>([]);

  const handleSelectAgent = (ag: Agent) => {
    setSelectedAgent(ag);
    setIsEditing(false);
    setFormName(ag.name);
    setFormRole(ag.role);
    setFormSystemPrompt(ag.systemPrompt);
    setFormProvider(ag.provider || 'gemini');
    setFormModelName(ag.modelName || 'gemini-3.6-flash');
    setFormTemperature(ag.temperature || 0.5);
    setFormToolIds(ag.toolIds || []);
  };

  const handleNewAgent = () => {
    const newAg: Agent = {
      id: `agent_${Date.now()}`,
      name: 'Custom Agent Specialist',
      role: 'Domain Analyst',
      systemPrompt: 'You are a specialized AI agent tasked with processing inputs and executing assigned tools.',
      provider: 'gemini',
      modelName: 'gemini-3.6-flash',
      temperature: 0.5,
      toolIds: tools.slice(0, 2).map((t) => t.id),
    };
    setSelectedAgent(newAg);
    setIsEditing(true);
    handleSelectAgent(newAg);
  };

  const handleSave = () => {
    if (!selectedAgent) return;
    const updated: Agent = {
      ...selectedAgent,
      name: formName,
      role: formRole,
      systemPrompt: formSystemPrompt,
      provider: formProvider,
      modelName: formModelName,
      temperature: formTemperature,
      toolIds: formToolIds,
    };
    onSaveAgent(updated);
    setSelectedAgent(updated);
    setIsEditing(false);
  };

  const toggleToolAssigned = (toolId: string) => {
    if (formToolIds.includes(toolId)) {
      setFormToolIds(formToolIds.filter((id) => id !== toolId));
    } else {
      setFormToolIds([...formToolIds, toolId]);
    }
  };

  return (
    <div id="agents-manager-view" className="flex-1 flex bg-slate-950 text-slate-100 h-[calc(100vh-4rem)] overflow-hidden">
      
      {/* Left Roster Sidebar */}
      <div className="w-80 bg-slate-900 border-r border-slate-800 p-4 flex flex-col justify-between overflow-y-auto">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Multi-Agent Roster</h3>
            <button
              id="btn-add-agent"
              onClick={handleNewAgent}
              className="flex items-center space-x-1 text-xs font-bold text-indigo-400 hover:text-indigo-300"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Agent</span>
            </button>
          </div>

          <div className="space-y-2">
            {agents.map((ag) => (
              <div
                key={ag.id}
                onClick={() => handleSelectAgent(ag)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                  selectedAgent?.id === ag.id
                    ? 'bg-blue-950/60 border-blue-500 text-white shadow-md'
                    : 'bg-slate-900/80 hover:bg-slate-800 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs truncate max-w-[170px]">{ag.name}</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    {ag.modelName}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-1">{ag.role}</p>
                <div className="flex items-center space-x-2 mt-2 text-[10px] text-slate-500">
                  <Wrench className="h-3 w-3 text-purple-400" />
                  <span>{ag.toolIds?.length || 0} Tools Assigned</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Agent Details & Editor Workspace */}
      {selectedAgent ? (
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h2 className="text-xl font-bold text-white">{selectedAgent.name}</h2>
              <p className="text-xs text-slate-400 mt-1">{selectedAgent.role}</p>
            </div>

            <div className="flex items-center space-x-3">
              {isEditing ? (
                <button
                  id="btn-save-agent"
                  onClick={handleSave}
                  className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md"
                >
                  <Check className="h-4 w-4" />
                  <span>Save Agent Config</span>
                </button>
              ) : (
                <button
                  id="btn-edit-agent"
                  onClick={() => setIsEditing(true)}
                  className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center space-x-1.5 border border-slate-700"
                >
                  <Settings className="h-4 w-4" />
                  <span>Configure Agent</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Agent Form */}
            <div className="space-y-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Agent Name</label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={isEditing ? formName : selectedAgent.name}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Role & Responsibility</label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={isEditing ? formRole : selectedAgent.role}
                  onChange={(e) => setFormRole(e.target.value)}
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">LLM Provider</label>
                  <select
                    disabled={!isEditing}
                    value={isEditing ? formProvider : selectedAgent.provider}
                    onChange={(e) => {
                      const prov = e.target.value as LLMProvider;
                      setFormProvider(prov);
                      if (prov === 'gemini') setFormModelName('gemini-3.6-flash');
                      else if (prov === 'ollama') setFormModelName('llama3.2');
                      else if (prov === 'lmstudio') setFormModelName('local-model');
                      else if (prov === 'llamacpp') setFormModelName('llama.cpp-default');
                      else if (prov === 'openai') setFormModelName('gpt-4o');
                      else if (prov === 'anthropic') setFormModelName('claude-3-5-sonnet-20241022');
                      else if (prov === 'custom_openai') setFormModelName('custom-model');
                    }}
                    className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 px-3 py-2"
                  >
                    <option value="gemini">Google Gemini (Cloud)</option>
                    <option value="ollama">Ollama (Local Engine)</option>
                    <option value="lmstudio">LM Studio (Local Server)</option>
                    <option value="llamacpp">llama.cpp (Local Server)</option>
                    <option value="openai">OpenAI (Cloud)</option>
                    <option value="anthropic">Anthropic Claude (Cloud)</option>
                    <option value="custom_openai">Custom Endpoint API</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Model Name / ID</label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={isEditing ? formModelName : selectedAgent.modelName}
                    onChange={(e) => setFormModelName(e.target.value)}
                    placeholder="e.g. gemini-3.6-flash, llama3.2, gpt-4o"
                    className="w-full bg-slate-950 text-slate-200 font-mono text-xs rounded-xl border border-slate-700 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  System Instruction Prompt
                </label>
                <textarea
                  rows={6}
                  disabled={!isEditing}
                  value={isEditing ? formSystemPrompt : selectedAgent.systemPrompt}
                  onChange={(e) => setFormSystemPrompt(e.target.value)}
                  className="w-full bg-slate-950 text-slate-200 font-mono text-xs rounded-xl border border-slate-700 p-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Assigned Tools Selector */}
            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                Assigned Tool Capabilities
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Toggle tools this agent is authorized to call during workflow execution.
              </p>

              <div className="space-y-2">
                {tools.map((t) => {
                  const isAssigned = (isEditing ? formToolIds : selectedAgent.toolIds || []).includes(t.id);

                  return (
                    <div
                      key={t.id}
                      onClick={() => isEditing && toggleToolAssigned(t.id)}
                      className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                        isEditing ? 'cursor-pointer hover:border-slate-600' : ''
                      } ${
                        isAssigned
                          ? 'bg-purple-950/40 border-purple-500/60 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-xs">{t.name}</div>
                        <div className="text-[11px] text-slate-400 line-clamp-1">{t.description}</div>
                      </div>

                      <div
                        className={`h-5 w-5 rounded-full flex items-center justify-center border ${
                          isAssigned ? 'bg-purple-600 border-purple-500 text-white' : 'border-slate-700'
                        }`}
                      >
                        {isAssigned && <Check className="h-3 w-3" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </div>
      ) : null}
    </div>
  );
};
