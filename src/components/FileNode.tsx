import { memo } from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';

export const FileNode = memo(({ data }: NodeProps) => {
  return (
    <div className="bg-slate-800 border-2 border-blue-400 rounded-lg shadow-lg px-4 py-3 min-w-[150px]">
      <Handle type="target" position={Position.Top} className="w-3 h-3" />
      
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <svg
            className="w-5 h-5 text-blue-400 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <div className="font-medium text-slate-100 text-sm truncate max-w-[200px]">
            {data.label}
          </div>
        </div>
        
        <div className="flex gap-3 text-xs text-slate-400">
          {data.lineCount && (
            <span title="Lines of code">📝 {data.lineCount}</span>
          )}
          {data.importCount !== undefined && (
            <span title="Imports">📥 {data.importCount}</span>
          )}
          {data.exportCount !== undefined && (
            <span title="Exports">📤 {data.exportCount}</span>
          )}
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} className="w-3 h-3" />
    </div>
  );
});

FileNode.displayName = 'FileNode';

