import React, { useState } from 'react';
import { 
  Wrench, 
  Plus, 
  Sparkles, 
  Code, 
  Globe, 
  Trash2, 
  Play, 
  Check, 
  AlertCircle, 
  Copy, 
  Settings, 
  Terminal, 
  Cpu,
  Edit2
} from 'lucide-react';
import { Tool, ToolParameter } from '../types';

interface ToolStudioProps {
  tools: Tool[];
  onSaveTool: (tool: Tool) => void;
  onDeleteTool: (toolId: string) => void;
  onGenerateToolWithAI: (prompt: string) => Promise<Tool>;
}

export const ToolStudio: React.FC<ToolStudioProps> = ({
  tools,
  onSaveTool,
  onDeleteTool,
  onGenerateToolWithAI,
}) => {
  const [selectedTool, setSelectedTool] = useState<Tool | null>(tools[0] || null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [sandboxInputs, setSandboxInputs] = useState<string>('{}');
  const [sandboxResult, setSandboxResult] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);

  // Form states for creating/editing tool
  const [isEditing, setIsEditing] = useState(false);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<'utility' | 'api' | 'llm_code' | 'data' | 'system' | 'custom'>('custom');
  const [formType, setFormType] = useState<'javascript' | 'http' | 'builtin'>('javascript');
  const [formDescription, setFormDescription] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formHttpUrl, setFormHttpUrl] = useState('');
  const [formHttpMethod, setFormHttpMethod] = useState<'GET' | 'POST'>('GET');
  const [formParameters, setFormParameters] = useState<ToolParameter[]>([]);

  // Initialize edit form
  const handleSelectTool = (t: Tool) => {
    setSelectedTool(t);
    setIsEditing(false);
    setFormName(t.name);
    setFormCategory(t.category);
    setFormType(t.type as any);
    setFormDescription(t.description);
    setFormCode(t.code || '');
    setFormHttpUrl(t.httpUrl || '');
    setFormHttpMethod(t.httpMethod || 'GET');
    setFormParameters(t.parameters || []);

    // Prep default sample arguments
    const defaultObj: Record<string, any> = {};
    t.parameters?.forEach((p) => {
      defaultObj[p.name] = p.defaultValue ?? (p.type === 'number' ? 100 : p.type === 'boolean' ? true : 'sample string');
    });
    setSandboxInputs(JSON.stringify(defaultObj, null, 2));
    setSandboxResult(null);
  };

  const handleStartNewTool = () => {
    const newT: Tool = {
      id: `tool_custom_${Date.now()}`,
      name: 'New Custom Tool',
      description: 'Executes custom JavaScript function logic or REST endpoint.',
      category: 'custom',
      type: 'javascript',
      code: `function execute(inputs) {
  // Your tool logic here
  const inputData = inputs.data || "hello";
  return {
    success: true,
    result: "Processed: " + inputData,
    timestamp: new Date().toISOString()
  };
}`,
      parameters: [
        { name: 'data', type: 'string', description: 'Input data payload', required: true },
      ],
      isCustom: true,
      createdAt: new Date().toISOString(),
    };
    setSelectedTool(newT);
    setIsEditing(true);
    handleSelectTool(newT);
  };

  // Generate Tool with AI
  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setIsGenerating(true);
    try {
      const generated = await onGenerateToolWithAI(aiPrompt);
      handleSelectTool(generated);
      setAiPrompt('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Save tool edits
  const handleSave = () => {
    if (!selectedTool) return;
    const updated: Tool = {
      ...selectedTool,
      name: formName,
      category: formCategory,
      type: formType,
      description: formDescription,
      code: formCode,
      httpUrl: formHttpUrl,
      httpMethod: formHttpMethod,
      parameters: formParameters,
    };
    onSaveTool(updated);
    setSelectedTool(updated);
    setIsEditing(false);
  };

  // Parameter Builder Actions
  const handleAddParameter = () => {
    setFormParameters([
      ...formParameters,
      { name: `param_${formParameters.length + 1}`, type: 'string', description: 'Parameter description', required: true },
    ]);
  };

  const handleRemoveParameter = (idx: number) => {
    setFormParameters(formParameters.filter((_, i) => i !== idx));
  };

  // Sandbox Test Runner
  const handleRunSandbox = async () => {
    if (!selectedTool) return;
    setIsTesting(true);
    setSandboxResult(null);

    let parsedInputs = {};
    try {
      parsedInputs = JSON.parse(sandboxInputs);
    } catch (e: any) {
      setSandboxResult({ error: `Invalid JSON inputs: ${e.message}`, success: false });
      setIsTesting(false);
      return;
    }

    try {
      if (selectedTool.type === 'javascript' && selectedTool.code) {
        const sandboxFunc = new Function('inputs', `${selectedTool.code}\nreturn execute(inputs);`);
        const result = sandboxFunc(parsedInputs);
        setSandboxResult({ result, success: true });
      } else if (selectedTool.type === 'http' && selectedTool.httpUrl) {
        const res = await fetch(selectedTool.httpUrl, { method: selectedTool.httpMethod || 'GET' });
        const data = await res.json();
        setSandboxResult({ data, status: res.status, success: true });
      } else {
        setSandboxResult({ result: parsedInputs, note: 'Builtin tool simulation response', success: true });
      }
    } catch (err: any) {
      setSandboxResult({ error: err.message, success: false });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div id="tool-studio-view" className="flex-1 flex bg-slate-950 text-slate-100 h-[calc(100vh-4rem)] overflow-hidden">
      
      {/* Left Sidebar: Tools List & AI Generator */}
      <div id="tools-list-sidebar" className="w-80 bg-slate-900 border-r border-slate-800 p-4 flex flex-col justify-between overflow-y-auto">
        <div>
          {/* AI Tool Generator Box */}
          <div className="bg-gradient-to-br from-indigo-950/80 via-slate-900 to-purple-950/80 p-4 rounded-2xl border border-indigo-500/30 mb-5 shadow-lg">
            <div className="flex items-center space-x-2 text-indigo-300 font-bold text-xs mb-2">
              <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
              <span>AI Tool Writer</span>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              Describe a tool in natural language, and AI will auto-write the code, schema, and parameters.
            </p>
            <textarea
              rows={2}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='e.g. "Create a tool that calculates compound interest over N years"'
              className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 p-2.5 mb-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
            <button
              id="btn-generate-tool-ai"
              onClick={handleAIGenerate}
              disabled={isGenerating || !aiPrompt.trim()}
              className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-md transition-all disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Cpu className="h-4 w-4 animate-spin text-white" />
                  <span>Writing Tool Code...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  <span>Generate Tool Code</span>
                </>
              )}
            </button>
          </div>

          {/* Header & Create Tool Button */}
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Tool Library</h3>
            <button
              id="btn-add-tool-manual"
              onClick={handleStartNewTool}
              className="flex items-center space-x-1 text-xs font-bold text-indigo-400 hover:text-indigo-300"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Tool</span>
            </button>
          </div>

          {/* Tools List */}
          <div className="space-y-2">
            {tools.map((tool) => (
              <div
                key={tool.id}
                onClick={() => handleSelectTool(tool)}
                className={`p-3 rounded-xl border cursor-pointer transition-all ${
                  selectedTool?.id === tool.id
                    ? 'bg-indigo-950/60 border-indigo-500 text-white shadow-md'
                    : 'bg-slate-900/80 hover:bg-slate-800 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs truncate max-w-[170px]">{tool.name}</span>
                  <span
                    className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                      tool.type === 'javascript'
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                        : tool.type === 'http'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {tool.type}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-1">{tool.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Tool Editor & Inspector Workspace */}
      {selectedTool ? (
        <div id="tool-editor-workspace" className="flex-1 flex flex-col h-full overflow-y-auto p-6 space-y-6">
          
          {/* Top Title & Actions */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <div className="flex items-center space-x-3">
                <h2 className="text-xl font-bold text-white">{selectedTool.name}</h2>
                <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 font-mono border border-slate-700">
                  {selectedTool.category}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{selectedTool.description}</p>
            </div>

            <div className="flex items-center space-x-3">
              {isEditing ? (
                <button
                  id="btn-save-tool"
                  onClick={handleSave}
                  className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md"
                >
                  <Check className="h-4 w-4" />
                  <span>Save Changes</span>
                </button>
              ) : (
                <button
                  id="btn-edit-tool"
                  onClick={() => setIsEditing(true)}
                  className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center space-x-1.5 border border-slate-700"
                >
                  <Edit2 className="h-4 w-4" />
                  <span>Edit Tool</span>
                </button>
              )}

              {selectedTool.isCustom && (
                <button
                  id="btn-delete-tool"
                  onClick={() => {
                    onDeleteTool(selectedTool.id);
                    setSelectedTool(tools[0] || null);
                  }}
                  className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Form / View Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Left Column: Code / Configuration */}
            <div className="space-y-5">
              
              {/* Tool Meta Form */}
              {isEditing ? (
                <div className="space-y-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Tool Name</label>
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Execution Type</label>
                      <select
                        value={formType}
                        onChange={(e) => setFormType(e.target.value as any)}
                        className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      >
                        <option value="javascript">JavaScript Function</option>
                        <option value="http">HTTP REST Request</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Category</label>
                      <select
                        value={formCategory}
                        onChange={(e) => setFormCategory(e.target.value as any)}
                        className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      >
                        <option value="utility">Utility</option>
                        <option value="api">API</option>
                        <option value="data">Data Processing</option>
                        <option value="custom">Custom</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Description</label>
                    <input
                      type="text"
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              ) : null}

              {/* Code Sandbox or HTTP config */}
              <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Code className="h-4 w-4 text-purple-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Executable Code Implementation
                    </h3>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">JS Sandbox Engine</span>
                </div>

                {formType === 'javascript' ? (
                  <textarea
                    rows={12}
                    disabled={!isEditing}
                    value={isEditing ? formCode : selectedTool.code || ''}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="w-full bg-slate-950 text-purple-300 font-mono text-xs rounded-xl border border-slate-800 p-3 focus:ring-2 focus:ring-purple-500 focus:outline-none leading-relaxed disabled:opacity-90"
                  />
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">HTTP Endpoint URL</label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={isEditing ? formHttpUrl : selectedTool.httpUrl || ''}
                        onChange={(e) => setFormHttpUrl(e.target.value)}
                        className="w-full bg-slate-950 text-cyan-300 font-mono text-xs rounded-xl border border-slate-800 px-3 py-2"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Parameter Schema Builder */}
              <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Input Parameters Schema
                  </h3>
                  {isEditing && (
                    <button
                      onClick={handleAddParameter}
                      className="flex items-center space-x-1 text-xs text-indigo-400 hover:text-indigo-300 font-bold"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Param</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {(isEditing ? formParameters : selectedTool.parameters || []).map((param, i) => (
                    <div key={i} className="flex items-center space-x-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={param.name}
                        onChange={(e) => {
                          const updated = [...formParameters];
                          updated[i].name = e.target.value;
                          setFormParameters(updated);
                        }}
                        placeholder="Param name"
                        className="w-1/3 bg-slate-900 text-slate-200 font-mono text-xs rounded-lg border border-slate-800 px-2 py-1"
                      />

                      <select
                        disabled={!isEditing}
                        value={param.type}
                        onChange={(e) => {
                          const updated = [...formParameters];
                          updated[i].type = e.target.value as any;
                          setFormParameters(updated);
                        }}
                        className="w-1/4 bg-slate-900 text-slate-200 text-xs rounded-lg border border-slate-800 px-2 py-1"
                      >
                        <option value="string">string</option>
                        <option value="number">number</option>
                        <option value="boolean">boolean</option>
                        <option value="json">json</option>
                      </select>

                      <input
                        type="text"
                        disabled={!isEditing}
                        value={param.description}
                        onChange={(e) => {
                          const updated = [...formParameters];
                          updated[i].description = e.target.value;
                          setFormParameters(updated);
                        }}
                        placeholder="Description"
                        className="flex-1 bg-slate-900 text-slate-300 text-xs rounded-lg border border-slate-800 px-2 py-1"
                      />

                      {isEditing && (
                        <button onClick={() => handleRemoveParameter(i)} className="p-1 text-slate-500 hover:text-rose-400">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Live Interactive Sandbox Test Runner */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
                  <div className="flex items-center space-x-2 text-emerald-400">
                    <Terminal className="h-4 w-4" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      Live Tool Sandbox Tester
                    </h3>
                  </div>
                  <span className="text-[10px] text-emerald-400/80 font-mono font-bold">Isolated VM</span>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Test Arguments (JSON Payload)
                    </label>
                    <textarea
                      rows={5}
                      value={sandboxInputs}
                      onChange={(e) => setSandboxInputs(e.target.value)}
                      className="w-full bg-slate-950 text-emerald-300 font-mono text-xs rounded-xl border border-slate-800 p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <button
                    id="btn-run-tool-sandbox"
                    onClick={handleRunSandbox}
                    disabled={isTesting}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/20 transition-all"
                  >
                    {isTesting ? (
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    ) : (
                      <>
                        <Play className="h-4 w-4 fill-current" />
                        <span>Execute Tool in Sandbox</span>
                      </>
                    )}
                  </button>

                  {/* Sandbox Result View */}
                  {sandboxResult && (
                    <div className="mt-4 pt-4 border-t border-slate-800">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-300">Sandbox Output:</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            sandboxResult.success ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                          }`}
                        >
                          {sandboxResult.success ? 'Success' : 'Error'}
                        </span>
                      </div>
                      <pre className="bg-slate-950 text-slate-200 text-xs font-mono p-3 rounded-xl border border-slate-800 overflow-x-auto max-h-60 leading-relaxed">
                        {JSON.stringify(sandboxResult, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>
      ) : null}
    </div>
  );
};
