export type NodeType = 'input' | 'agent' | 'tool' | 'condition' | 'loop' | 'output';

export type LLMProvider = 'gemini' | 'openai' | 'anthropic' | 'ollama' | 'lmstudio' | 'llamacpp' | 'custom_openai';

export interface LocalOllamaConfig {
  baseUrl: string;
  defaultModel: string;
  enabled: boolean;
  timeoutMs?: number;
}

export interface LocalLMStudioConfig {
  baseUrl: string;
  defaultModel: string;
  apiKey?: string;
  enabled: boolean;
}

export interface LocalLlamaCppConfig {
  baseUrl: string;
  apiPath: string;
  contextSize?: number;
  enabled: boolean;
}

export interface CloudGeminiConfig {
  apiKey: string;
  defaultModel: string;
  enabled: boolean;
}

export interface CloudOpenAIConfig {
  apiKey: string;
  baseUrl?: string;
  organizationId?: string;
  defaultModel: string;
  enabled: boolean;
}

export interface CloudAnthropicConfig {
  apiKey: string;
  baseUrl?: string;
  defaultModel: string;
  enabled: boolean;
}

export interface CustomEndpointConfig {
  name: string;
  baseUrl: string;
  apiKey?: string;
  defaultModel: string;
  enabled: boolean;
}

export interface ModelSettings {
  local: {
    ollama: LocalOllamaConfig;
    lmstudio: LocalLMStudioConfig;
    llamacpp: LocalLlamaCppConfig;
  };
  cloud: {
    gemini: CloudGeminiConfig;
    openai: CloudOpenAIConfig;
    anthropic: CloudAnthropicConfig;
    custom: CustomEndpointConfig;
  };
  defaultProvider: LLMProvider;
}

export interface LLMModelOption {
  id: string;
  name: string;
  provider: LLMProvider;
  modelName: string;
  description: string;
  endpointUrl?: string;
}

export interface ToolParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'json' | 'array';
  description: string;
  required: boolean;
  defaultValue?: any;
}

export interface Tool {
  id: string;
  name: string;
  description: string;
  category: 'utility' | 'api' | 'llm_code' | 'data' | 'system' | 'custom';
  type: 'javascript' | 'http' | 'prompt' | 'builtin';
  code?: string; // JS code body: function execute(inputs) { ... return result; }
  httpUrl?: string;
  httpMethod?: 'GET' | 'POST' | 'PUT';
  promptTemplate?: string;
  parameters: ToolParameter[];
  outputSchema?: string;
  isCustom: boolean;
  createdAt: string;
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  avatar?: string;
  systemPrompt: string;
  provider: LLMProvider;
  modelName: string;
  temperature: number;
  maxTokens?: number;
  toolIds: string[];
}

export interface NodeConfig {
  agentId?: string;
  toolId?: string;
  parameterMappings?: Record<string, string>; // toolParamName -> variable or expression like "$inputs.topic" or "$prev.output"
  promptOverride?: string;
  
  // Condition config
  conditionType?: 'javascript' | 'llm' | 'comparison';
  conditionExpression?: string; // e.g. "$prev.score >= 0.8" or "output contains 'PASS'"
  llmCriteria?: string;
  
  // Loop config
  loopType?: 'for_each' | 'while' | 'count';
  arrayKey?: string; // variable name to iterate over, e.g. "$prev.items" or "$inputs.urls"
  whileExpression?: string; // e.g. "$prev.qualityScore < 85"
  maxIterations?: number; // Guard against infinite loops, default 5
  loopVarName?: string; // e.g. "$item" or "$iteration"
  
  // Input / Output config
  inputSchema?: Record<string, any>;
  outputFormat?: 'json' | 'markdown' | 'summary';
}

export interface WorkflowNode {
  id: string;
  type: NodeType;
  label: string;
  position: { x: number; y: number };
  config: NodeConfig;
  status?: 'idle' | 'running' | 'success' | 'error' | 'looping';
  currentIteration?: number;
  lastOutput?: any;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  sourceHandle?: 'default' | 'true' | 'false' | 'loop' | 'done';
  target: string;
  targetHandle?: 'default' | 'loop_entry';
  label?: string;
  isLoopBack?: boolean;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  category?: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  sampleInputs: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface ExecutionStep {
  stepId: string;
  nodeId: string;
  nodeLabel: string;
  nodeType: NodeType;
  timestamp: string;
  status: 'started' | 'completed' | 'failed' | 'loop_iteration';
  inputData: any;
  outputData: any;
  iterationIndex?: number;
  durationMs?: number;
  logs: string[];
}

export interface ExecutionRun {
  id: string;
  workflowId: string;
  workflowName: string;
  startTime: string;
  endTime?: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  initialInput: Record<string, any>;
  finalOutput?: any;
  steps: ExecutionStep[];
  totalTokens?: number;
  metrics?: {
    totalDurationMs: number;
    totalLoopsExecuted: number;
    toolsCalled: number;
    agentInvocations: number;
  };
}
