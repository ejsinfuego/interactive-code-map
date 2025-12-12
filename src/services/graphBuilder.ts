import type { GraphData, GraphNode } from '../types/graph';
import type { Node, Edge } from 'reactflow';

export class GraphBuilder {
  /**
   * Convert our GraphData format to React Flow format
   */
  static toReactFlowFormat(graphData: GraphData): {
    nodes: Node[];
    edges: Edge[];
  } {
    const nodes: Node[] = graphData.nodes.map((node, index) => ({
      id: node.id,
      type: node.type === 'file' ? 'fileNode' : 'functionNode',
      data: {
        label: node.label,
        ...node.data,
      },
      position: node.position || this.calculatePosition(index, graphData.nodes.length),
    }));

    const edges: Edge[] = graphData.edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: edge.type === 'import' ? 'default' : 'step',
      label: edge.label,
      animated: edge.type === 'call',
      style: {
        stroke: edge.type === 'import' ? '#60a5fa' : '#4ade80',
        strokeWidth: 2,
      },
      labelStyle: {
        fill: '#94a3b8',
        fontWeight: 500,
        fontSize: 12,
      },
      labelBgStyle: {
        fill: '#1e293b',
        fillOpacity: 0.8,
      },
    }));

    return { nodes, edges };
  }

  /**
   * Calculate node positions using a circular layout
   */
  private static calculatePosition(index: number, total: number): { x: number; y: number } {
    const radius = Math.max(300, total * 30);
    const angle = (index / total) * 2 * Math.PI;
    
    return {
      x: Math.cos(angle) * radius + 500,
      y: Math.sin(angle) * radius + 500,
    };
  }

  /**
   * Apply automatic layout using improved force-directed algorithm
   */
  static applyForceLayout(nodes: GraphNode[], edges: GraphData['edges']): GraphNode[] {
    const layoutNodes = nodes.map((node) => ({
      ...node,
      position: node.position || { x: Math.random() * 1000, y: Math.random() * 1000 },
    }));

    // Scale parameters based on graph size
    const nodeCount = layoutNodes.length;
    const iterations = Math.min(150, Math.max(80, nodeCount * 2));
    const optimalDistance = 250; // Ideal distance between connected nodes
    const repulsionStrength = 100000;
    const attractionStrength = 0.5;
    const centerForce = 0.02;

    // Build edge lookup for faster access
    const edgeMap = new Map<string, Set<string>>();
    edges.forEach((edge) => {
      if (!edgeMap.has(edge.source)) {
        edgeMap.set(edge.source, new Set());
      }
      edgeMap.get(edge.source)!.add(edge.target);
    });

    for (let iter = 0; iter < iterations; iter++) {
      const forces = new Map<string, { x: number; y: number }>();
      
      // Cooling factor - reduce movement over time for stability
      const cooling = 1 - (iter / iterations) * 0.5;

      // Initialize forces
      layoutNodes.forEach((node) => {
        forces.set(node.id, { x: 0, y: 0 });
      });

      // Repulsion between all nodes (stronger for closer nodes)
      for (let i = 0; i < layoutNodes.length; i++) {
        for (let j = i + 1; j < layoutNodes.length; j++) {
          const node1 = layoutNodes[i];
          const node2 = layoutNodes[j];

          if (!node1.position || !node2.position) continue;

          const dx = node2.position.x - node1.position.x;
          const dy = node2.position.y - node1.position.y;
          const distance = Math.max(Math.sqrt(dx * dx + dy * dy), 1);

          // Stronger repulsion when nodes are close
          const force = repulsionStrength / (distance * distance);
          const fx = (dx / distance) * force;
          const fy = (dy / distance) * force;

          const force1 = forces.get(node1.id)!;
          const force2 = forces.get(node2.id)!;

          force1.x -= fx;
          force1.y -= fy;
          force2.x += fx;
          force2.y += fy;
        }
      }

      // Attraction along edges (spring-like, pull towards optimal distance)
      edges.forEach((edge) => {
        const sourceNode = layoutNodes.find((n) => n.id === edge.source);
        const targetNode = layoutNodes.find((n) => n.id === edge.target);

        if (!sourceNode?.position || !targetNode?.position) return;

        const dx = targetNode.position.x - sourceNode.position.x;
        const dy = targetNode.position.y - sourceNode.position.y;
        const distance = Math.max(Math.sqrt(dx * dx + dy * dy), 1);

        // Spring force: pull together if too far, push apart if too close
        const displacement = distance - optimalDistance;
        const force = displacement * attractionStrength;
        const fx = (dx / distance) * force;
        const fy = (dy / distance) * force;

        const sourceForce = forces.get(sourceNode.id)!;
        const targetForce = forces.get(targetNode.id)!;

        sourceForce.x += fx;
        sourceForce.y += fy;
        targetForce.x -= fx;
        targetForce.y -= fy;
      });

      // Center force (weaker as simulation progresses)
      const centerX = 500;
      const centerY = 500;
      const currentCenterForce = centerForce * cooling;

      layoutNodes.forEach((node) => {
        if (!node.position) return;

        const dx = centerX - node.position.x;
        const dy = centerY - node.position.y;

        const force = forces.get(node.id)!;
        force.x += dx * currentCenterForce;
        force.y += dy * currentCenterForce;
      });

      // Apply forces with cooling and velocity damping
      const damping = 0.9;
      layoutNodes.forEach((node) => {
        if (!node.position) return;

        const force = forces.get(node.id)!;
        const velocityScale = cooling * damping;
        
        node.position.x += force.x * velocityScale;
        node.position.y += force.y * velocityScale;
      });
    }

    return layoutNodes;
  }

  /**
   * Apply improved hierarchical layout (for file dependencies)
   */
  static applyHierarchicalLayout(nodes: GraphNode[], edges: GraphData['edges']): GraphNode[] {
    // Calculate depth for each node using topological sort
    const depths = new Map<string, number>();
    const inDegree = new Map<string, number>();

    nodes.forEach((node) => {
      inDegree.set(node.id, 0);
    });

    edges.forEach((edge) => {
      inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
    });

    // Topological sort to determine levels
    const queue: string[] = [];
    nodes.forEach((node) => {
      if (inDegree.get(node.id) === 0) {
        queue.push(node.id);
        depths.set(node.id, 0);
      }
    });

    const adjacency = new Map<string, string[]>();
    edges.forEach((edge) => {
      if (!adjacency.has(edge.source)) {
        adjacency.set(edge.source, []);
      }
      adjacency.get(edge.source)!.push(edge.target);
    });

    let maxDepth = 0;
    while (queue.length > 0) {
      const nodeId = queue.shift()!;
      const currentDepth = depths.get(nodeId) || 0;
      maxDepth = Math.max(maxDepth, currentDepth);

      const neighbors = adjacency.get(nodeId) || [];
      neighbors.forEach((neighbor) => {
        const degree = inDegree.get(neighbor)! - 1;
        inDegree.set(neighbor, degree);

        if (degree === 0) {
          queue.push(neighbor);
          depths.set(neighbor, currentDepth + 1);
        }
      });
    }

    // Handle nodes not in DAG (cycles or isolated)
    nodes.forEach((node) => {
      if (!depths.has(node.id)) {
        depths.set(node.id, maxDepth + 1);
      }
    });

    // Group nodes by depth level
    const levelGroups = new Map<number, string[]>();
    depths.forEach((depth, nodeId) => {
      if (!levelGroups.has(depth)) {
        levelGroups.set(depth, []);
      }
      levelGroups.get(depth)!.push(nodeId);
    });

    // Calculate dynamic spacing based on number of nodes
    const verticalSpacing = 250; // Space between levels
    const minHorizontalSpacing = 300; // Minimum space between nodes horizontally

    const layoutNodes = nodes.map((node) => {
      const depth = depths.get(node.id) || 0;
      const levelNodes = levelGroups.get(depth) || [];
      const indexInLevel = levelNodes.indexOf(node.id);
      const nodesInLevel = levelNodes.length;

      // Calculate horizontal spacing based on number of nodes in level
      const horizontalSpacing = Math.max(minHorizontalSpacing, 1200 / Math.max(nodesInLevel, 1));
      
      // Center the level
      const y = depth * verticalSpacing + 100;
      const levelWidth = nodesInLevel * horizontalSpacing;
      const x = indexInLevel * horizontalSpacing - levelWidth / 2 + 600;

      return {
        ...node,
        position: { x, y },
      };
    });

    // Apply a small force-directed adjustment within each level to reduce edge crossings
    const iterations = 20;
    for (let iter = 0; iter < iterations; iter++) {
      const adjustments = new Map<string, number>();

      edges.forEach((edge) => {
        const sourceNode = layoutNodes.find((n) => n.id === edge.source);
        const targetNode = layoutNodes.find((n) => n.id === edge.target);

        if (!sourceNode?.position || !targetNode?.position) return;
        
        // Only adjust horizontally if on different levels
        if (Math.abs(sourceNode.position.y - targetNode.position.y) > verticalSpacing / 2) {
          const dx = targetNode.position.x - sourceNode.position.x;
          const adjustment = dx * 0.05; // Small horizontal adjustment

          adjustments.set(sourceNode.id, (adjustments.get(sourceNode.id) || 0) + adjustment);
          adjustments.set(targetNode.id, (adjustments.get(targetNode.id) || 0) - adjustment);
        }
      });

      // Apply adjustments
      layoutNodes.forEach((node) => {
        if (node.position && adjustments.has(node.id)) {
          node.position.x += adjustments.get(node.id)!;
        }
      });
    }

    return layoutNodes;
  }
}

