import { useState, useCallback, useMemo } from 'react';
import { FileUploader } from './components/FileUploader';
import { GraphCanvas } from './components/GraphCanvas';
import { ViewControls } from './components/ViewControls';
import { CodeParser } from './services/codeParser';
import { DependencyAnalyzer } from './services/dependencyAnalyzer';
import { GraphBuilder } from './services/graphBuilder';
import type { FileData, ViewMode, LayoutMode, ParsedFile } from './types/graph';
import type { Node } from 'reactflow';

function App() {
  const [files, setFiles] = useState<FileData[]>([]);
  const [parsedFiles, setParsedFiles] = useState<ParsedFile[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('file');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('full');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [selectedFunction, setSelectedFunction] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedNodeDetails, setSelectedNodeDetails] = useState<Node | null>(null);
  const [selectedNodeSourceCode, setSelectedNodeSourceCode] = useState<string | null>(null);
  const [layoutTrigger, setLayoutTrigger] = useState(0);

  const handleFilesLoaded = useCallback(async (loadedFiles: FileData[]) => {
    setIsAnalyzing(true);
    setError(null);

    try {
      // Parse all files
      const parsed = CodeParser.parseFiles(loadedFiles);
      setFiles(loadedFiles);
      setParsedFiles(parsed);
    } catch (err) {
      setError('Failed to analyze files. Please try again.');
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const graphData = useMemo(() => {
    if (parsedFiles.length === 0) {
      return { nodes: [], edges: [] };
    }

    const analyzer = new DependencyAnalyzer(parsedFiles);

    try {
      if (layoutMode === 'function-centered' && selectedFunction) {
        const centeredGraph = analyzer.getFunctionCenteredGraph(selectedFunction);
        const layoutNodes = GraphBuilder.applyForceLayout(centeredGraph.nodes, centeredGraph.edges);
        return GraphBuilder.toReactFlowFormat({ nodes: layoutNodes, edges: centeredGraph.edges });
      } else if (layoutMode === 'file-centered' && selectedFile) {
        const centeredGraph = analyzer.getFileCenteredGraph(selectedFile, viewMode);
        const layoutNodes =
          viewMode === 'file'
            ? GraphBuilder.applyHierarchicalLayout(centeredGraph.nodes, centeredGraph.edges)
            : GraphBuilder.applyForceLayout(centeredGraph.nodes, centeredGraph.edges);
        return GraphBuilder.toReactFlowFormat({ nodes: layoutNodes, edges: centeredGraph.edges });
      } else {
        const fullGraph =
          viewMode === 'file'
            ? analyzer.buildFileDependencyGraph()
            : analyzer.buildFunctionCallGraph();

        const layoutNodes =
          viewMode === 'file'
            ? GraphBuilder.applyHierarchicalLayout(fullGraph.nodes, fullGraph.edges)
            : GraphBuilder.applyForceLayout(fullGraph.nodes, fullGraph.edges);

        return GraphBuilder.toReactFlowFormat({ nodes: layoutNodes, edges: fullGraph.edges });
      }
    } catch (err) {
      console.error('Error building graph:', err);
      setError('Failed to build graph visualization.');
      return { nodes: [], edges: [] };
    }
  }, [parsedFiles, viewMode, layoutMode, selectedFile, selectedFunction, layoutTrigger]);

  const availableFiles = useMemo(() => {
    return parsedFiles.map((f) => f.path);
  }, [parsedFiles]);

  const availableFunctions = useMemo(() => {
    if (parsedFiles.length === 0) return [];
    const analyzer = new DependencyAnalyzer(parsedFiles);
    return analyzer.getAllFunctions();
  }, [parsedFiles]);

  const handleReset = useCallback(() => {
    setFiles([]);
    setParsedFiles([]);
    setViewMode('file');
    setLayoutMode('full');
    setSelectedFile(null);
    setSelectedFunction(null);
    setError(null);
    setSelectedNodeDetails(null);
    setSelectedNodeSourceCode(null);
  }, []);

  const handleNodeClick = useCallback((node: Node) => {
    setSelectedNodeDetails(node);
    
    // Find and set the source code for this node
    let filePath: string | undefined;
    
    if (node.type === 'fileNode') {
      filePath = node.id; // For file nodes, id is the file path
    } else if (node.type === 'functionNode' && node.data.filePath) {
      filePath = node.data.filePath; // For function nodes, get the file path from data
    }
    
    if (filePath) {
      const file = files.find((f) => f.path === filePath);
      if (file) {
        setSelectedNodeSourceCode(file.content);
        
        // Auto-scroll to function location after a brief delay
        if (node.type === 'functionNode' && node.data.functionName) {
          setTimeout(() => {
            const element = document.getElementById(`line-highlight`);
            if (element) {
              element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }, 100);
        }
      } else {
        setSelectedNodeSourceCode(null);
      }
    } else {
      setSelectedNodeSourceCode(null);
    }
  }, [files]);

  const handleFunctionClick = useCallback((functionId: string) => {
    // Switch to function-centered mode and select this function
    setLayoutMode('function-centered');
    setSelectedFunction(functionId);
    setSelectedNodeDetails(null);
    setSelectedNodeSourceCode(null);
  }, []);

  const handleFileSelect = useCallback((file: string | null) => {
    setSelectedFile(file);
  }, []);

  const handleFunctionSelect = useCallback((functionId: string | null) => {
    setSelectedFunction(functionId);
  }, []);

  const handleAutoArrange = useCallback(() => {
    // Trigger re-layout by incrementing the layout trigger
    setLayoutTrigger((prev) => prev + 1);
  }, []);

  return (
    <div className="h-screen flex flex-col bg-slate-900">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-800 to-slate-700 text-white shadow-lg border-b border-slate-600">
        <div className="max-w-7xl mx-auto px-6 py-2 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Interactive Code Map</h1>
            <p className="text-slate-300 text-sm mt-1">
              Visualize file dependencies and function relationships
            </p>
          </div>
      
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {parsedFiles.length === 0 ? (
          <div className="flex-1 overflow-y-auto p-8 relative">
            {/* Animated Background Pattern */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              {/* Gradient Orbs */}
              <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
              <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
              <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-green-500/5 rounded-full blur-3xl"></div>
              
              {/* Grid Pattern */}
              <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <circle cx="1" cy="1" r="1" fill="rgba(148, 163, 184, 0.1)" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
              </svg>
            </div>

            {/* Content */}
            <div className="relative z-10">
            {isAnalyzing ? (
              <div className="flex items-center justify-center min-h-full">
                <div className="text-center">
                  <div className="animate-spin w-16 h-16 border-4 border-blue-400 border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-slate-300 text-lg">Analyzing codebase...</p>
                </div>
              </div>
            ) : (
              <div className="w-full max-w-6xl mx-auto py-12">
                {/* Hero Section */}
                <div className="text-center mb-12">
                  <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl mb-6 shadow-lg">
                    <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                      />
                    </svg>
                  </div>
                  <h1 className="text-5xl font-bold text-slate-100 mb-4">
                    Visualize Your Codebase
                  </h1>
                  <p className="text-xl text-slate-400 max-w-2xl mx-auto">
                    Transform your JavaScript/TypeScript projects into interactive node maps. 
                    Understand dependencies, explore functions, and never get lost in your code again.
                  </p>
                </div>

                {/* Features Grid */}
                <div className="grid md:grid-cols-3 gap-6 mb-12">
                  <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 hover:border-blue-500 transition-all">
                    <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center mb-4">
                      <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-200 mb-2">File Dependencies</h3>
                    <p className="text-slate-400 text-sm">
                      See which files import each other at a glance. Understand your module structure instantly.
                    </p>
                  </div>

                  <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 hover:border-green-500 transition-all">
                    <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center mb-4">
                      <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                        />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-200 mb-2">Function Calls</h3>
                    <p className="text-slate-400 text-sm">
                      Drill down into function relationships. Find who calls what and trace execution paths.
                    </p>
                  </div>

                  <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 hover:border-purple-500 transition-all">
                    <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center mb-4">
                      <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-200 mb-2">Source Preview</h3>
                    <p className="text-slate-400 text-sm">
                      Click any node to view its source code with syntax highlighting and line numbers.
                    </p>
                  </div>
                </div>

                {/* Upload Section */}
                <FileUploader onFilesLoaded={handleFilesLoaded} />

                {/* Quick Features */}
                <div className="mt-8 flex flex-wrap justify-center gap-4 text-sm text-slate-400">
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span>No signup required</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span>100% browser-based</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span>Your code stays private</span>
                  </div>
                </div>
              </div>
            )}
            </div>
          </div>
        ) : (
          <>
            {/* Controls */}
            <ViewControls
              viewMode={viewMode}
              layoutMode={layoutMode}
              onViewModeChange={setViewMode}
              onLayoutModeChange={setLayoutMode}
              selectedFile={selectedFile}
              availableFiles={availableFiles}
              onFileSelect={handleFileSelect}
              selectedFunction={selectedFunction}
              availableFunctions={availableFunctions}
              onFunctionSelect={handleFunctionSelect}
              onReset={handleReset}
              onAutoArrange={handleAutoArrange}
            />

            {/* Error Display */}
            {error && (
              <div className="bg-red-900/20 border-l-4 border-red-500 p-4 mx-4 mt-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg
                      className="h-5 w-5 text-red-400"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-300">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Graph View */}
            <div className="flex-1 relative">
              {isAnalyzing ? (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900 bg-opacity-75 z-10">
                  <div className="text-center">
                    <div className="animate-spin w-12 h-12 border-4 border-blue-400 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-slate-300">Updating graph...</p>
                  </div>
                </div>
              ) : null}
              <GraphCanvas
                nodes={graphData.nodes}
                edges={graphData.edges}
                onNodeClick={handleNodeClick}
              />
            </div>

            {/* Node Details Drawer */}
            {selectedNodeDetails && (
              <div className="absolute top-0 right-0 h-full w-96 bg-slate-800 shadow-2xl border-l border-slate-600 z-10 flex flex-col">
                <div className="flex items-start justify-between p-4 border-b border-slate-700">
                  <div>
                    <h3 className="font-semibold text-slate-200 text-lg">Node Details</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {selectedNodeDetails.type === 'fileNode' ? 'File' : 'Function'}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedNodeDetails(null);
                      setSelectedNodeSourceCode(null);
                    }}
                    className="text-slate-400 hover:text-slate-200"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {/* Node Info */}
                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="font-medium text-slate-400">Name:</span>
                      <p className="text-slate-200 mt-1 font-mono">{selectedNodeDetails.data.label}</p>
                    </div>
                    {selectedNodeDetails.data.filePath && (
                      <div>
                        <span className="font-medium text-slate-400">File:</span>
                        <p className="text-slate-200 mt-1 text-xs break-all font-mono">
                          {selectedNodeDetails.data.filePath}
                        </p>
                      </div>
                    )}
                    {selectedNodeDetails.data.lineCount !== undefined && (
                      <div>
                        <span className="font-medium text-slate-400">Lines:</span>
                        <p className="text-slate-200 mt-1">{selectedNodeDetails.data.lineCount}</p>
                      </div>
                    )}
                    {selectedNodeDetails.data.importCount !== undefined && (
                      <div>
                        <span className="font-medium text-slate-400">Imports:</span>
                        <p className="text-slate-200 mt-1">{selectedNodeDetails.data.importCount}</p>
                      </div>
                    )}
                    {selectedNodeDetails.data.exportCount !== undefined && (
                      <div>
                        <span className="font-medium text-slate-400">Exports:</span>
                        <p className="text-slate-200 mt-1">{selectedNodeDetails.data.exportCount}</p>
                      </div>
                    )}
                  </div>

                  {/* Functions in File (for file nodes) */}
                  {selectedNodeDetails.type === 'fileNode' && (() => {
                    const filePath = selectedNodeDetails.id;
                    const parsedFile = parsedFiles.find((f) => f.path === filePath);
                    if (parsedFile && parsedFile.functions.length > 0) {
                      return (
                        <div className="pt-4 border-t border-slate-700">
                          <h4 className="font-medium text-slate-300 mb-3 flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 6h16M4 12h16M4 18h16"
                              />
                            </svg>
                            Functions ({parsedFile.functions.length})
                          </h4>
                          <div className="space-y-2">
                            {parsedFile.functions.map((func) => {
                              const functionId = `${filePath}::${func.name}`;
                              return (
                                <button
                                  key={functionId}
                                  onClick={() => handleFunctionClick(functionId)}
                                  className="w-full text-left p-3 bg-slate-900 hover:bg-slate-700 rounded-lg border border-slate-700 hover:border-green-500 transition-all group"
                                >
                                  <div className="flex items-center gap-2">
                                    <svg
                                      className="w-4 h-4 text-green-400 flex-shrink-0"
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
                                    <span className="font-mono text-sm text-slate-200 group-hover:text-green-400 transition-colors">
                                      {func.name}()
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-400 mt-1 ml-6">
                                    Lines {func.lineStart}-{func.lineEnd}
                                    {func.calls.length > 0 && (
                                      <span className="ml-2">• Calls: {func.calls.length}</span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* Source Code */}
                  {selectedNodeSourceCode && (() => {
                    const lines = selectedNodeSourceCode.split('\n');
                    let highlightStart = -1;
                    let highlightEnd = -1;

                    // Get highlight range for function nodes
                    if (selectedNodeDetails.type === 'functionNode' && selectedNodeDetails.data.functionName) {
                      const filePath = selectedNodeDetails.data.filePath;
                      const parsedFile = parsedFiles.find((f) => f.path === filePath);
                      if (parsedFile) {
                        const func = parsedFile.functions.find(
                          (f) => f.name === selectedNodeDetails.data.functionName
                        );
                        if (func) {
                          highlightStart = func.lineStart;
                          highlightEnd = func.lineEnd;
                        }
                      }
                    }

                    return (
                      <div className="pt-4 border-t border-slate-700">
                        <h4 className="font-medium text-slate-300 mb-2 flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                            />
                          </svg>
                          Source Code
                          {highlightStart > 0 && (
                            <span className="text-xs text-slate-500">
                              (lines {highlightStart}-{highlightEnd})
                            </span>
                          )}
                        </h4>
                        <div className="bg-slate-900 rounded-lg overflow-hidden border border-slate-700">
                          <div className="overflow-x-auto overflow-y-auto max-h-96">
                            <table className="w-full text-xs font-mono">
                              <tbody>
                                {lines.map((line, idx) => {
                                  const lineNum = idx + 1;
                                  const isHighlighted = lineNum >= highlightStart && lineNum <= highlightEnd;
                                  return (
                                    <tr
                                      key={idx}
                                      id={isHighlighted && lineNum === highlightStart ? 'line-highlight' : undefined}
                                      className={isHighlighted ? 'bg-blue-500/20' : ''}
                                    >
                                      <td className="text-slate-500 text-right pr-3 pl-3 py-0.5 select-none border-r border-slate-700 sticky left-0 bg-slate-900">
                                        {lineNum}
                                      </td>
                                      <td className={`pl-3 pr-3 py-0.5 ${isHighlighted ? 'text-slate-100' : 'text-slate-300'}`}>
                                        <pre className="inline">{line || ' '}</pre>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      {parsedFiles.length > 0 && (
        <footer className="bg-slate-800 border-t border-slate-700 px-6 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between text-sm text-slate-300">
            <span>
              {parsedFiles.length} files • {graphData.nodes.length} nodes •{' '}
              {graphData.edges.length} edges
            </span>
            <span className="text-slate-500">
              Zoom and pan to explore • Click nodes for details
            </span>
            <span className="text-slate-400 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                />
              </svg>
              © {new Date().getFullYear()} Created by ej
            </span>
          </div>
        </footer>
      )}
    </div>
  );
}

export default App;
