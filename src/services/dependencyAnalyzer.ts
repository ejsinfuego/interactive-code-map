import type { ParsedFile, GraphData, GraphNode, GraphEdge } from '../types/graph';

export class DependencyAnalyzer {
  private parsedFiles: ParsedFile[];
  private fileMap: Map<string, ParsedFile>;

  constructor(parsedFiles: ParsedFile[]) {
    this.parsedFiles = parsedFiles;
    this.fileMap = new Map(parsedFiles.map((f) => [f.path, f]));
  }

  /**
   * Resolves import path to actual file path
   */
  private resolveImportPath(importSource: string, currentFilePath: string): string | null {
    // Handle relative imports
    if (importSource.startsWith('./') || importSource.startsWith('../')) {
      const currentDir = currentFilePath.split('/').slice(0, -1).join('/');
      const parts = currentDir.split('/');
      const importParts = importSource.split('/');

      for (const part of importParts) {
        if (part === '..') {
          parts.pop();
        } else if (part === '.') {
          continue;
        } else {
          parts.push(part);
        }
      }

      const resolvedPath = parts.join('/');

      // Try different extensions
      const extensions = ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx', '/index.js', '/index.jsx'];
      for (const ext of extensions) {
        const fullPath = resolvedPath + ext;
        if (this.fileMap.has(fullPath)) {
          return fullPath;
        }
      }
    }

    // For non-relative imports, try to find by filename
    const fileName = importSource.split('/').pop() || importSource;
    for (const [path] of this.fileMap) {
      if (path.endsWith(`/${fileName}.ts`) || path.endsWith(`/${fileName}.tsx`) || 
          path.endsWith(`/${fileName}.js`) || path.endsWith(`/${fileName}.jsx`)) {
        return path;
      }
    }

    return null;
  }

  /**
   * Build file-level dependency graph
   */
  buildFileDependencyGraph(): GraphData {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    const edgeSet = new Set<string>();

    // Create nodes for each file
    this.parsedFiles.forEach((file) => {
      nodes.push({
        id: file.path,
        type: 'file',
        label: file.path.split('/').pop() || file.path,
        path: file.path,
        data: {
          lineCount: file.lineCount,
          importCount: file.imports.length,
          exportCount: file.exports.length,
        },
      });
    });

    // Create edges for imports
    this.parsedFiles.forEach((file) => {
      file.imports.forEach((imp) => {
        const targetPath = this.resolveImportPath(imp.source, file.path);
        if (targetPath && this.fileMap.has(targetPath)) {
          const edgeId = `${file.path}->${targetPath}`;
          if (!edgeSet.has(edgeId)) {
            edges.push({
              id: edgeId,
              source: file.path,
              target: targetPath,
              type: 'import',
              label: imp.specifiers.join(', '),
            });
            edgeSet.add(edgeId);
          }
        }
      });
    });

    return { nodes, edges };
  }

  /**
   * Build function-level call graph
   */
  buildFunctionCallGraph(): GraphData {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    const edgeSet = new Set<string>();
    const functionMap = new Map<string, { filePath: string; functionName: string }>();

    // Create nodes for each function
    this.parsedFiles.forEach((file) => {
      file.functions.forEach((func) => {
        const nodeId = `${file.path}::${func.name}`;
        nodes.push({
          id: nodeId,
          type: 'function',
          label: func.name,
          data: {
            functionName: func.name,
            filePath: file.path,
            lineCount: func.lineEnd - func.lineStart,
          },
        });
        functionMap.set(func.name, { filePath: file.path, functionName: func.name });
      });
    });

    // Create edges for function calls
    this.parsedFiles.forEach((file) => {
      file.functions.forEach((func) => {
        const sourceId = `${file.path}::${func.name}`;

        func.calls.forEach((calledFunc) => {
          // Try to find the called function
          // First, look in the same file
          const sameFileFunc = file.functions.find((f) => f.name === calledFunc);
          if (sameFileFunc) {
            const targetId = `${file.path}::${calledFunc}`;
            const edgeId = `${sourceId}->${targetId}`;
            if (!edgeSet.has(edgeId) && sourceId !== targetId) {
              edges.push({
                id: edgeId,
                source: sourceId,
                target: targetId,
                type: 'call',
              });
              edgeSet.add(edgeId);
            }
          } else {
            // Look in imported files
            file.imports.forEach((imp) => {
              const targetPath = this.resolveImportPath(imp.source, file.path);
              if (targetPath) {
                const targetFile = this.fileMap.get(targetPath);
                if (targetFile) {
                  const targetFunc = targetFile.functions.find((f) => f.name === calledFunc);
                  if (targetFunc) {
                    const targetId = `${targetPath}::${calledFunc}`;
                    const edgeId = `${sourceId}->${targetId}`;
                    if (!edgeSet.has(edgeId)) {
                      edges.push({
                        id: edgeId,
                        source: sourceId,
                        target: targetId,
                        type: 'call',
                      });
                      edgeSet.add(edgeId);
                    }
                  }
                }
              }
            });
          }
        });
      });
    });

    return { nodes, edges };
  }

  /**
   * Get file-centered graph (only show connections for a specific file)
   */
  getFileCenteredGraph(filePath: string, viewMode: 'file' | 'function'): GraphData {
    if (viewMode === 'file') {
      const fullGraph = this.buildFileDependencyGraph();
      const connectedNodes = new Set<string>([filePath]);

      // Add all files that this file imports
      fullGraph.edges
        .filter((e) => e.source === filePath)
        .forEach((e) => connectedNodes.add(e.target));

      // Add all files that import this file
      fullGraph.edges
        .filter((e) => e.target === filePath)
        .forEach((e) => connectedNodes.add(e.source));

      return {
        nodes: fullGraph.nodes.filter((n) => connectedNodes.has(n.id)),
        edges: fullGraph.edges.filter(
          (e) => connectedNodes.has(e.source) && connectedNodes.has(e.target)
        ),
      };
    } else {
      // Function view - show functions in the file and their connections
      const fullGraph = this.buildFunctionCallGraph();
      const connectedNodes = new Set<string>();

      // Add all functions in this file
      fullGraph.nodes
        .filter((n) => n.data.filePath === filePath)
        .forEach((n) => connectedNodes.add(n.id));

      // Add functions that are called by functions in this file
      fullGraph.edges
        .filter((e) => {
          const sourceNode = fullGraph.nodes.find((n) => n.id === e.source);
          return sourceNode?.data.filePath === filePath;
        })
        .forEach((e) => {
          connectedNodes.add(e.source);
          connectedNodes.add(e.target);
        });

      // Add functions that call functions in this file
      fullGraph.edges
        .filter((e) => {
          const targetNode = fullGraph.nodes.find((n) => n.id === e.target);
          return targetNode?.data.filePath === filePath;
        })
        .forEach((e) => {
          connectedNodes.add(e.source);
          connectedNodes.add(e.target);
        });

      return {
        nodes: fullGraph.nodes.filter((n) => connectedNodes.has(n.id)),
        edges: fullGraph.edges.filter(
          (e) => connectedNodes.has(e.source) && connectedNodes.has(e.target)
        ),
      };
    }
  }

  /**
   * Get function-centered graph (show all files/functions that use a specific function)
   */
  getFunctionCenteredGraph(functionId: string): GraphData {
    const fullGraph = this.buildFunctionCallGraph();
    const connectedNodes = new Set<string>([functionId]);

    // Add all functions that THIS function calls
    fullGraph.edges
      .filter((e) => e.source === functionId)
      .forEach((e) => connectedNodes.add(e.target));

    // Add all functions that CALL this function (most important for "who uses this")
    fullGraph.edges
      .filter((e) => e.target === functionId)
      .forEach((e) => connectedNodes.add(e.source));

    return {
      nodes: fullGraph.nodes.filter((n) => connectedNodes.has(n.id)),
      edges: fullGraph.edges.filter(
        (e) => connectedNodes.has(e.source) && connectedNodes.has(e.target)
      ),
    };
  }

  /**
   * Get all available functions across all files
   */
  getAllFunctions(): Array<{ id: string; name: string; filePath: string }> {
    const functions: Array<{ id: string; name: string; filePath: string }> = [];
    
    this.parsedFiles.forEach((file) => {
      file.functions.forEach((func) => {
        functions.push({
          id: `${file.path}::${func.name}`,
          name: func.name,
          filePath: file.path,
        });
      });
    });

    return functions.sort((a, b) => a.name.localeCompare(b.name));
  }
}

