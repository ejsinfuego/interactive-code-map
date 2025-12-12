import { memo } from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';

export const FunctionNode = memo(({ data }: NodeProps) => {
  return (
    <div className="bg-slate-800 border-2 border-green-400 rounded-lg shadow-lg px-4 py-3 min-w-[150px]">
      <Handle type="target" position={Position.Top} className="w-3 h-3" />
      
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <svg
            className="w-5 h-5 text-green-400 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
            />
          </svg>
          <div className="font-medium text-slate-100 text-sm truncate max-w-[200px]">
            {data.label}()
          </div>
        </div>
        
        <div className="text-xs text-slate-400 truncate max-w-[200px]" title={data.filePath}>
          {data.filePath?.split('/').pop()}
        </div>
        
        {data.lineCount && (
          <div className="text-xs text-slate-400">
            📝 {data.lineCount} lines
          </div>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} className="w-3 h-3" />
    </div>
  );
});

FunctionNode.displayName = 'FunctionNode';

