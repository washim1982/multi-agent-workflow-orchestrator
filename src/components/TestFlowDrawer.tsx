import React, { useState } from 'react';
import { 
  Play, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Repeat, 
  Wrench, 
  User, 
  Terminal, 
  Layers, 
  ChevronRight, 
  Code,
  Sparkles
} from 'lucide-react';
import { Workflow, ExecutionRun } from '../types';

interface TestFlowDrawerProps {
  workflow: Workflow;
  isOpen: boolean;
  onClose: () => void;
  onRunWorkflow: (inputs: Record<string, any>) => void;
  isRunning: boolean;
  currentRun: ExecutionRun | null;
}

export const TestFlowDrawer: React.FC<TestFlowDrawerProps> = ({
  workflow,
  isOpen,
  onClose,
  onRunWorkflow,
  isRunning,
  currentRun,
}) => {
  const [inputsJson, setInputsJson] = useState<string>(
    JSON.stringify(workflow.sampleInputs || { input: 'Sample topic or task' }, null, 2)
  );
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleRun = () => {
    try {
      const parsed = JSON.parse(inputsJson);
      onRunWorkflow(parsed);
    } catch (e: any) {
      alert(`Invalid Input JSON: ${e.message}`);
    }
  };

  const selectedStep = currentRun?.steps.find((s) => s.stepId === selectedStepId) || currentRun?.steps[currentRun.steps.length - 1];

  return (
    <div id="test-flow-drawer-overlay" className="fixed inset-y-0 right-0 w-full sm:w-[540px] bg-slate-900 border-l border-slate-800 shadow-2xl z-50 flex flex-col justify-between text-slate-100">
      
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
        <div className="flex items-center space-x-2">
          <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
            <Play className="h-4 w-4 fill-current" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Flow Execution & Graphical Test</h3>
            <p className="text-[10px] text-slate-400 truncate max-w-[320px]">{workflow.name}</p>
          </div>
        </div>

        <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Content Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        
        {/* Sample Payload Input Area */}
        <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-300">Initial Input Payload (JSON)</label>
            <button
              onClick={() => setInputsJson(JSON.stringify(workflow.sampleInputs || {}, null, 2))}
              className="text-[10px] text-indigo-400 hover:underline font-medium"
            >
              Reset to Preset
            </button>
          </div>

          <textarea
            rows={4}
            value={inputsJson}
            onChange={(e) => setInputsJson(e.target.value)}
            className="w-full bg-slate-900 text-emerald-300 font-mono text-xs rounded-xl border border-slate-800 p-2.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />

          <button
            id="btn-execute-flow-run"
            onClick={handleRun}
            disabled={isRunning}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 shadow-lg transition-all ${
              isRunning
                ? 'bg-amber-600 text-white cursor-wait'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20 active:scale-95'
            }`}
          >
            {isRunning ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                <span>Running Workflow & Evaluating Loops...</span>
              </div>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Run Graphical Execution</span>
              </>
            )}
          </button>
        </div>

        {/* Execution Metrics Banner */}
        {currentRun?.metrics && (
          <div className="grid grid-cols-4 gap-2 bg-slate-950 p-3 rounded-2xl border border-slate-800 text-center">
            <div className="p-1">
              <span className="block text-[10px] text-slate-500 uppercase font-bold">Duration</span>
              <span className="text-xs font-mono font-bold text-slate-200">{currentRun.metrics.totalDurationMs}ms</span>
            </div>
            <div className="p-1">
              <span className="block text-[10px] text-amber-500/80 uppercase font-bold">Loops</span>
              <span className="text-xs font-mono font-bold text-amber-300">{currentRun.metrics.totalLoopsExecuted}</span>
            </div>
            <div className="p-1">
              <span className="block text-[10px] text-purple-400 uppercase font-bold">Tools</span>
              <span className="text-xs font-mono font-bold text-purple-300">{currentRun.metrics.toolsCalled}</span>
            </div>
            <div className="p-1">
              <span className="block text-[10px] text-blue-400 uppercase font-bold">Agents</span>
              <span className="text-xs font-mono font-bold text-blue-300">{currentRun.metrics.agentInvocations}</span>
            </div>
          </div>
        )}

        {/* Timeline of Steps */}
        {currentRun && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Execution Timeline ({currentRun.steps.length} Steps)
            </h4>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {currentRun.steps.map((step, idx) => (
                <div
                  key={step.stepId}
                  onClick={() => setSelectedStepId(step.stepId)}
                  className={`p-2.5 rounded-xl border cursor-pointer flex items-center justify-between transition-all ${
                    selectedStep?.stepId === step.stepId
                      ? 'bg-indigo-950/80 border-indigo-500 text-white shadow-md'
                      : 'bg-slate-950/60 hover:bg-slate-800 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <span className="text-[10px] font-mono text-slate-500 font-bold">#{idx + 1}</span>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-xs">{step.nodeLabel}</span>
                        {step.iterationIndex && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                            Loop #{step.iterationIndex}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">{step.durationMs}ms</span>
                    </div>
                  </div>

                  <ChevronRight className="h-4 w-4 text-slate-500" />
                </div>
              ))}
            </div>

            {/* Selected Step Inspector */}
            {selectedStep && (
              <div className="bg-slate-950 p-4 rounded-2xl border border-indigo-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-300">
                    Step Output: [{selectedStep.nodeLabel}]
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">{selectedStep.durationMs}ms</span>
                </div>

                <pre className="bg-slate-900 text-slate-200 text-xs font-mono p-3 rounded-xl border border-slate-800 max-h-48 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {typeof selectedStep.outputData === 'object'
                    ? JSON.stringify(selectedStep.outputData, null, 2)
                    : String(selectedStep.outputData)}
                </pre>

                {selectedStep.logs?.length > 0 && (
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 mb-1">Execution Logs:</span>
                    <div className="space-y-1 font-mono text-[10px] text-slate-400 bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                      {selectedStep.logs.map((log, i) => (
                        <div key={i}>• {log}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
