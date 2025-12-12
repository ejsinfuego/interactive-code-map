import { useCallback, useEffect } from 'react';
import ReactFlow, {
  Controls,
  Background,
  BackgroundVariant,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Panel,
} from 'reactflow';
import type { Node, Edge, Connection } from 'reactflow';
import 'reactflow/dist/style.css';

import { FileNode } from './FileNode';
import { FunctionNode } from './FunctionNode';

interface GraphCanvasProps {
  nodes: Node[];
  edges: Edge[];
  onNodeClick?: (node: Node) => void;
}

const nodeTypes = {
  fileNode: FileNode,
  functionNode: FunctionNode,
};

export const GraphCanvas: React.FC<GraphCanvasProps> = ({
  nodes: initialNodes,
  edges: initialEdges,
  onNodeClick,
}) => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Update nodes and edges when props change
  useEffect(() => {
    setNodes(initialNodes);
  }, [initialNodes, setNodes]);

  useEffect(() => {
    setEdges(initialEdges);
  }, [initialEdges, setEdges]);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const handleNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      if (onNodeClick) {
        onNodeClick(node);
      }
    },
    [onNodeClick]
  );

  const nodeColor = useCallback((node: Node) => {
    if (node.type === 'fileNode') return '#60a5fa';
    return '#4ade80';
  }, []);

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={handleNodeClick}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-left"
        className="bg-slate-900"
      >
        <Controls />
        <MiniMap 
          nodeColor={nodeColor} 
          zoomable 
          pannable 
          className="bg-slate-800"
          maskColor="rgb(15, 23, 42, 0.8)"
          style={{ backgroundColor: '#1e293b' }}
        />
        <Background variant={BackgroundVariant.Dots} gap={12} size={1} color="#475569" />
        
        <Panel position="top-right" className="bg-slate-800 p-4 rounded-lg shadow-lg border border-slate-600">
          <div className="space-y-2 text-sm">
            <h3 className="font-semibold text-slate-200">Legend</h3>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded border-2 border-blue-500 bg-slate-700"></div>
              <span className="text-slate-300">File</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded border-2 border-green-500 bg-slate-700"></div>
              <span className="text-slate-300">Function</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-0.5 bg-blue-500"></div>
              <span className="text-slate-300">Import</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-0.5 bg-green-500"></div>
              <span className="text-slate-300">Call</span>
            </div>
          </div>
        </Panel>

        {nodes.length === 0 && (
          <Panel position="top-center" className="bg-slate-800 p-6 rounded-lg shadow-lg border border-slate-600">
            <p className="text-slate-400 text-center">
              No graph data available. Upload files to get started.
            </p>
          </Panel>
        )}
      </ReactFlow>
    </div>
  );
};

