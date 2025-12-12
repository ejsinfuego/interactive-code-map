export interface GraphNode {
  id: string;
  type: 'file' | 'function';
  label: string;
  path?: string; // for files
  data: {
    lineCount?: number;
    importCount?: number;
    exportCount?: number;
    functionName?: string; // for functions
    filePath?: string; // for functions
  };
  position?: { x: number; y: number };
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: 'import' | 'call' | 'export';
  label?: string;
}

export interface FileData {
  path: string;
  content: string;
  name: string;
}

export interface ParsedFile {
  path: string;
  imports: Array<{
    source: string;
    specifiers: string[];
  }>;
  exports: string[];
  functions: Array<{
    name: string;
    calls: string[];
    lineStart: number;
    lineEnd: number;
  }>;
  lineCount: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export type ViewMode = 'file' | 'function';
export type LayoutMode = 'full' | 'file-centered' | 'function-centered';

