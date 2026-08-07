import React, { useState, useRef } from 'react';
import { 
  Plus, 
  Trash2, 
  Settings, 
  RotateCcw, 
  Play, 
  ArrowRight, 
  Repeat, 
  User, 
  Wrench, 
  FileInput, 
  FileOutput, 
  GitBranch, 
  HelpCircle, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  X,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Workflow, WorkflowNode, WorkflowEdge, Agent, Tool, NodeType } from '../types';

interface CanvasProps {
  workflow: Workflow;
  agents: Agent[];
  tools: Tool[];
  onUpdateWorkflow: (updated: Workflow) => void;
  activeNodeId: string | null;
  runningNodeId: string | null;
  nodeStatuses: Record<string, 'idle' | 'running' | 'success' | 'error' | 'looping'>;
  loopIterations: Record<string, number>;
  onRunTest: () => void;
  workflows?: Workflow[];
  onSelectWorkflow?: (wf: Workflow) => void;
  onOpenNewWorkflow?: () => void;
}

export const Canvas: React.FC<CanvasProps> = ({
  workflow,
  agents,
  tools,
  onUpdateWorkflow,
  activeNodeId,
  runningNodeId,
  nodeStatuses,
  loopIterations,
  onRunTest,
  workflows = [],
  onSelectWorkflow,
  onOpenNewWorkflow,
}) => {
  const [selectedNode, setSelectedNode] = useState<WorkflowNode | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDraggingNode, setIsDraggingNode] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [connectingSource, setConnectingSource] = useState<{ id: string; handle?: 'default' | 'loop' | 'done' } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Add new node to canvas
  const handleAddNode = (type: NodeType) => {
    const id = `node_${Date.now()}`;
    const defaultLabels: Record<NodeType, string> = {
      input: 'Workflow Inputs',
      agent: 'New Agent Task',
      tool: 'New Tool Step',
      loop: 'Loop Condition',
      condition: 'Branch Check',
      output: 'Workflow Output',
    };

    const newNode: WorkflowNode = {
      id,
      type,
      label: defaultLabels[type],
      position: { x: 300 + Math.random() * 50, y: 200 + Math.random() * 50 },
      config: {
        agentId: agents[0]?.id,
        toolId: tools[0]?.id,
        loopType: 'while',
        maxIterations: 3,
        whileExpression: '$node_evaluator.output.qualityScore < 80',
      },
    };

    const updatedNodes = [...workflow.nodes, newNode];
    onUpdateWorkflow({ ...workflow, nodes: updatedNodes });
    setSelectedNode(newNode);
  };

  // Node Dragging
  const handleMouseDownNode = (e: React.MouseEvent, node: WorkflowNode) => {
    e.stopPropagation();
    setIsDraggingNode(node.id);
    setSelectedNode(node);
    setDragOffset({
      x: e.clientX - node.position.x * zoom,
      y: e.clientY - node.position.y * zoom,
    });
  };

  const handleMouseMoveCanvas = (e: React.MouseEvent) => {
    if (isDraggingNode) {
      const newX = Math.round((e.clientX - dragOffset.x) / zoom);
      const newY = Math.round((e.clientY - dragOffset.y) / zoom);
      const updatedNodes = workflow.nodes.map((n) =>
        n.id === isDraggingNode ? { ...n, position: { x: newX, y: newY } } : n
      );
      onUpdateWorkflow({ ...workflow, nodes: updatedNodes });
    }
  };

  const handleMouseUpCanvas = () => {
    setIsDraggingNode(null);
  };

  // Delete node
  const handleDeleteNode = (nodeId: string) => {
    const updatedNodes = workflow.nodes.filter((n) => n.id !== nodeId);
    const updatedEdges = workflow.edges.filter((e) => e.source !== nodeId && e.target !== nodeId);
    onUpdateWorkflow({ ...workflow, nodes: updatedNodes, edges: updatedEdges });
    if (selectedNode?.id === nodeId) setSelectedNode(null);
  };

  // Start edge connection
  const handleStartConnect = (e: React.MouseEvent, nodeId: string, handle: 'default' | 'loop' | 'done' = 'default') => {
    e.stopPropagation();
    setConnectingSource({ id: nodeId, handle });
  };

  // End edge connection
  const handleEndConnect = (e: React.MouseEvent, targetNodeId: string) => {
    e.stopPropagation();
    if (connectingSource && connectingSource.id !== targetNodeId) {
      const isLoopBack = connectingSource.handle === 'loop' || targetNodeId === connectingSource.id;
      const newEdge: WorkflowEdge = {
        id: `e_${Date.now()}`,
        source: connectingSource.id,
        sourceHandle: connectingSource.handle || 'default',
        target: targetNodeId,
        label: connectingSource.handle === 'loop' ? 'Loop Back' : connectingSource.handle === 'done' ? 'Loop Done' : undefined,
        isLoopBack,
      };

      // Remove any existing edge between same handles
      const filteredEdges = workflow.edges.filter(
        (e) => !(e.source === connectingSource.id && e.target === targetNodeId)
      );
      onUpdateWorkflow({ ...workflow, edges: [...filteredEdges, newEdge] });
    }
    setConnectingSource(null);
  };

  // Delete Edge
  const handleDeleteEdge = (edgeId: string) => {
    onUpdateWorkflow({ ...workflow, edges: workflow.edges.filter((e) => e.id !== edgeId) });
  };

  // Helper for node icons
  const getNodeIcon = (type: NodeType) => {
    switch (type) {
      case 'input': return <FileInput className="h-4 w-4 text-emerald-400" />;
      case 'agent': return <User className="h-4 w-4 text-blue-400" />;
      case 'tool': return <Wrench className="h-4 w-4 text-purple-400" />;
      case 'loop': return <Repeat className="h-4 w-4 text-amber-400" />;
      case 'condition': return <GitBranch className="h-4 w-4 text-cyan-400" />;
      case 'output': return <FileOutput className="h-4 w-4 text-rose-400" />;
    }
  };

  // Helper for node styling
  const getNodeColorClass = (type: NodeType, isRunning: boolean, status?: string) => {
    if (isRunning) return 'ring-2 ring-emerald-400 bg-slate-900 border-emerald-500 shadow-lg shadow-emerald-500/20';
    if (status === 'error') return 'ring-2 ring-rose-500 bg-slate-900 border-rose-500';

    switch (type) {
      case 'input': return 'border-emerald-500/50 bg-slate-900/90 hover:border-emerald-400';
      case 'agent': return 'border-blue-500/50 bg-slate-900/90 hover:border-blue-400';
      case 'tool': return 'border-purple-500/50 bg-slate-900/90 hover:border-purple-400';
      case 'loop': return 'border-amber-500/60 bg-amber-950/30 hover:border-amber-400 ring-1 ring-amber-500/30';
      case 'condition': return 'border-cyan-500/50 bg-slate-900/90 hover:border-cyan-400';
      case 'output': return 'border-rose-500/50 bg-slate-900/90 hover:border-rose-400';
    }
  };

  return (
    <div id="workflow-canvas-container" className="relative flex-1 flex h-[calc(100vh-4rem)] bg-slate-950 overflow-hidden select-none">
      
      {/* Left Node Palette Toolbar */}
      <div id="node-palette-sidebar" className="w-60 bg-slate-900/90 backdrop-blur-md border-r border-slate-800 p-4 flex flex-col justify-between z-20">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Node Palette</h3>
            <span className="text-[10px] text-slate-500 font-mono">{workflow.nodes.length} Nodes</span>
          </div>

          <div className="space-y-2">
            <button
              id="add-node-agent"
              onClick={() => handleAddNode('agent')}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 hover:text-white transition-all group"
            >
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 group-hover:scale-110 transition-transform">
                  <User className="h-4 w-4" />
                </div>
                <span>Agent Node</span>
              </div>
              <Plus className="h-3.5 w-3.5 text-slate-400 group-hover:text-white" />
            </button>

            <button
              id="add-node-tool"
              onClick={() => handleAddNode('tool')}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 hover:text-white transition-all group"
            >
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 rounded-lg bg-purple-500/20 text-purple-400 group-hover:scale-110 transition-transform">
                  <Wrench className="h-4 w-4" />
                </div>
                <span>Tool Step</span>
              </div>
              <Plus className="h-3.5 w-3.5 text-slate-400 group-hover:text-white" />
            </button>

            <button
              id="add-node-loop"
              onClick={() => handleAddNode('loop')}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-amber-950/40 hover:bg-amber-900/40 border border-amber-500/40 text-xs font-semibold text-amber-200 hover:text-white transition-all group"
            >
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 group-hover:scale-110 transition-transform">
                  <Repeat className="h-4 w-4" />
                </div>
                <div>
                  <span className="block font-bold">Loop Node</span>
                  <span className="text-[10px] text-amber-400/70 font-normal">While / For-Each</span>
                </div>
              </div>
              <Plus className="h-3.5 w-3.5 text-amber-400 group-hover:text-white" />
            </button>

            <button
              id="add-node-input"
              onClick={() => handleAddNode('input')}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 hover:text-white transition-all group"
            >
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 group-hover:scale-110 transition-transform">
                  <FileInput className="h-4 w-4" />
                </div>
                <span>Workflow Input</span>
              </div>
              <Plus className="h-3.5 w-3.5 text-slate-400 group-hover:text-white" />
            </button>

            <button
              id="add-node-output"
              onClick={() => handleAddNode('output')}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 hover:text-white transition-all group"
            >
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 group-hover:scale-110 transition-transform">
                  <FileOutput className="h-4 w-4" />
                </div>
                <span>Workflow Output</span>
              </div>
              <Plus className="h-3.5 w-3.5 text-slate-400 group-hover:text-white" />
            </button>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800">
            <h4 className="text-[11px] font-bold text-slate-400 mb-2">Looping Guidelines:</h4>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Connect the <span className="text-amber-400 font-mono">Loop</span> handle back to an earlier node to form an active feedback iteration loop. Set guard limits to cap max cycles.
            </p>
          </div>

          {/* Saved Flows */}
          {workflows && workflows.length > 0 && onSelectWorkflow && (
            <div className="mt-6 pt-4 border-t border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-[11px] font-bold text-slate-400">Saved Flows</h4>
                {onOpenNewWorkflow && (
                  <button onClick={onOpenNewWorkflow} className="p-1 hover:bg-slate-800 rounded-md text-slate-400 hover:text-white transition-colors" title="New Flow">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto custom-scrollbar pr-1">
                {workflows.map((wf) => (
                  <button
                    key={wf.id}
                    onClick={() => onSelectWorkflow(wf)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium transition-colors truncate ${
                      workflow.id === wf.id
                        ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                        : 'text-slate-300 hover:bg-slate-800 border border-transparent'
                    }`}
                  >
                    {wf.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Canvas Controls */}
        <div className="space-y-2 pt-4 border-t border-slate-800">
          <button
            onClick={() => onUpdateWorkflow(workflow)}
            className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center space-x-2 border border-slate-700 transition-all mb-2"
          >
            <CheckCircle className="h-3.5 w-3.5" />
            <span>Save Flow</span>
          </button>
          
          <button
            id="btn-run-canvas-flow"
            onClick={onRunTest}
            className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/20 transition-all"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Test Flow</span>
          </button>

          <div className="flex items-center justify-between bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-slate-400">
            <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))} className="p-1 hover:text-white rounded">
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="text-[10px] font-mono font-bold">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom((z) => Math.min(1.5, z + 0.1))} className="p-1 hover:text-white rounded">
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="p-1 hover:text-white rounded">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Graph Canvas Stage */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMoveCanvas}
        onMouseUp={handleMouseUpCanvas}
        className="flex-1 relative cursor-crosshair overflow-auto custom-scrollbar bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:24px_24px]"
      >
        <div
          style={{
            transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`,
            transformOrigin: '0 0',
          }}
          className="w-full h-full relative"
        >
          {/* SVG Canvas for Edges & Loop Back Arrows */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-10 min-w-[3000px] min-h-[2000px]">
            <defs>
              <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#64748b" />
              </marker>
              <marker id="arrowhead-loop" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#f59e0b" />
              </marker>
            </defs>

            {workflow.edges.map((edge) => {
              const srcNode = workflow.nodes.find((n) => n.id === edge.source);
              const tgtNode = workflow.nodes.find((n) => n.id === edge.target);

              if (!srcNode || !tgtNode) return null;

              // Compute node handle coords
              const sx = srcNode.position.x + 200; // right edge of node card
              const sy = srcNode.position.y + (edge.sourceHandle === 'loop' ? 65 : 35);
              const tx = tgtNode.position.x; // left edge of target
              const ty = tgtNode.position.y + (edge.targetHandle === 'loop_entry' ? 65 : 35);

              // Curved bezier or loop curve
              let d = '';
              if (edge.isLoopBack || tx <= sx) {
                // Loop back arc above or below
                const controlOffsetY = -100;
                const midX = (sx + tx) / 2;
                d = `M ${sx} ${sy} C ${sx + 80} ${sy + controlOffsetY}, ${tx - 80} ${ty + controlOffsetY}, ${tx} ${ty}`;
              } else {
                const dx = Math.abs(tx - sx) / 2;
                d = `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`;
              }

              return (
                <g key={edge.id} className="pointer-events-auto">
                  <path
                    d={d}
                    fill="none"
                    stroke={edge.isLoopBack ? '#f59e0b' : '#475569'}
                    strokeWidth={edge.isLoopBack ? '2.5' : '2'}
                    strokeDasharray={edge.isLoopBack ? '6,4' : 'none'}
                    markerEnd={edge.isLoopBack ? 'url(#arrowhead-loop)' : 'url(#arrowhead)'}
                    className={`transition-all ${edge.isLoopBack ? 'animate-pulse' : ''}`}
                  />
                  {edge.label && (
                    <foreignObject
                      x={(sx + tx) / 2 - 50}
                      y={(sy + ty) / 2 - 14}
                      width="100"
                      height="24"
                    >
                      <div className="flex justify-center">
                        <button
                          onClick={() => handleDeleteEdge(edge.id)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shadow-sm transition-all hover:scale-105 ${
                            edge.isLoopBack
                              ? 'bg-amber-950 text-amber-300 border-amber-600'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-rose-500 hover:text-rose-400'
                          }`}
                        >
                          {edge.label}
                        </button>
                      </div>
                    </foreignObject>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Render Workflow Nodes */}
          {workflow.nodes.map((node) => {
            const isRunning = runningNodeId === node.id;
            const status = nodeStatuses[node.id] || 'idle';
            const curIteration = loopIterations[node.id] || node.currentIteration || 0;
            const isSelected = selectedNode?.id === node.id;

            return (
              <div
                key={node.id}
                onMouseDown={(e) => handleMouseDownNode(e, node)}
                onClick={() => setSelectedNode(node)}
                style={{
                  left: `${node.position.x}px`,
                  top: `${node.position.y}px`,
                }}
                className={`absolute w-52 rounded-2xl border p-3.5 shadow-xl transition-all z-20 cursor-grab active:cursor-grabbing ${getNodeColorClass(
                  node.type,
                  isRunning,
                  status
                )} ${isSelected ? 'ring-2 ring-indigo-500 border-indigo-500 scale-105 z-30' : ''}`}
              >
                {/* Node Top Header */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div className="p-1 rounded-lg bg-slate-800/80">
                      {getNodeIcon(node.type)}
                    </div>
                    <span className="text-xs font-bold text-white truncate max-w-[110px]">
                      {node.label}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1">
                    {curIteration > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        #{curIteration}
                      </span>
                    )}

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteNode(node.id);
                      }}
                      className="p-1 text-slate-500 hover:text-rose-400 rounded transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Node Details Body */}
                <div className="text-[11px] text-slate-400 space-y-1 my-2 bg-slate-950/60 p-2 rounded-xl border border-slate-800/80">
                  {node.type === 'agent' && (
                    <div>
                      <span className="text-slate-500">Agent: </span>
                      <span className="text-blue-300 font-semibold">
                        {agents.find((a) => a.id === node.config.agentId)?.name || 'Select Agent'}
                      </span>
                    </div>
                  )}

                  {node.type === 'tool' && (
                    <div>
                      <span className="text-slate-500">Tool: </span>
                      <span className="text-purple-300 font-semibold">
                        {tools.find((t) => t.id === node.config.toolId)?.name || 'Select Tool'}
                      </span>
                    </div>
                  )}

                  {node.type === 'loop' && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-amber-400 font-bold uppercase text-[9px]">
                          {node.config.loopType || 'while'} loop
                        </span>
                        <span className="text-[10px] text-slate-400">Max {node.config.maxIterations || 3}x</span>
                      </div>
                      <p className="text-[10px] font-mono text-amber-200/80 truncate">
                        {node.config.whileExpression || '$inputs.tasks'}
                      </p>
                    </div>
                  )}

                  {node.type === 'input' && (
                    <p className="text-[10px] text-emerald-300/80">
                      Payload inputs ready
                    </p>
                  )}

                  {node.type === 'output' && (
                    <p className="text-[10px] text-rose-300/80">
                      Format: {node.config.outputFormat || 'json'}
                    </p>
                  )}
                </div>

                {/* Output Handle Connector Dot */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[10px]">
                  {node.type === 'loop' ? (
                    <div className="flex items-center justify-between w-full space-x-1">
                      <button
                        onClick={(e) => handleStartConnect(e, node.id, 'loop')}
                        className="flex-1 py-1 px-1.5 rounded bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 border border-amber-500/30 font-bold text-[9px] flex items-center justify-center space-x-1"
                      >
                        <Repeat className="h-3 w-3" />
                        <span>Loop Back</span>
                      </button>

                      <button
                        onClick={(e) => handleStartConnect(e, node.id, 'done')}
                        className="py-1 px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[9px]"
                      >
                        Done
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={(e) => handleStartConnect(e, node.id, 'default')}
                      onMouseUp={(e) => handleEndConnect(e, node.id)}
                      className="w-full py-1 px-2 rounded bg-slate-800/90 hover:bg-indigo-600 text-slate-300 hover:text-white font-medium text-[10px] flex items-center justify-between transition-colors"
                    >
                      <span>Connect Edge</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Node Configuration Inspector Drawer */}
      {selectedNode && (
        <div id="node-inspector-drawer" className="w-80 bg-slate-900 border-l border-slate-800 p-5 flex flex-col justify-between z-20 overflow-y-auto">
          <div>
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400">
                  {getNodeIcon(selectedNode.type)}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Node Config</h3>
                  <p className="text-[10px] text-slate-400 font-mono">ID: {selectedNode.id}</p>
                </div>
              </div>

              <button onClick={() => setSelectedNode(null)} className="p-1 text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Label Input */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Node Title</label>
                <input
                  type="text"
                  value={selectedNode.label}
                  onChange={(e) => {
                    const updated = { ...selectedNode, label: e.target.value };
                    setSelectedNode(updated);
                    onUpdateWorkflow({
                      ...workflow,
                      nodes: workflow.nodes.map((n) => (n.id === selectedNode.id ? updated : n)),
                    });
                  }}
                  className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              {/* Agent Node Config */}
              {selectedNode.type === 'agent' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Assigned Agent</label>
                    <select
                      value={selectedNode.config.agentId || ''}
                      onChange={(e) => {
                        const updated = {
                          ...selectedNode,
                          config: { ...selectedNode.config, agentId: e.target.value },
                        };
                        setSelectedNode(updated);
                        onUpdateWorkflow({
                          ...workflow,
                          nodes: workflow.nodes.map((n) => (n.id === selectedNode.id ? updated : n)),
                        });
                      }}
                      className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                      {agents.map((ag) => (
                        <option key={ag.id} value={ag.id}>
                          {ag.name} ({ag.role})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Prompt Template Override
                    </label>
                    <textarea
                      rows={4}
                      value={selectedNode.config.promptOverride || ''}
                      onChange={(e) => {
                        const updated = {
                          ...selectedNode,
                          config: { ...selectedNode.config, promptOverride: e.target.value },
                        };
                        setSelectedNode(updated);
                        onUpdateWorkflow({
                          ...workflow,
                          nodes: workflow.nodes.map((n) => (n.id === selectedNode.id ? updated : n)),
                        });
                      }}
                      placeholder='e.g. Analyze input "$inputs.topic" and refine based on "$node_evaluator.output"'
                      className="w-full bg-slate-950 text-slate-200 text-xs font-mono rounded-xl border border-slate-700 p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Variables: <code className="text-indigo-300">$inputs.key</code>, <code className="text-indigo-300">$node_id.output</code>, <code className="text-indigo-300">$item</code>
                    </p>
                  </div>
                </div>
              )}

              {/* Tool Node Config */}
              {selectedNode.type === 'tool' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Select Executable Tool</label>
                    <select
                      value={selectedNode.config.toolId || ''}
                      onChange={(e) => {
                        const updated = {
                          ...selectedNode,
                          config: { ...selectedNode.config, toolId: e.target.value },
                        };
                        setSelectedNode(updated);
                        onUpdateWorkflow({
                          ...workflow,
                          nodes: workflow.nodes.map((n) => (n.id === selectedNode.id ? updated : n)),
                        });
                      }}
                      className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                      {tools.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.type})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Parameter Mappings</label>
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                      {tools
                        .find((t) => t.id === selectedNode.config.toolId)
                        ?.parameters.map((param) => (
                          <div key={param.name}>
                            <div className="flex justify-between text-[11px] mb-1">
                              <span className="text-slate-300 font-mono">{param.name}</span>
                              <span className="text-slate-500">{param.type}</span>
                            </div>
                            <input
                              type="text"
                              value={selectedNode.config.parameterMappings?.[param.name] || ''}
                              onChange={(e) => {
                                const mappings = {
                                  ...(selectedNode.config.parameterMappings || {}),
                                  [param.name]: e.target.value,
                                };
                                const updated = {
                                  ...selectedNode,
                                  config: { ...selectedNode.config, parameterMappings: mappings },
                                };
                                setSelectedNode(updated);
                                onUpdateWorkflow({
                                  ...workflow,
                                  nodes: workflow.nodes.map((n) => (n.id === selectedNode.id ? updated : n)),
                                });
                              }}
                              placeholder={`e.g. $node_writer.output`}
                              className="w-full bg-slate-900 text-slate-200 text-xs font-mono rounded-lg border border-slate-700 px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                            />
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Loop Node Config */}
              {selectedNode.type === 'loop' && (
                <div className="space-y-4 bg-amber-950/20 p-3 rounded-2xl border border-amber-500/30">
                  <div className="flex items-center space-x-2 text-amber-400">
                    <Repeat className="h-4 w-4" />
                    <span className="text-xs font-bold">Loop Execution Settings</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Loop Strategy</label>
                    <select
                      value={selectedNode.config.loopType || 'while'}
                      onChange={(e) => {
                        const updated = {
                          ...selectedNode,
                          config: { ...selectedNode.config, loopType: e.target.value as any },
                        };
                        setSelectedNode(updated);
                        onUpdateWorkflow({
                          ...workflow,
                          nodes: workflow.nodes.map((n) => (n.id === selectedNode.id ? updated : n)),
                        });
                      }}
                      className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-amber-500/40 px-3 py-2 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    >
                      <option value="while">While Condition (Refinement / Quality Loop)</option>
                      <option value="for_each">For-Each Array (Batch Item Processing)</option>
                      <option value="count">Fixed Counter Iterations</option>
                    </select>
                  </div>

                  {selectedNode.config.loopType === 'while' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">While Expression</label>
                      <input
                        type="text"
                        value={selectedNode.config.whileExpression || ''}
                        onChange={(e) => {
                          const updated = {
                            ...selectedNode,
                            config: { ...selectedNode.config, whileExpression: e.target.value },
                          };
                          setSelectedNode(updated);
                          onUpdateWorkflow({
                            ...workflow,
                            nodes: workflow.nodes.map((n) => (n.id === selectedNode.id ? updated : n)),
                          });
                        }}
                        placeholder="$node_evaluator.output.qualityScore < 80"
                        className="w-full bg-slate-950 text-amber-200 font-mono text-xs rounded-xl border border-amber-500/40 px-3 py-2 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      />
                      <p className="text-[10px] text-amber-400/70 mt-1">
                        Loops as long as this expression evaluates to true.
                      </p>
                    </div>
                  )}

                  {selectedNode.config.loopType === 'for_each' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Array Variable Key</label>
                      <input
                        type="text"
                        value={selectedNode.config.arrayKey || ''}
                        onChange={(e) => {
                          const updated = {
                            ...selectedNode,
                            config: { ...selectedNode.config, arrayKey: e.target.value },
                          };
                          setSelectedNode(updated);
                          onUpdateWorkflow({
                            ...workflow,
                            nodes: workflow.nodes.map((n) => (n.id === selectedNode.id ? updated : n)),
                          });
                        }}
                        placeholder="$inputs.tasks"
                        className="w-full bg-slate-950 text-amber-200 font-mono text-xs rounded-xl border border-amber-500/40 px-3 py-2 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Max Iteration Guard Limit</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={selectedNode.config.maxIterations || 3}
                      onChange={(e) => {
                        const updated = {
                          ...selectedNode,
                          config: { ...selectedNode.config, maxIterations: parseInt(e.target.value) || 3 },
                        };
                        setSelectedNode(updated);
                        onUpdateWorkflow({
                          ...workflow,
                          nodes: workflow.nodes.map((n) => (n.id === selectedNode.id ? updated : n)),
                        });
                      }}
                      className="w-full bg-slate-950 text-slate-200 text-xs rounded-xl border border-slate-700 px-3 py-2 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Prevents infinite loops.</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <button
              onClick={() => handleDeleteNode(selectedNode.id)}
              className="w-full py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs flex items-center justify-center space-x-2 border border-rose-500/30 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete Node</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
