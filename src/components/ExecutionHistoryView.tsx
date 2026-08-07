import React, { useState } from 'react';
import { History, CheckCircle2, AlertCircle, Clock, Repeat, Wrench, User, ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import { ExecutionRun } from '../types';

interface ExecutionHistoryViewProps {
  historyRuns: ExecutionRun[];
}

export const ExecutionHistoryView: React.FC<ExecutionHistoryViewProps> = ({ historyRuns }) => {
  const [expandedRunId, setExpandedRunId] = useState<string | null>(historyRuns[0]?.id || null);

  return (
    <div id="execution-history-view" className="flex-1 bg-slate-950 p-6 text-slate-100 overflow-y-auto h-[calc(100vh-4rem)]">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center space-x-2">
              <History className="h-5 w-5 text-indigo-400" />
              <span>Workflow Execution History</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Audit past multi-agent execution runs, loop iterations, tool call logs, and performance metrics.
            </p>
          </div>

          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
            Total Runs: {historyRuns.length}
          </span>
        </div>

        {/* Empty State */}
        {historyRuns.length === 0 ? (
          <div className="bg-slate-900 p-12 rounded-3xl border border-slate-800 text-center space-y-3">
            <History className="h-10 w-10 text-slate-600 mx-auto" />
            <h3 className="text-sm font-bold text-slate-300">No Execution History Yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Run a workflow test from the Canvas view to record step outputs, loop iterations, and tool call logs.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {historyRuns.map((run) => {
              const isExpanded = expandedRunId === run.id;

              return (
                <div key={run.id} className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-lg transition-all">
                  
                  {/* Summary Bar */}
                  <div
                    onClick={() => setExpandedRunId(isExpanded ? null : run.id)}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-xl ${run.status === 'completed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                        {run.status === 'completed' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                      </div>

                      <div>
                        <div className="font-bold text-xs text-white">{run.workflowName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {new Date(run.startTime).toLocaleTimeString()} • Run ID: {run.id}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-6 text-xs">
                      {run.metrics && (
                        <div className="hidden sm:flex items-center space-x-4 text-slate-400 font-mono text-[11px]">
                          <span className="flex items-center space-x-1">
                            <Clock className="h-3.5 w-3.5 text-slate-500" />
                            <span>{run.metrics.totalDurationMs}ms</span>
                          </span>
                          <span className="flex items-center space-x-1 text-amber-400">
                            <Repeat className="h-3.5 w-3.5" />
                            <span>{run.metrics.totalLoopsExecuted} Loops</span>
                          </span>
                          <span className="flex items-center space-x-1 text-purple-400">
                            <Wrench className="h-3.5 w-3.5" />
                            <span>{run.metrics.toolsCalled} Tools</span>
                          </span>
                        </div>
                      )}

                      {isExpanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                    </div>
                  </div>

                  {/* Expanded Run Inspector */}
                  {isExpanded && (
                    <div className="p-5 border-t border-slate-800/80 bg-slate-950 space-y-4">
                      
                      {/* Final Output */}
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300 mb-2">Final Output Result:</h4>
                        <pre className="bg-slate-900 text-slate-200 text-xs font-mono p-3 rounded-xl border border-slate-800 overflow-x-auto max-h-48 leading-relaxed">
                          {typeof run.finalOutput === 'object'
                            ? JSON.stringify(run.finalOutput, null, 2)
                            : String(run.finalOutput)}
                        </pre>
                      </div>

                      {/* Step Execution Logs */}
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Executed Steps ({run.steps.length}):</h4>
                        <div className="space-y-2">
                          {run.steps.map((s, idx) => (
                            <div key={idx} className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-1">
                              <div className="flex items-center justify-between text-xs font-bold">
                                <span className="text-slate-200">#{idx + 1} {s.nodeLabel} ({s.nodeType})</span>
                                <span className="text-slate-500 font-mono text-[10px]">{s.durationMs}ms</span>
                              </div>
                              {s.logs?.map((l, li) => (
                                <div key={li} className="text-[10px] text-slate-400 font-mono">• {l}</div>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
};
