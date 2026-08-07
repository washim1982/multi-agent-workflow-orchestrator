import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Server, 
  Cloud, 
  Terminal, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  Eye, 
  EyeOff, 
  Save, 
  Zap, 
  Cpu, 
  ShieldCheck, 
  Globe, 
  HardDrive, 
  HelpCircle,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import { ModelSettings, LLMProvider } from '../types';

interface SettingsViewProps {
  settings: ModelSettings;
  onSaveSettings: (updated: ModelSettings) => Promise<void>;
  onTestConnection: (provider: string, config: any) => Promise<{ success: boolean; message: string; models?: string[]; latencyMs?: number }>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onTestConnection,
}) => {
  const [formData, setFormData] = useState<ModelSettings>(settings);
  const [activeSubTab, setActiveSubTab] = useState<'local' | 'cloud' | 'defaults'>('local');
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  
  // Test Connection status state
  const [testResults, setTestResults] = useState<Record<string, { testing?: boolean; success?: boolean; message?: string; models?: string[]; latencyMs?: number }>>({});

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const toggleShowKey = (field: string) => {
    setShowKeys((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSaveSettings(formData);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Error saving settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async (providerKey: string, providerCategory: 'local' | 'cloud') => {
    setTestResults((prev) => ({
      ...prev,
      [providerKey]: { testing: true },
    }));

    let configToTest: any = {};
    if (providerCategory === 'local') {
      configToTest = formData.local[providerKey as keyof typeof formData.local];
    } else {
      configToTest = formData.cloud[providerKey as keyof typeof formData.cloud];
    }

    const res = await onTestConnection(providerKey, configToTest);

    setTestResults((prev) => ({
      ...prev,
      [providerKey]: {
        testing: false,
        success: res.success,
        message: res.message,
        models: res.models,
        latencyMs: res.latencyMs,
      },
    }));
  };

  return (
    <div id="settings-container" className="max-w-6xl mx-auto p-6 space-y-6">
      
      {/* Settings Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center space-x-4">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-500 via-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <SettingsIcon className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <span>Model & Infrastructure Configuration</span>
              <span className="text-xs font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full">
                Local & Cloud LLMs
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Configure endpoints, API keys, and server parameters for Ollama, LM Studio, llama.cpp, Gemini, OpenAI, Anthropic, and custom models.
            </p>
          </div>
        </div>

        {/* Save Changes CTA */}
        <div className="flex items-center space-x-3">
          {saveSuccess && (
            <div className="flex items-center space-x-1.5 text-xs text-emerald-400 font-medium bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 rounded-xl animate-fade-in">
              <CheckCircle2 className="h-4 w-4" />
              <span>Settings Saved!</span>
            </div>
          )}
          <button
            id="btn-save-model-settings"
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-semibold text-xs shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50"
          >
            {isSaving ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{isSaving ? 'Saving...' : 'Save Configurations'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
        <button
          id="subtab-local-models"
          onClick={() => setActiveSubTab('local')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeSubTab === 'local'
              ? 'bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Server className="h-4 w-4 text-emerald-400" />
          <span>Local Models (Ollama, LM Studio, llama.cpp)</span>
        </button>

        <button
          id="subtab-cloud-models"
          onClick={() => setActiveSubTab('cloud')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeSubTab === 'cloud'
              ? 'bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Cloud className="h-4 w-4 text-sky-400" />
          <span>Cloud API Providers (Gemini, OpenAI, Anthropic)</span>
        </button>

        <button
          id="subtab-default-provider"
          onClick={() => setActiveSubTab('defaults')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeSubTab === 'defaults'
              ? 'bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Cpu className="h-4 w-4 text-purple-400" />
          <span>Default Routing & System Fallbacks</span>
        </button>
      </div>

      {/* LOCAL MODELS SECTION */}
      {activeSubTab === 'local' && (
        <div className="space-y-6">
          
          {/* Info Banner for Local Setup */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-start space-x-3 text-xs text-slate-300">
            <HardDrive className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-200">Local Execution & Privacy Advantage</p>
              <p className="text-slate-400 mt-0.5 leading-relaxed">
                Connect your locally running LLM engines (Ollama, LM Studio, or llama.cpp) for offline processing, zero latency API costs, and strict data privacy. Make sure your local server CORS allows requests or run through local network ports.
              </p>
            </div>
          </div>

          {/* 1. OLLAMA CONFIGURATION */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <Terminal className="h-5 w-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Ollama Engine Settings</h3>
                  <p className="text-xs text-slate-400">Default port 11434 (`http://localhost:11434`)</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <label className="flex items-center space-x-2 cursor-pointer text-xs font-medium text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.local.ollama.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        local: {
                          ...formData.local,
                          ollama: { ...formData.local.ollama, enabled: e.target.checked },
                        },
                      })
                    }
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-950 h-4 w-4"
                  />
                  <span>Enable Ollama</span>
                </label>

                <button
                  id="btn-test-ollama"
                  onClick={() => handleTest('ollama', 'local')}
                  disabled={testResults['ollama']?.testing}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testResults['ollama']?.testing ? 'animate-spin text-emerald-400' : ''}`} />
                  <span>Test Connection</span>
                </button>
              </div>
            </div>

            {testResults['ollama'] && (
              <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                testResults['ollama'].success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}>
                <div className="flex items-center space-x-2">
                  {testResults['ollama'].success ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-rose-400" />}
                  <span>{testResults['ollama'].message}</span>
                </div>
                {testResults['ollama'].latencyMs && (
                  <span className="font-mono text-[11px] bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {testResults['ollama'].latencyMs} ms
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Base Endpoint URL
                </label>
                <input
                  type="text"
                  value={formData.local.ollama.baseUrl}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      local: {
                        ...formData.local,
                        ollama: { ...formData.local.ollama, baseUrl: e.target.value },
                      },
                    })
                  }
                  placeholder="http://localhost:11434"
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Default Model Name
                </label>
                {testResults['ollama']?.models && testResults['ollama'].models.length > 0 ? (
                  <select
                    value={formData.local.ollama.defaultModel}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        local: {
                          ...formData.local,
                          ollama: { ...formData.local.ollama, defaultModel: e.target.value },
                        },
                      })
                    }
                    className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono cursor-pointer appearance-none"
                  >
                    {testResults['ollama'].models.map((m: string) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                    {!testResults['ollama'].models.includes(formData.local.ollama.defaultModel) && (
                      <option value={formData.local.ollama.defaultModel}>{formData.local.ollama.defaultModel} (Current)</option>
                    )}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={formData.local.ollama.defaultModel}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        local: {
                          ...formData.local,
                          ollama: { ...formData.local.ollama, defaultModel: e.target.value },
                        },
                      })
                    }
                    placeholder="llama3.2, mistral, qwen2.5, deepseek-r1"
                    className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                  />
                )}
              </div>
            </div>

            {/* Ollama Presets & Quick Tip */}
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono text-[11px]">Popular models: `llama3.2`, `mistral`, `qwen2.5-coder`, `codellama`, `deepseek-r1`</span>
              <a 
                href="https://ollama.com/library" 
                target="_blank" 
                rel="noreferrer"
                className="flex items-center space-x-1 text-indigo-400 hover:underline text-[11px]"
              >
                <span>Browse Ollama Library</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* 2. LM STUDIO CONFIGURATION */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <Server className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">LM Studio Local Server</h3>
                  <p className="text-xs text-slate-400">OpenAI-compatible local server on default port 1234</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <label className="flex items-center space-x-2 cursor-pointer text-xs font-medium text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.local.lmstudio.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        local: {
                          ...formData.local,
                          lmstudio: { ...formData.local.lmstudio, enabled: e.target.checked },
                        },
                      })
                    }
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-950 h-4 w-4"
                  />
                  <span>Enable LM Studio</span>
                </label>

                <button
                  id="btn-test-lmstudio"
                  onClick={() => handleTest('lmstudio', 'local')}
                  disabled={testResults['lmstudio']?.testing}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testResults['lmstudio']?.testing ? 'animate-spin text-blue-400' : ''}`} />
                  <span>Test Connection</span>
                </button>
              </div>
            </div>

            {testResults['lmstudio'] && (
              <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                testResults['lmstudio'].success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}>
                <div className="flex items-center space-x-2">
                  {testResults['lmstudio'].success ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-rose-400" />}
                  <span>{testResults['lmstudio'].message}</span>
                </div>
                {testResults['lmstudio'].latencyMs && (
                  <span className="font-mono text-[11px] bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {testResults['lmstudio'].latencyMs} ms
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Base Endpoint URL
                </label>
                <input
                  type="text"
                  value={formData.local.lmstudio.baseUrl}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      local: {
                        ...formData.local,
                        lmstudio: { ...formData.local.lmstudio, baseUrl: e.target.value },
                      },
                    })
                  }
                  placeholder="http://localhost:1234/v1"
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Target Model Name
                </label>
                {testResults['lmstudio']?.models && testResults['lmstudio'].models.length > 0 ? (
                  <select
                    value={formData.local.lmstudio.defaultModel}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        local: {
                          ...formData.local,
                          lmstudio: { ...formData.local.lmstudio, defaultModel: e.target.value },
                        },
                      })
                    }
                    className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono cursor-pointer appearance-none"
                  >
                    {testResults['lmstudio'].models.map((m: string) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                    {!testResults['lmstudio'].models.includes(formData.local.lmstudio.defaultModel) && (
                      <option value={formData.local.lmstudio.defaultModel}>{formData.local.lmstudio.defaultModel} (Current)</option>
                    )}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={formData.local.lmstudio.defaultModel}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        local: {
                          ...formData.local,
                          lmstudio: { ...formData.local.lmstudio, defaultModel: e.target.value },
                        },
                      })
                    }
                    placeholder="local-model, hermes-3-llama-3.1-8b"
                    className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                  />
                )}
              </div>
            </div>
          </div>

          {/* 3. LLAMA.CPP CONFIGURATION */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <Cpu className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">llama.cpp Server (`llama-server`)</h3>
                  <p className="text-xs text-slate-400">Standalone C++ executable HTTP server on port 8080</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <label className="flex items-center space-x-2 cursor-pointer text-xs font-medium text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.local.llamacpp.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        local: {
                          ...formData.local,
                          llamacpp: { ...formData.local.llamacpp, enabled: e.target.checked },
                        },
                      })
                    }
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-950 h-4 w-4"
                  />
                  <span>Enable llama.cpp</span>
                </label>

                <button
                  id="btn-test-llamacpp"
                  onClick={() => handleTest('llamacpp', 'local')}
                  disabled={testResults['llamacpp']?.testing}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testResults['llamacpp']?.testing ? 'animate-spin text-amber-400' : ''}`} />
                  <span>Test Connection</span>
                </button>
              </div>
            </div>

            {testResults['llamacpp'] && (
              <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                testResults['llamacpp'].success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}>
                <div className="flex items-center space-x-2">
                  {testResults['llamacpp'].success ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-rose-400" />}
                  <span>{testResults['llamacpp'].message}</span>
                </div>
                {testResults['llamacpp'].latencyMs && (
                  <span className="font-mono text-[11px] bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {testResults['llamacpp'].latencyMs} ms
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Base Server URL
                </label>
                <input
                  type="text"
                  value={formData.local.llamacpp.baseUrl}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      local: {
                        ...formData.local,
                        llamacpp: { ...formData.local.llamacpp, baseUrl: e.target.value },
                      },
                    })
                  }
                  placeholder="http://localhost:8080"
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  API Endpoint Path
                </label>
                <input
                  type="text"
                  value={formData.local.llamacpp.apiPath}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      local: {
                        ...formData.local,
                        llamacpp: { ...formData.local.llamacpp, apiPath: e.target.value },
                      },
                    })
                  }
                  placeholder="/v1/chat/completions or /completion"
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Context Window Size (Tokens)
                </label>
                <input
                  type="number"
                  value={formData.local.llamacpp.contextSize || 4096}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      local: {
                        ...formData.local,
                        llamacpp: { ...formData.local.llamacpp, contextSize: parseInt(e.target.value) || 4096 },
                      },
                    })
                  }
                  placeholder="4096"
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

        </div>
      )}

      {/* CLOUD API SECTION */}
      {activeSubTab === 'cloud' && (
        <div className="space-y-6">

          {/* 1. GOOGLE GEMINI CONFIGURATION */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-gradient-to-tr from-purple-500/20 to-indigo-500/20 border border-purple-500/30">
                  <Sparkles className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Google Gemini API</h3>
                  <p className="text-xs text-slate-400">High performance multimodal intelligence (Gemini 3.6 Flash & 3.1 Pro)</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <label className="flex items-center space-x-2 cursor-pointer text-xs font-medium text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.cloud.gemini.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cloud: {
                          ...formData.cloud,
                          gemini: { ...formData.cloud.gemini, enabled: e.target.checked },
                        },
                      })
                    }
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-950 h-4 w-4"
                  />
                  <span>Enable Gemini</span>
                </label>

                <button
                  id="btn-test-gemini"
                  onClick={() => handleTest('gemini', 'cloud')}
                  disabled={testResults['gemini']?.testing}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testResults['gemini']?.testing ? 'animate-spin text-purple-400' : ''}`} />
                  <span>Verify API Key</span>
                </button>
              </div>
            </div>

            {testResults['gemini'] && (
              <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                testResults['gemini'].success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}>
                <div className="flex items-center space-x-2">
                  {testResults['gemini'].success ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-rose-400" />}
                  <span>{testResults['gemini'].message}</span>
                </div>
                {testResults['gemini'].latencyMs && (
                  <span className="font-mono text-[11px] bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {testResults['gemini'].latencyMs} ms
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Gemini API Secret Key
                </label>
                <div className="relative">
                  <input
                    type={showKeys['gemini'] ? 'text' : 'password'}
                    value={formData.cloud.gemini.apiKey}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cloud: {
                          ...formData.cloud,
                          gemini: { ...formData.cloud.gemini, apiKey: e.target.value },
                        },
                      })
                    }
                    placeholder="AIzaSy..."
                    className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 pr-10 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => toggleShowKey('gemini')}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                  >
                    {showKeys['gemini'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Default Gemini Model
                </label>
                <select
                  value={formData.cloud.gemini.defaultModel}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cloud: {
                        ...formData.cloud,
                        gemini: { ...formData.cloud.gemini, defaultModel: e.target.value },
                      },
                    })
                  }
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="gemini-3.6-flash">Gemini 3.6 Flash (Fast & Intelligence Optimized)</option>
                  <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro (Complex Reasoning)</option>
                  <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. OPENAI CONFIGURATION */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <Globe className="h-5 w-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">OpenAI API Configuration</h3>
                  <p className="text-xs text-slate-400">Official OpenAI API (GPT-4o, GPT-4o-mini, o3-mini)</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <label className="flex items-center space-x-2 cursor-pointer text-xs font-medium text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.cloud.openai.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cloud: {
                          ...formData.cloud,
                          openai: { ...formData.cloud.openai, enabled: e.target.checked },
                        },
                      })
                    }
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-950 h-4 w-4"
                  />
                  <span>Enable OpenAI</span>
                </label>

                <button
                  id="btn-test-openai"
                  onClick={() => handleTest('openai', 'cloud')}
                  disabled={testResults['openai']?.testing}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testResults['openai']?.testing ? 'animate-spin text-emerald-400' : ''}`} />
                  <span>Verify Key</span>
                </button>
              </div>
            </div>

            {testResults['openai'] && (
              <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                testResults['openai'].success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}>
                <div className="flex items-center space-x-2">
                  {testResults['openai'].success ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-rose-400" />}
                  <span>{testResults['openai'].message}</span>
                </div>
                {testResults['openai'].latencyMs && (
                  <span className="font-mono text-[11px] bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {testResults['openai'].latencyMs} ms
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  OpenAI API Key
                </label>
                <div className="relative">
                  <input
                    type={showKeys['openai'] ? 'text' : 'password'}
                    value={formData.cloud.openai.apiKey}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cloud: {
                          ...formData.cloud,
                          openai: { ...formData.cloud.openai, apiKey: e.target.value },
                        },
                      })
                    }
                    placeholder="sk-proj-..."
                    className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 pr-10 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => toggleShowKey('openai')}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                  >
                    {showKeys['openai'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Default OpenAI Model
                </label>
                <select
                  value={formData.cloud.openai.defaultModel}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cloud: {
                        ...formData.cloud,
                        openai: { ...formData.cloud.openai, defaultModel: e.target.value },
                      },
                    })
                  }
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="gpt-4o">gpt-4o (Flagship Multimodal)</option>
                  <option value="gpt-4o-mini">gpt-4o-mini (Fast & Cost Efficient)</option>
                  <option value="o3-mini">o3-mini (Reasoning Model)</option>
                  <option value="gpt-4-turbo">gpt-4-turbo</option>
                </select>
              </div>
            </div>
          </div>

          {/* 3. ANTHROPIC CONFIGURATION */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <ShieldCheck className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Anthropic Claude API</h3>
                  <p className="text-xs text-slate-400">Claude 3.5 Sonnet & Claude 3.5 Haiku</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <label className="flex items-center space-x-2 cursor-pointer text-xs font-medium text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.cloud.anthropic.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cloud: {
                          ...formData.cloud,
                          anthropic: { ...formData.cloud.anthropic, enabled: e.target.checked },
                        },
                      })
                    }
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-950 h-4 w-4"
                  />
                  <span>Enable Anthropic</span>
                </label>

                <button
                  id="btn-test-anthropic"
                  onClick={() => handleTest('anthropic', 'cloud')}
                  disabled={testResults['anthropic']?.testing}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testResults['anthropic']?.testing ? 'animate-spin text-amber-400' : ''}`} />
                  <span>Verify Key</span>
                </button>
              </div>
            </div>

            {testResults['anthropic'] && (
              <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                testResults['anthropic'].success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}>
                <div className="flex items-center space-x-2">
                  {testResults['anthropic'].success ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-rose-400" />}
                  <span>{testResults['anthropic'].message}</span>
                </div>
                {testResults['anthropic'].latencyMs && (
                  <span className="font-mono text-[11px] bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {testResults['anthropic'].latencyMs} ms
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Anthropic API Key
                </label>
                <div className="relative">
                  <input
                    type={showKeys['anthropic'] ? 'text' : 'password'}
                    value={formData.cloud.anthropic.apiKey}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cloud: {
                          ...formData.cloud,
                          anthropic: { ...formData.cloud.anthropic, apiKey: e.target.value },
                        },
                      })
                    }
                    placeholder="sk-ant-api03-..."
                    className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 pr-10 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => toggleShowKey('anthropic')}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                  >
                    {showKeys['anthropic'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Default Claude Model
                </label>
                <select
                  value={formData.cloud.anthropic.defaultModel}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cloud: {
                        ...formData.cloud,
                        anthropic: { ...formData.cloud.anthropic, defaultModel: e.target.value },
                      },
                    })
                  }
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet (Best Reasoning & Coding)</option>
                  <option value="claude-3-5-haiku-20241022">Claude 3.5 Haiku (Lightning Fast)</option>
                  <option value="claude-3-opus-20240229">Claude 3 Opus</option>
                </select>
              </div>
            </div>
          </div>

          {/* 4. CUSTOM OPENAI-COMPATIBLE ENDPOINT */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
                  <Zap className="h-5 w-5 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Custom OpenAI-Compatible API Endpoint</h3>
                  <p className="text-xs text-slate-400">vLLM, Groq, Together AI, Mistral, OpenRouter, or Private Gateway</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <label className="flex items-center space-x-2 cursor-pointer text-xs font-medium text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.cloud.custom.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        cloud: {
                          ...formData.cloud,
                          custom: { ...formData.cloud.custom, enabled: e.target.checked },
                        },
                      })
                    }
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-950 h-4 w-4"
                  />
                  <span>Enable Custom Endpoint</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Provider Name
                </label>
                <input
                  type="text"
                  value={formData.cloud.custom.name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cloud: {
                        ...formData.cloud,
                        custom: { ...formData.cloud.custom, name: e.target.value },
                      },
                    })
                  }
                  placeholder="e.g. Groq, vLLM, OpenRouter"
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Base Endpoint URL
                </label>
                <input
                  type="text"
                  value={formData.cloud.custom.baseUrl}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cloud: {
                        ...formData.cloud,
                        custom: { ...formData.cloud.custom, baseUrl: e.target.value },
                      },
                    })
                  }
                  placeholder="https://api.groq.com/openai/v1"
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  API Key (Optional)
                </label>
                <input
                  type="password"
                  value={formData.cloud.custom.apiKey || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cloud: {
                        ...formData.cloud,
                        custom: { ...formData.cloud.custom, apiKey: e.target.value },
                      },
                    })
                  }
                  placeholder="gsk_..."
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Model Identifier
                </label>
                <input
                  type="text"
                  value={formData.cloud.custom.defaultModel}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cloud: {
                        ...formData.cloud,
                        custom: { ...formData.cloud.custom, defaultModel: e.target.value },
                      },
                    })
                  }
                  placeholder="llama-3.3-70b-versatile, mixtral-8x7b-32768"
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-800 px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

        </div>
      )}

      {/* DEFAULT ROUTING & SYSTEM FALLBACKS */}
      {activeSubTab === 'defaults' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-md">
          <div>
            <h3 className="text-sm font-bold text-white">System Default Provider Routing</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Select which LLM provider agents should default to when creating new agents or executing unassigned tasks.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { id: 'gemini', label: 'Google Gemini', desc: 'Cloud • Gemini 3.6 Flash', icon: Sparkles, color: 'text-purple-400', active: formData.cloud.gemini.enabled },
              { id: 'ollama', label: 'Ollama Local', desc: 'Local • Llama 3.2 / Mistral', icon: Terminal, color: 'text-emerald-400', active: formData.local.ollama.enabled },
              { id: 'lmstudio', label: 'LM Studio', desc: 'Local • Port 1234', icon: Server, color: 'text-blue-400', active: formData.local.lmstudio.enabled },
              { id: 'llamacpp', label: 'llama.cpp', desc: 'Local • Port 8080 Server', icon: Cpu, color: 'text-amber-400', active: formData.local.llamacpp.enabled },
              { id: 'openai', label: 'OpenAI', desc: 'Cloud • GPT-4o / o3-mini', icon: Globe, color: 'text-emerald-400', active: formData.cloud.openai.enabled },
              { id: 'anthropic', label: 'Anthropic Claude', desc: 'Cloud • Claude 3.5 Sonnet', icon: ShieldCheck, color: 'text-amber-400', active: formData.cloud.anthropic.enabled },
              { id: 'custom_openai', label: 'Custom Endpoint', desc: 'Groq, vLLM, OpenRouter', icon: Zap, color: 'text-indigo-400', active: formData.cloud.custom.enabled },
            ].map((p) => {
              const Icon = p.icon;
              const isSelected = formData.defaultProvider === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setFormData({ ...formData, defaultProvider: p.id as LLMProvider })}
                  className={`p-4 rounded-xl border text-left transition-all relative ${
                    isSelected
                      ? 'bg-indigo-600/20 border-indigo-500 shadow-md shadow-indigo-600/20'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <Icon className={`h-4 w-4 ${p.color}`} />
                      <span className="text-xs font-bold text-white">{p.label}</span>
                    </div>
                    {isSelected && (
                      <span className="h-2 w-2 rounded-full bg-indigo-400 animate-ping" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">{p.desc}</p>
                  <div className="mt-3 flex items-center justify-between text-[10px]">
                    <span className={`px-2 py-0.5 rounded-full font-medium ${
                      p.active ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-500'
                    }`}>
                      {p.active ? 'Active & Configured' : 'Disabled'}
                    </span>
                    {isSelected && <span className="font-semibold text-indigo-400">Selected Default</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
};
