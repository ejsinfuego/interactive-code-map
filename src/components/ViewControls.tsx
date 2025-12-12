import React from 'react';
import type { ViewMode, LayoutMode } from '../types/graph';

interface ViewControlsProps {
  viewMode: ViewMode;
  layoutMode: LayoutMode;
  onViewModeChange: (mode: ViewMode) => void;
  onLayoutModeChange: (mode: LayoutMode) => void;
  selectedFile: string | null;
  availableFiles: string[];
  onFileSelect: (file: string | null) => void;
  selectedFunction: string | null;
  availableFunctions: Array<{ id: string; name: string; filePath: string }>;
  onFunctionSelect: (functionId: string | null) => void;
  onReset: () => void;
  onAutoArrange: () => void;
}

export const ViewControls: React.FC<ViewControlsProps> = ({
  viewMode,
  layoutMode,
  onViewModeChange,
  onLayoutModeChange,
  selectedFile,
  availableFiles,
  onFileSelect,
  selectedFunction,
  availableFunctions,
  onFunctionSelect,
  onReset,
  onAutoArrange,
}) => {
  return (
    <div className="bg-slate-800 border-b border-slate-700 p-4 shadow-sm">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-4">
        {/* View Mode Toggle */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-300">View:</span>
          <div className="inline-flex rounded-lg border border-slate-600 p-1 bg-slate-900">
            <button
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'file'
                  ? 'bg-blue-500 text-white'
                  : 'text-slate-300 hover:bg-slate-700'
              }`}
              onClick={() => onViewModeChange('file')}
            >
              Files
            </button>
            <button
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'function'
                  ? 'bg-green-500 text-white'
                  : 'text-slate-300 hover:bg-slate-700'
              }`}
              onClick={() => onViewModeChange('function')}
            >
              Functions
            </button>
          </div>
        </div>

        {/* Layout Mode Toggle */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-300">Layout:</span>
          <div className="inline-flex rounded-lg border border-slate-600 p-1 bg-slate-900">
            <button
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                layoutMode === 'full'
                  ? 'bg-purple-500 text-white'
                  : 'text-slate-300 hover:bg-slate-700'
              }`}
              onClick={() => onLayoutModeChange('full')}
            >
              Full
            </button>
            <button
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                layoutMode === 'file-centered'
                  ? 'bg-purple-500 text-white'
                  : 'text-slate-300 hover:bg-slate-700'
              }`}
              onClick={() => onLayoutModeChange('file-centered')}
            >
              File-Centered
            </button>
            <button
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                layoutMode === 'function-centered'
                  ? 'bg-purple-500 text-white'
                  : 'text-slate-300 hover:bg-slate-700'
              }`}
              onClick={() => onLayoutModeChange('function-centered')}
            >
              Function-Centered
            </button>
          </div>
        </div>

        {/* File Selector (only shown in file-centered mode) */}
        {layoutMode === 'file-centered' && (
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <span className="text-sm font-medium text-slate-300">Focus File:</span>
            <select
              className="flex-1 px-3 py-2 border border-slate-600 rounded-lg text-sm bg-slate-900 text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={selectedFile || ''}
              onChange={(e) => onFileSelect(e.target.value || null)}
            >
              <option value="">Select a file...</option>
              {availableFiles.map((file) => (
                <option key={file} value={file}>
                  {file}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Function Selector (only shown in function-centered mode) */}
        {layoutMode === 'function-centered' && (
          <div className="flex items-center gap-2 flex-1 min-w-[250px]">
            <span className="text-sm font-medium text-slate-300">Focus Function:</span>
            <select
              className="flex-1 px-3 py-2 border border-slate-600 rounded-lg text-sm bg-slate-900 text-slate-200 focus:outline-none focus:ring-2 focus:ring-green-500"
              value={selectedFunction || ''}
              onChange={(e) => onFunctionSelect(e.target.value || null)}
            >
              <option value="">Select a function...</option>
              {availableFunctions.map((func) => (
                <option key={func.id} value={func.id}>
                  {func.name} ({func.filePath.split('/').pop()})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Auto Arrange Button */}
        <button
          onClick={onAutoArrange}
          className="px-4 py-2 bg-indigo-500 text-white text-sm font-medium rounded-lg hover:bg-indigo-600 transition-colors flex items-center gap-2"
          title="Re-arrange nodes using layout algorithm"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          Auto Arrange
        </button>

        {/* Reset Button */}
        <button
          onClick={onReset}
          className="ml-auto px-4 py-2 bg-slate-700 text-white text-sm font-medium rounded-lg hover:bg-slate-600 transition-colors"
        >
          Reset
        </button>
      </div>
    </div>
  );
};

