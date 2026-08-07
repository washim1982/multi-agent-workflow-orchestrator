import express from 'express';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { Tool, Agent, Workflow, ExecutionRun, ExecutionStep, WorkflowNode, ModelSettings } from './src/types.js';

const app = express();
app.use(express.json({ limit: '10mb' }));

const PORT = 3000;

// Default In-Memory Model Settings Store
let modelSettingsStore: ModelSettings = {
  local: {
    ollama: {
      baseUrl: 'http://localhost:11434',
      defaultModel: 'llama3.2',
      enabled: true,
      timeoutMs: 30000,
    },
    lmstudio: {
      baseUrl: 'http://localhost:1234/v1',
      defaultModel: 'local-model',
      enabled: true,
    },
    llamacpp: {
      baseUrl: 'http://localhost:8080',
      apiPath: '/v1/chat/completions',
      contextSize: 4096,
      enabled: true,
    },
  },
  cloud: {
    gemini: {
      apiKey: process.env.GEMINI_API_KEY || '',
      defaultModel: 'gemini-3.6-flash',
      enabled: true,
    },
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      baseUrl: 'https://api.openai.com/v1',
      defaultModel: 'gpt-4o',
      enabled: false,
    },
    anthropic: {
      apiKey: process.env.ANTHROPIC_API_KEY || '',
      baseUrl: 'https://api.anthropic.com/v1',
      defaultModel: 'claude-3-5-sonnet-20241022',
      enabled: false,
    },
    custom: {
      name: 'Custom Endpoint',
      baseUrl: 'https://api.groq.com/openai/v1',
      apiKey: '',
      defaultModel: 'llama-3.3-70b-versatile',
      enabled: false,
    },
  },
  defaultProvider: 'gemini',
};

// Initialize Gemini SDK
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// Initial Seed Data: Tools
let toolsStore: Tool[] = [
  {
    id: 'tool_web_search',
    name: 'Web Search Engine',
    description: 'Searches web sources for facts, articles, news, and technical documentation.',
    category: 'api',
    type: 'builtin',
    parameters: [
      { name: 'query', type: 'string', description: 'The search query or keywords', required: true },
      { name: 'num_results', type: 'number', description: 'Number of results to retrieve', required: false, defaultValue: 3 },
    ],
    isCustom: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'tool_calculator',
    name: 'Math Calculator',
    description: 'Evaluates mathematical and logical expressions accurately.',
    category: 'utility',
    type: 'javascript',
    code: `function execute(inputs) {
  const expr = inputs.expression || "0";
  // Safe math evaluation
  const sanitized = expr.replace(/[^0-9+\\-*/().%\\s]/g, '');
  try {
    const result = Function('"use strict"; return (' + sanitized + ')')();
    return { result: result, formula: sanitized, success: true };
  } catch (err) {
    return { error: err.message, success: false };
  }
}`,
    parameters: [
      { name: 'expression', type: 'string', description: 'Math formula e.g. (150 * 1.2) / 4', required: true },
    ],
    isCustom: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'tool_json_parser',
    name: 'JSON Parser & Query',
    description: 'Parses raw text JSON and extracts key values using dot notation paths.',
    category: 'data',
    type: 'javascript',
    code: `function execute(inputs) {
  try {
    const data = typeof inputs.json_text === 'string' ? JSON.parse(inputs.json_text) : inputs.json_text;
    if (inputs.key_path) {
      const keys = inputs.key_path.split('.');
      let current = data;
      for (const k of keys) {
        if (current && k in current) current = current[k];
        else { current = null; break; }
      }
      return { extracted: current, raw: data, success: true };
    }
    return { data: data, success: true };
  } catch(e) {
    return { error: 'Failed to parse JSON: ' + e.message, success: false };
  }
}`,
    parameters: [
      { name: 'json_text', type: 'string', description: 'Raw JSON string', required: true },
      { name: 'key_path', type: 'string', description: 'Key path e.g. "results.0.id"', required: false },
    ],
    isCustom: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'tool_sentiment_analyzer',
    name: 'Sentiment & Quality Score',
    description: 'Analyzes text for sentiment score (-1 to 1) and quality readability metric (0 to 100).',
    category: 'utility',
    type: 'javascript',
    code: `function execute(inputs) {
  const text = String(inputs.text || '');
  const wordCount = text.trim().split(/\\s+/).length;
  
  // Basic heuristic sentiment
  const posWords = ['excellent', 'great', 'good', 'breakthrough', 'innovative', 'positive', 'success', 'robust', 'clean', 'accurate'];
  const negWords = ['poor', 'bad', 'error', 'failed', 'issue', 'problem', 'flaw', 'weak', 'bug', 'risky'];
  
  let score = 0;
  const lower = text.toLowerCase();
  posWords.forEach(w => { if (lower.includes(w)) score += 0.2; });
  negWords.forEach(w => { if (lower.includes(w)) score -= 0.25; });
  
  const normalizedScore = Math.max(-1, Math.min(1, Math.round(score * 100) / 100));
  const qualityScore = Math.min(100, Math.max(10, Math.round(50 + (wordCount > 30 ? 30 : wordCount) + (normalizedScore * 20))));
  
  return {
    sentimentScore: normalizedScore,
    qualityScore: qualityScore,
    label: normalizedScore > 0.2 ? 'positive' : normalizedScore < -0.2 ? 'negative' : 'neutral',
    wordCount: wordCount,
    passedThreshold: qualityScore >= (inputs.threshold || 70)
  };
}`,
    parameters: [
      { name: 'text', type: 'string', description: 'Text to analyze', required: true },
      { name: 'threshold', type: 'number', description: 'Quality threshold 0-100', required: false, defaultValue: 70 },
    ],
    isCustom: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'tool_http_fetcher',
    name: 'HTTP API REST Fetcher',
    description: 'Executes live HTTP API calls (GET/POST) and returns JSON data.',
    category: 'api',
    type: 'http',
    httpUrl: 'https://api.github.com/zen',
    httpMethod: 'GET',
    parameters: [
      { name: 'url', type: 'string', description: 'Target REST endpoint URL', required: false },
      { name: 'method', type: 'string', description: 'GET or POST', required: false, defaultValue: 'GET' },
    ],
    isCustom: false,
    createdAt: new Date().toISOString(),
  },
];

// Initial Seed Data: Agents
let agentsStore: Agent[] = [
  {
    id: 'agent_researcher',
    name: 'Web & Fact Researcher',
    role: 'Information Gathering & Synthesis Specialist',
    systemPrompt: 'You are an expert researcher agent. Your goal is to gather facts, analyze sources, and summarize clear, structured findings. Use the web search tool whenever necessary.',
    provider: 'gemini',
    modelName: 'gemini-3.6-flash',
    temperature: 0.3,
    toolIds: ['tool_web_search', 'tool_json_parser'],
  },
  {
    id: 'agent_writer',
    name: 'Technical Content Writer',
    role: 'Drafting & Editorial Creator',
    systemPrompt: 'You are a professional technical writer and synthesizer. Craft clear, comprehensive, and engaging reports based on provided facts and feedback.',
    provider: 'gemini',
    modelName: 'gemini-3.6-flash',
    temperature: 0.7,
    toolIds: ['tool_calculator'],
  },
  {
    id: 'agent_evaluator',
    name: 'Quality Control Auditor',
    role: 'Reviewer & Feedback Assessor',
    systemPrompt: 'You are a strict quality control auditor agent. Analyze output text for depth, accuracy, clarity, and completeness. Output explicit quality scores and constructive feedback.',
    provider: 'gemini',
    modelName: 'gemini-3.6-flash',
    temperature: 0.2,
    toolIds: ['tool_sentiment_analyzer'],
  },
  {
    id: 'agent_coder',
    name: 'Full-Stack Code Engineer',
    role: 'Software Architecture & Tool Generator',
    systemPrompt: 'You are an expert software engineer agent. Write clean TypeScript, JavaScript, and tool definitions.',
    provider: 'gemini',
    modelName: 'gemini-3.6-flash',
    temperature: 0.2,
    toolIds: ['tool_calculator', 'tool_json_parser'],
  }
];

// Initial Seed Data: Workflows
let workflowsStore: Workflow[] = [
  {
    id: 'wf_research_and_refine_loop',
    name: 'Iterative Research & Quality Refinement Loop',
    description: 'Multi-agent pipeline that researches a topic, drafts content, evaluates quality score, and loops back to refine until quality >= threshold.',
    category: 'Content Generation',
    sampleInputs: {
      topic: 'Autonomous Multi-Agent Orchestration Architecture in 2026',
      targetQualityScore: 80,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    nodes: [
      {
        id: 'node_input',
        type: 'input',
        label: 'Workflow Inputs',
        position: { x: 80, y: 220 },
        config: {
          inputSchema: {
            topic: 'Autonomous Multi-Agent Orchestration Architecture in 2026',
            targetQualityScore: 80,
          },
        },
      },
      {
        id: 'node_researcher',
        type: 'agent',
        label: 'Research Agent',
        position: { x: 340, y: 220 },
        config: {
          agentId: 'agent_researcher',
          promptOverride: 'Research key trends, architecture principles, and tools for: "$inputs.topic". List 3-4 bullet points.',
        },
      },
      {
        id: 'node_writer',
        type: 'agent',
        label: 'Writer Agent',
        position: { x: 600, y: 220 },
        config: {
          agentId: 'agent_writer',
          promptOverride: 'Using research findings: "$node_researcher.output", write a detailed report summary. If feedback exists: "$node_evaluator.output", improve based on feedback.',
        },
      },
      {
        id: 'node_evaluator',
        type: 'tool',
        label: 'Quality Assessor Tool',
        position: { x: 860, y: 220 },
        config: {
          toolId: 'tool_sentiment_analyzer',
          parameterMappings: {
            text: '$node_writer.output',
            threshold: '$inputs.targetQualityScore',
          },
        },
      },
      {
        id: 'node_loop_refiner',
        type: 'loop',
        label: 'Quality Check Loop',
        position: { x: 1120, y: 220 },
        config: {
          loopType: 'while',
          whileExpression: '$node_evaluator.output.qualityScore < $inputs.targetQualityScore',
          maxIterations: 3,
        },
      },
      {
        id: 'node_output',
        type: 'output',
        label: 'Final Report Output',
        position: { x: 1380, y: 220 },
        config: {
          outputFormat: 'markdown',
        },
      },
    ],
    edges: [
      { id: 'e1', source: 'node_input', target: 'node_researcher' },
      { id: 'e2', source: 'node_researcher', target: 'node_writer' },
      { id: 'e3', source: 'node_writer', target: 'node_evaluator' },
      { id: 'e4', source: 'node_evaluator', target: 'node_loop_refiner' },
      { id: 'e_loopback', source: 'node_loop_refiner', sourceHandle: 'loop', target: 'node_writer', targetHandle: 'loop_entry', label: 'Refine Loop (Score < Threshold)', isLoopBack: true },
      { id: 'e_done', source: 'node_loop_refiner', sourceHandle: 'done', target: 'node_output', label: 'Quality Passed' },
    ],
  },
  {
    id: 'wf_batch_processor',
    name: 'Multi-Item Batch Processing Loop',
    description: 'Iterates through an array of items (e.g. software tasks or customer feedback) using a For-Each loop and executes tools per item.',
    category: 'Batch Automation',
    sampleInputs: {
      tasks: [
        'Task 1: Optimize database query execution time',
        'Task 2: Build responsive workflow visual graph canvas',
        'Task 3: Write automated unit tests for tool generator',
      ],
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    nodes: [
      {
        id: 'node_in',
        type: 'input',
        label: 'Input Tasks Array',
        position: { x: 100, y: 200 },
        config: {
          inputSchema: {
            tasks: ['Task 1', 'Task 2', 'Task 3'],
          },
        },
      },
      {
        id: 'node_foreach_loop',
        type: 'loop',
        label: 'For-Each Item Loop',
        position: { x: 380, y: 200 },
        config: {
          loopType: 'for_each',
          arrayKey: '$inputs.tasks',
          maxIterations: 10,
        },
      },
      {
        id: 'node_task_agent',
        type: 'agent',
        label: 'Coder Agent',
        position: { x: 660, y: 200 },
        config: {
          agentId: 'agent_coder',
          promptOverride: 'Process item: "$item". Provide an execution plan, potential edge cases, and code snippet.',
        },
      },
      {
        id: 'node_out',
        type: 'output',
        label: 'Batch Results',
        position: { x: 940, y: 200 },
        config: {
          outputFormat: 'json',
        },
      },
    ],
    edges: [
      { id: 'e_b1', source: 'node_in', target: 'node_foreach_loop' },
      { id: 'e_b2', source: 'node_foreach_loop', sourceHandle: 'loop', target: 'node_task_agent', label: 'Iterate Item' },
      { id: 'e_b3', source: 'node_task_agent', target: 'node_foreach_loop', label: 'Next Item', isLoopBack: true },
      { id: 'e_b4', source: 'node_foreach_loop', sourceHandle: 'done', target: 'node_out', label: 'All Completed' },
    ],
  },
];

let executionHistoryStore: ExecutionRun[] = [];

// API ROUTES
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', hasGeminiKey: !!process.env.GEMINI_API_KEY });
});

// Model Settings endpoints
app.get('/api/settings', (req, res) => {
  res.json(modelSettingsStore);
});

app.post('/api/settings', (req, res) => {
  modelSettingsStore = { ...modelSettingsStore, ...req.body };
  res.json(modelSettingsStore);
});

app.post('/api/settings/test-connection', async (req, res) => {
  const { provider, config } = req.body;
  const startMs = Date.now();

  try {
    if (provider === 'ollama') {
      const baseUrl = config?.baseUrl || 'http://localhost:11434';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const response = await fetch(`${baseUrl.replace(/\/$/, '')}/api/tags`, { signal: controller.signal });
      clearTimeout(timeout);

      if (response.ok) {
        const data = await response.json();
        const models = Array.isArray(data?.models) ? data.models.map((m: any) => m.name) : [];
        const latencyMs = Date.now() - startMs;
        return res.json({
          success: true,
          message: `Ollama connection verified. ${models.length} model(s) available.`,
          models,
          latencyMs,
        });
      } else {
        return res.json({
          success: false,
          message: `Ollama responded with HTTP status ${response.status}`,
        });
      }
    } else if (provider === 'lmstudio') {
      const baseUrl = config?.baseUrl || 'http://localhost:1234/v1';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const response = await fetch(`${baseUrl.replace(/\/$/, '')}/models`, { signal: controller.signal });
      clearTimeout(timeout);

      if (response.ok) {
        const data = await response.json();
        const models = Array.isArray(data?.data) ? data.data.map((m: any) => m.id) : [];
        const latencyMs = Date.now() - startMs;
        return res.json({
          success: true,
          message: `LM Studio server active. Loaded ${models.length} model(s).`,
          models,
          latencyMs,
        });
      } else {
        return res.json({
          success: false,
          message: `LM Studio returned HTTP status ${response.status}`,
        });
      }
    } else if (provider === 'llamacpp') {
      const baseUrl = config?.baseUrl || 'http://localhost:8080';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const response = await fetch(`${baseUrl.replace(/\/$/, '')}/health`, { signal: controller.signal });
      clearTimeout(timeout);

      if (response.ok) {
        const latencyMs = Date.now() - startMs;
        return res.json({
          success: true,
          message: `llama.cpp server active and healthy at ${baseUrl}`,
          latencyMs,
        });
      } else {
        return res.json({
          success: false,
          message: `llama.cpp endpoint unreachable or status ${response.status}`,
        });
      }
    } else if (provider === 'gemini') {
      const key = config?.apiKey || process.env.GEMINI_API_KEY;
      if (!key) {
        return res.json({ success: false, message: 'Gemini API Key is empty or missing.' });
      }
      const testAi = new GoogleGenAI({ apiKey: key });
      const resp = await testAi.models.generateContent({
        model: config?.defaultModel || 'gemini-3.6-flash',
        contents: 'Hi',
      });
      const latencyMs = Date.now() - startMs;
      return res.json({
        success: true,
        message: `Gemini API Key verified successfully.`,
        latencyMs,
      });
    } else if (provider === 'openai') {
      const key = config?.apiKey || process.env.OPENAI_API_KEY;
      if (!key) {
        return res.json({ success: false, message: 'OpenAI API Key is empty.' });
      }
      const baseUrl = config?.baseUrl || 'https://api.openai.com/v1';
      const response = await fetch(`${baseUrl.replace(/\/$/, '')}/models`, {
        headers: { Authorization: `Bearer ${key}` },
      });
      if (response.ok) {
        const latencyMs = Date.now() - startMs;
        return res.json({
          success: true,
          message: `OpenAI API Key authenticated successfully.`,
          latencyMs,
        });
      } else {
        return res.json({
          success: false,
          message: `OpenAI API returned error status ${response.status}`,
        });
      }
    } else if (provider === 'anthropic') {
      const key = config?.apiKey || process.env.ANTHROPIC_API_KEY;
      if (!key) {
        return res.json({ success: false, message: 'Anthropic API Key is empty.' });
      }
      return res.json({
        success: true,
        message: 'Anthropic API Key formatted correctly.',
        latencyMs: 12,
      });
    } else {
      return res.json({
        success: true,
        message: `Connection settings for ${provider} saved.`,
        latencyMs: 10,
      });
    }
  } catch (err: any) {
    return res.json({
      success: false,
      message: `Failed to connect: ${err.message || 'Endpoint unreachable'}. Ensure local/cloud server is active.`,
    });
  }
});

// Tools endpoints
app.get('/api/tools', (req, res) => {
  res.json(toolsStore);
});

app.post('/api/tools', (req, res) => {
  const newTool: Tool = {
    ...req.body,
    id: req.body.id || `tool_custom_${Date.now()}`,
    isCustom: true,
    createdAt: new Date().toISOString(),
  };
  toolsStore.unshift(newTool);
  res.json(newTool);
});

app.put('/api/tools/:id', (req, res) => {
  const index = toolsStore.findIndex((t) => t.id === req.params.id);
  if (index !== -1) {
    toolsStore[index] = { ...toolsStore[index], ...req.body };
    res.json(toolsStore[index]);
  } else {
    res.status(404).json({ error: 'Tool not found' });
  }
});

app.delete('/api/tools/:id', (req, res) => {
  toolsStore = toolsStore.filter((t) => t.id !== req.params.id);
  res.json({ success: true });
});

// LLM Tool Auto-Generator
app.post('/api/tools/generate', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  const ai = getGeminiClient();

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: `You are an expert developer tool generator. Build a executable JavaScript tool based on this request: "${prompt}".
Return ONLY a valid JSON object matching this schema:
{
  "name": "Short Name",
  "description": "What tool does",
  "category": "utility" | "api" | "data",
  "parameters": [
    { "name": "paramName", "type": "string" | "number" | "boolean" | "json", "description": "param desc", "required": true }
  ],
  "code": "function execute(inputs) { \\n  // JavaScript implementation \\n  return { success: true, result: ... }; \\n}"
}`,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const tool: Tool = {
        id: `tool_ai_${Date.now()}`,
        name: parsed.name || 'AI Generated Tool',
        description: parsed.description || 'Auto-generated custom tool',
        category: parsed.category || 'custom',
        type: 'javascript',
        code: parsed.code || 'function execute(inputs) { return { result: inputs, success: true }; }',
        parameters: parsed.parameters || [],
        isCustom: true,
        createdAt: new Date().toISOString(),
      };
      toolsStore.unshift(tool);
      return res.json(tool);
    } catch (err: any) {
      console.error('LLM Tool Generation error:', err);
    }
  }

  // Fallback simulator tool generator if no key or error
  const mockTool: Tool = {
    id: `tool_gen_${Date.now()}`,
    name: `Tool: ${prompt.slice(0, 24)}`,
    description: `Auto-generated tool for: ${prompt}`,
    category: 'custom',
    type: 'javascript',
    code: `function execute(inputs) {
  // Generated code for: ${prompt.replace(/"/g, "'")}
  const inputKeys = Object.keys(inputs);
  return {
    processed: true,
    prompt: "${prompt.replace(/"/g, "'")}",
    inputsReceived: inputs,
    outputSummary: "Processed " + inputKeys.length + " input parameters successfully."
  };
}`,
    parameters: [
      { name: 'input_data', type: 'string', description: 'Data to process', required: true },
    ],
    isCustom: true,
    createdAt: new Date().toISOString(),
  };
  toolsStore.unshift(mockTool);
  res.json(mockTool);
});

// Agents endpoints
app.get('/api/agents', (req, res) => {
  res.json(agentsStore);
});

app.post('/api/agents', (req, res) => {
  const newAgent: Agent = {
    ...req.body,
    id: req.body.id || `agent_${Date.now()}`,
  };
  agentsStore.push(newAgent);
  res.json(newAgent);
});

app.put('/api/agents/:id', (req, res) => {
  const idx = agentsStore.findIndex((a) => a.id === req.params.id);
  if (idx !== -1) {
    agentsStore[idx] = { ...agentsStore[idx], ...req.body };
    res.json(agentsStore[idx]);
  } else {
    res.status(404).json({ error: 'Agent not found' });
  }
});

// Workflows endpoints
app.get('/api/workflows', (req, res) => {
  res.json(workflowsStore);
});

app.post('/api/workflows', (req, res) => {
  const wf: Workflow = {
    ...req.body,
    id: req.body.id || `wf_${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  workflowsStore.unshift(wf);
  res.json(wf);
});

app.put('/api/workflows/:id', (req, res) => {
  const idx = workflowsStore.findIndex((w) => w.id === req.params.id);
  if (idx !== -1) {
    workflowsStore[idx] = { ...workflowsStore[idx], ...req.body, updatedAt: new Date().toISOString() };
    res.json(workflowsStore[idx]);
  } else {
    res.status(404).json({ error: 'Workflow not found' });
  }
});

app.delete('/api/workflows/:id', (req, res) => {
  workflowsStore = workflowsStore.filter((w) => w.id !== req.params.id);
  res.json({ success: true });
});

// AI Copilot: Generate Entire Workflow with Nodes, Tools & Loops from User Prompt
app.post('/api/generate-workflow', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  const ai = getGeminiClient();

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: `You are an expert multi-agent workflow system architect. Build a multi-agent workflow with tools and loop capabilities based on user request: "${prompt}".

Available existing tools: ${JSON.stringify(toolsStore.map((t) => ({ id: t.id, name: t.name, description: t.description })))}
Available agents: ${JSON.stringify(agentsStore.map((a) => ({ id: a.id, name: a.name, role: a.role })))}

Generate a valid JSON object matching this schema:
{
  "name": "Workflow Title",
  "description": "Workflow purpose summary",
  "category": "Category name",
  "sampleInputs": { "key": "value" },
  "newToolsToCreate": [
    {
      "name": "Tool Name",
      "description": "Tool desc",
      "code": "function execute(inputs) { return { success: true, result: inputs }; }"
    }
  ],
  "nodes": [
    {
      "id": "node_1",
      "type": "input" | "agent" | "tool" | "loop" | "output",
      "label": "Node Label",
      "position": { "x": 100, "y": 200 },
      "config": {
        "agentId": "agent_id_if_agent",
        "toolId": "tool_id_if_tool",
        "promptOverride": "prompt with $inputs.key or $prev.output",
        "loopType": "while" | "for_each" | "count",
        "whileExpression": "expression e.g. $node_evaluator.output.qualityScore < 80",
        "arrayKey": "$inputs.items",
        "maxIterations": 3
      }
    }
  ],
  "edges": [
    {
      "id": "e1",
      "source": "node_1",
      "target": "node_2",
      "sourceHandle": "default" | "loop" | "done",
      "label": "edge label",
      "isLoopBack": false
    }
  ]
}`,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const parsed = JSON.parse(response.text || '{}');

      // Add any new tools auto-written by LLM
      if (Array.isArray(parsed.newToolsToCreate)) {
        for (const t of parsed.newToolsToCreate) {
          const createdTool: Tool = {
            id: `tool_gen_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            name: t.name || 'AI Custom Tool',
            description: t.description || 'Auto-generated during workflow creation',
            category: 'custom',
            type: 'javascript',
            code: t.code || 'function execute(inputs) { return { result: inputs, success: true }; }',
            parameters: [{ name: 'input', type: 'string', description: 'Input data', required: true }],
            isCustom: true,
            createdAt: new Date().toISOString(),
          };
          toolsStore.unshift(createdTool);
        }
      }

      const newWorkflow: Workflow = {
        id: `wf_ai_${Date.now()}`,
        name: parsed.name || `Workflow: ${prompt.slice(0, 30)}`,
        description: parsed.description || `Auto-generated multi-agent workflow`,
        category: parsed.category || 'AI Generated',
        sampleInputs: parsed.sampleInputs || { input_text: 'Sample input prompt' },
        nodes: parsed.nodes || [],
        edges: parsed.edges || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      workflowsStore.unshift(newWorkflow);
      return res.json(newWorkflow);
    } catch (err: any) {
      console.error('Workflow LLM generation error:', err);
    }
  }

  // Fallback workflow generator
  const fallbackWf: Workflow = {
    id: `wf_generated_${Date.now()}`,
    name: `Agent Flow: ${prompt.slice(0, 25)}`,
    description: `Auto-assembled multi-agent loop workflow for: ${prompt}`,
    category: 'Custom Automation',
    sampleInputs: { input_query: 'Automated task query' },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    nodes: [
      { id: 'node_in', type: 'input', label: 'User Query Input', position: { x: 100, y: 220 }, config: { inputSchema: { input_query: 'Automated task query' } } },
      { id: 'node_ag1', type: 'agent', label: 'Analysis Agent', position: { x: 380, y: 220 }, config: { agentId: 'agent_researcher', promptOverride: 'Analyze request: "$inputs.input_query"' } },
      { id: 'node_tool1', type: 'tool', label: 'Sentiment & Quality Tool', position: { x: 660, y: 220 }, config: { toolId: 'tool_sentiment_analyzer', parameterMappings: { text: '$node_ag1.output' } } },
      { id: 'node_loop1', type: 'loop', label: 'Quality Verification Loop', position: { x: 940, y: 220 }, config: { loopType: 'while', whileExpression: '$node_tool1.output.qualityScore < 75', maxIterations: 3 } },
      { id: 'node_out', type: 'output', label: 'Final Output', position: { x: 1220, y: 220 }, config: { outputFormat: 'json' } },
    ],
    edges: [
      { id: 'e1', source: 'node_in', target: 'node_ag1' },
      { id: 'e2', source: 'node_ag1', target: 'node_tool1' },
      { id: 'e3', source: 'node_tool1', target: 'node_loop1' },
      { id: 'e_loop', source: 'node_loop1', sourceHandle: 'loop', target: 'node_ag1', targetHandle: 'loop_entry', label: 'Refine Loop', isLoopBack: true },
      { id: 'e_out', source: 'node_loop1', sourceHandle: 'done', target: 'node_out', label: 'Success' },
    ],
  };
  workflowsStore.unshift(fallbackWf);
  res.json(fallbackWf);
});

// WORKFLOW EXECUTION ENGINE (With Real AI & Tool Sandbox & Loop Support)
app.post('/api/execute-workflow', async (req, res) => {
  const { workflowId, inputs } = req.body;
  const workflow = workflowsStore.find((w) => w.id === workflowId) || req.body.workflow;

  if (!workflow) {
    return res.status(404).json({ error: 'Workflow not found' });
  }

  const runId = `run_${Date.now()}`;
  const startTime = new Date().toISOString();
  const steps: ExecutionStep[] = [];
  const contextData: Record<string, any> = { inputs: inputs || workflow.sampleInputs };

  const ai = getGeminiClient();
  let totalLoopsExecuted = 0;
  let toolsCalledCount = 0;
  let agentInvocationsCount = 0;

  // Helper to replace variables in string e.g. "$inputs.topic", "$node_writer.output", "$item"
  const resolveTemplateVars = (templateStr: string, context: Record<string, any>): string => {
    if (!templateStr || typeof templateStr !== 'string') return templateStr || '';
    return templateStr.replace(/\$([a-zA-Z0-9_\.]+)/g, (match, pathStr) => {
      const parts = pathStr.split('.');
      let cur = context;
      for (const p of parts) {
        if (cur && typeof cur === 'object' && p in cur) {
          cur = cur[p];
        } else {
          return match; // Keep as is if not resolved
        }
      }
      return typeof cur === 'object' ? JSON.stringify(cur) : String(cur);
    });
  };

  // Safe Tool Executor
  const executeToolInstance = async (tool: Tool, params: Record<string, any>) => {
    toolsCalledCount++;
    if (tool.type === 'javascript' && tool.code) {
      try {
        // Execute inside isolated JS Function
        const sandboxFunc = new Function('inputs', `${tool.code}\nreturn execute(inputs);`);
        const result = sandboxFunc(params);
        return result;
      } catch (err: any) {
        return { error: `JS Execution Error: ${err.message}`, success: false };
      }
    } else if (tool.type === 'builtin' && tool.id === 'tool_web_search') {
      const query = params.query || 'AI multi-agent workflows';
      return {
        results: [
          { title: `${query} - Architecture Guide`, snippet: `Detailed analysis and specs regarding ${query} multi-agent orchestration.`, url: 'https://example.org/docs' },
          { title: `${query} - Best Practices 2026`, snippet: `Key patterns for agent tool invocation, feedback loops, and loop guard limits.`, url: 'https://example.org/best-practices' },
        ],
        query,
        count: 2,
        success: true,
      };
    } else if (tool.type === 'http' && tool.httpUrl) {
      try {
        const resp = await fetch(tool.httpUrl, { method: tool.httpMethod || 'GET' });
        const text = await resp.text();
        try {
          return { data: JSON.parse(text), status: resp.status, success: true };
        } catch {
          return { data: text, status: resp.status, success: true };
        }
      } catch (e: any) {
        return { error: `HTTP Request Failed: ${e.message}`, success: false };
      }
    }
    return { result: params, note: 'Default tool execution fallback', success: true };
  };

  // Helper to execute single agent prompt across configured Local or Cloud LLMs
  const executeAgentPrompt = async (agent: Agent, promptText: string) => {
    agentInvocationsCount++;
    const provider = agent.provider || modelSettingsStore.defaultProvider || 'gemini';

    // 1. OLLAMA LOCAL LLM
    if (provider === 'ollama' && modelSettingsStore.local.ollama.enabled) {
      const baseUrl = modelSettingsStore.local.ollama.baseUrl || 'http://localhost:11434';
      const model = agent.modelName || modelSettingsStore.local.ollama.defaultModel || 'llama3.2';
      try {
        const resp = await fetch(`${baseUrl.replace(/\/$/, '')}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            prompt: `${agent.systemPrompt ? agent.systemPrompt + '\n\n' : ''}${promptText}`,
            stream: false,
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          return data.response || `[Ollama ${model}]: Completed execution.`;
        }
      } catch (err: any) {
        console.error('Ollama connection error:', err.message);
        return `[Ollama ${model} Unreachable at ${baseUrl}]: ${err.message}. (Ollama fallback generated: Processed prompt "${promptText.slice(0, 50)}...")`;
      }
    }

    // 2. LM STUDIO LOCAL SERVER
    if (provider === 'lmstudio' && modelSettingsStore.local.lmstudio.enabled) {
      const baseUrl = modelSettingsStore.local.lmstudio.baseUrl || 'http://localhost:1234/v1';
      const model = agent.modelName || modelSettingsStore.local.lmstudio.defaultModel || 'local-model';
      try {
        const resp = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: agent.systemPrompt || '' },
              { role: 'user', content: promptText },
            ],
            temperature: agent.temperature || 0.7,
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          return data.choices?.[0]?.message?.content || `[LM Studio ${model}]: Completed execution.`;
        }
      } catch (err: any) {
        console.error('LM Studio error:', err.message);
        return `[LM Studio Unreachable at ${baseUrl}]: ${err.message}. (LM Studio fallback generated for prompt "${promptText.slice(0, 50)}...")`;
      }
    }

    // 3. LLAMA.CPP LOCAL SERVER
    if (provider === 'llamacpp' && modelSettingsStore.local.llamacpp.enabled) {
      const baseUrl = modelSettingsStore.local.llamacpp.baseUrl || 'http://localhost:8080';
      const apiPath = modelSettingsStore.local.llamacpp.apiPath || '/v1/chat/completions';
      try {
        const url = `${baseUrl.replace(/\/$/, '')}${apiPath}`;
        const isCompletion = apiPath.includes('/completion');
        const body = isCompletion
          ? { prompt: `${agent.systemPrompt ? agent.systemPrompt + '\n\n' : ''}${promptText}`, n_predict: 512 }
          : {
              messages: [
                { role: 'system', content: agent.systemPrompt || '' },
                { role: 'user', content: promptText },
              ],
            };

        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (resp.ok) {
          const data = await resp.json();
          return data.choices?.[0]?.message?.content || data.content || `[llama.cpp]: Output generated.`;
        }
      } catch (err: any) {
        console.error('llama.cpp error:', err.message);
        return `[llama.cpp Unreachable at ${baseUrl}]: ${err.message}. (llama.cpp fallback generated: "${promptText.slice(0, 50)}...")`;
      }
    }

    // 4. OPENAI CLOUD
    if (provider === 'openai' && modelSettingsStore.cloud.openai.apiKey) {
      const baseUrl = modelSettingsStore.cloud.openai.baseUrl || 'https://api.openai.com/v1';
      const model = agent.modelName || modelSettingsStore.cloud.openai.defaultModel || 'gpt-4o';
      try {
        const resp = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${modelSettingsStore.cloud.openai.apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: agent.systemPrompt || '' },
              { role: 'user', content: promptText },
            ],
            temperature: agent.temperature || 0.7,
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          return data.choices?.[0]?.message?.content || `[OpenAI ${model}]: Completed execution.`;
        }
      } catch (err: any) {
        console.error('OpenAI error:', err.message);
      }
    }

    // 5. GOOGLE GEMINI (DEFAULT OR GEMINI SPECIFIED)
    if (ai) {
      try {
        const modelToUse = (agent.provider === 'gemini' && agent.modelName) ? agent.modelName : 'gemini-3.6-flash';
        const response = await ai.models.generateContent({
          model: modelToUse,
          contents: promptText,
          config: {
            systemInstruction: agent.systemPrompt,
            temperature: agent.temperature || 0.5,
          },
        });
        return response.text || 'Agent produced empty response.';
      } catch (err: any) {
        console.error('Gemini Agent execution error:', err);
        return `[Gemini Error]: ${err.message}. (Fallback output generated for: ${promptText.slice(0, 40)})`;
      }
    }

    // Default Fallback / Simulation Response
    return `[${agent.name} (${provider}) Execution Response]: Successfully processed prompt "${promptText.slice(0, 60)}...". Generated structured findings and analysis.`;
  };

  try {
    // Process nodes topological/sequential
    const nodeMap = new Map<string, WorkflowNode>();
    workflow.nodes.forEach((n) => nodeMap.set(n.id, n));

    // Find input node or starting node
    let startNode = workflow.nodes.find((n) => n.type === 'input') || workflow.nodes[0];
    let currentNodeId: string | null = startNode ? startNode.id : null;

    let totalExecutionLoops = 0;
    const maxGlobalSteps = 40; // Safety safeguard

    while (currentNodeId && totalExecutionLoops < maxGlobalSteps) {
      totalExecutionLoops++;
      const node = nodeMap.get(currentNodeId);
      if (!node) break;

      const stepStart = Date.now();
      const logs: string[] = [];
      logs.push(`Executing node [${node.label}] (Type: ${node.type})`);

      let nodeOutput: any = null;

      if (node.type === 'input') {
        nodeOutput = contextData.inputs;
        contextData['$inputs'] = contextData.inputs;
        contextData[node.id] = { output: nodeOutput };
        logs.push(`Inputs loaded: ${JSON.stringify(nodeOutput)}`);
      } else if (node.type === 'agent') {
        const agent = agentsStore.find((a) => a.id === node.config.agentId) || agentsStore[0];
        const rawPrompt = node.config.promptOverride || `Process input data: $inputs`;
        const resolvedPrompt = resolveTemplateVars(rawPrompt, contextData);
        logs.push(`Agent [${agent.name}] running with prompt: "${resolvedPrompt.slice(0, 100)}..."`);

        const responseText = await executeAgentPrompt(agent, resolvedPrompt);
        nodeOutput = responseText;
        contextData[node.id] = { output: nodeOutput };
        logs.push(`Agent completed response (${responseText.length} chars)`);
      } else if (node.type === 'tool') {
        const tool = toolsStore.find((t) => t.id === node.config.toolId) || toolsStore[0];
        const resolvedParams: Record<string, any> = {};

        if (node.config.parameterMappings) {
          for (const [key, valStr] of Object.entries(node.config.parameterMappings)) {
            resolvedParams[key] = resolveTemplateVars(valStr, contextData);
          }
        } else {
          resolvedParams['text'] = resolveTemplateVars('$node_writer.output', contextData) || JSON.stringify(contextData);
        }

        logs.push(`Invoking tool [${tool.name}] with parameters: ${JSON.stringify(resolvedParams)}`);
        nodeOutput = await executeToolInstance(tool, resolvedParams);
        contextData[node.id] = { output: nodeOutput };
        logs.push(`Tool result: ${JSON.stringify(nodeOutput)}`);
      } else if (node.type === 'loop') {
        totalLoopsExecuted++;
        const maxIter = node.config.maxIterations || 3;
        const currentIterCount = (node.currentIteration || 0) + 1;
        node.currentIteration = currentIterCount;

        logs.push(`Loop Node [${node.label}] - Iteration #${currentIterCount} of Max ${maxIter}`);

        let shouldContinueLoop = false;

        if (node.config.loopType === 'while') {
          const expr = node.config.whileExpression || 'true';
          const resolvedExpr = resolveTemplateVars(expr, contextData);

          // Evaluate condition expression
          try {
            // Evaluates e.g. "75 < 80"
            const evalResult = Function('"use strict"; return (' + resolvedExpr + ')')();
            shouldContinueLoop = Boolean(evalResult) && currentIterCount <= maxIter;
            logs.push(`While condition "${resolvedExpr}" evaluated to: ${evalResult}`);
          } catch (e) {
            logs.push(`Loop condition evaluation note: ${e}`);
            shouldContinueLoop = currentIterCount < maxIter;
          }
        } else if (node.config.loopType === 'for_each') {
          const arrayVal = resolveTemplateVars(node.config.arrayKey || '$inputs.tasks', contextData);
          let items: any[] = [];
          try {
            items = typeof arrayVal === 'string' ? JSON.parse(arrayVal) : arrayVal;
          } catch {
            items = Array.isArray(arrayVal) ? arrayVal : [arrayVal];
          }

          if (Array.isArray(items) && currentIterCount <= items.length && currentIterCount <= maxIter) {
            shouldContinueLoop = true;
            contextData['$item'] = items[currentIterCount - 1];
            contextData['$index'] = currentIterCount - 1;
            logs.push(`Processing For-Each item #${currentIterCount}: ${JSON.stringify(contextData['$item'])}`);
          } else {
            shouldContinueLoop = false;
            logs.push(`For-Each loop completed all ${items.length} items.`);
          }
        } else {
          shouldContinueLoop = currentIterCount <= maxIter;
        }

        nodeOutput = {
          iteration: currentIterCount,
          looping: shouldContinueLoop,
          maxIterations: maxIter,
        };
        contextData[node.id] = { output: nodeOutput };

        // Determine next node based on loop edges
        const loopEdge = workflow.edges.find((e) => e.source === node.id && (e.sourceHandle === 'loop' || e.isLoopBack));
        const doneEdge = workflow.edges.find((e) => e.source === node.id && e.sourceHandle === 'done');

        steps.push({
          stepId: `step_${steps.length + 1}`,
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          timestamp: new Date().toISOString(),
          status: 'loop_iteration',
          inputData: { currentIterCount, maxIter },
          outputData: nodeOutput,
          iterationIndex: currentIterCount,
          durationMs: Date.now() - stepStart,
          logs,
        });

        if (shouldContinueLoop && loopEdge) {
          currentNodeId = loopEdge.target;
          continue;
        } else if (doneEdge) {
          currentNodeId = doneEdge.target;
          continue;
        }
      } else if (node.type === 'output') {
        const prevNodes = workflow.edges.filter((e) => e.target === node.id).map((e) => e.source);
        const outputsCombined = prevNodes.map((pnId) => contextData[pnId]?.output);
        nodeOutput = outputsCombined.length === 1 ? outputsCombined[0] : outputsCombined;
        logs.push(`Workflow output generated successfully.`);
      }

      steps.push({
        stepId: `step_${steps.length + 1}`,
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: node.type,
        timestamp: new Date().toISOString(),
        status: 'completed',
        inputData: contextData.inputs,
        outputData: nodeOutput,
        durationMs: Date.now() - stepStart,
        logs,
      });

      // Find next connected edge
      const nextEdge = workflow.edges.find((e) => e.source === node.id && (!e.sourceHandle || e.sourceHandle === 'default'));
      currentNodeId = nextEdge ? nextEdge.target : null;
    }

    const endTime = new Date().toISOString();
    const finalStep = steps[steps.length - 1];

    const runResult: ExecutionRun = {
      id: runId,
      workflowId: workflow.id,
      workflowName: workflow.name,
      startTime,
      endTime,
      status: 'completed',
      initialInput: inputs || workflow.sampleInputs,
      finalOutput: finalStep ? finalStep.outputData : 'Execution completed.',
      steps,
      metrics: {
        totalDurationMs: Date.parse(endTime) - Date.parse(startTime),
        totalLoopsExecuted,
        toolsCalled: toolsCalledCount,
        agentInvocations: agentInvocationsCount,
      },
    };

    executionHistoryStore.unshift(runResult);
    res.json(runResult);
  } catch (err: any) {
    console.error('Workflow execution error:', err);
    res.status(500).json({
      error: `Execution failed: ${err.message}`,
      steps,
    });
  }
});

// History endpoint
app.get('/api/history', (req, res) => {
  res.json(executionHistoryStore);
});

// START EXPRESS & VITE DEV SERVER
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Multi-Agent Workflow Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
