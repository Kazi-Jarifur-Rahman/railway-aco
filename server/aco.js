// server/aco.js
import fs from "fs";

// Simple Ant Colony Optimization mock
export function runACO(start, end) {
  const graph = JSON.parse(fs.readFileSync("./data/graph.json", "utf8"));

  // Build adjacency map
  const adjacency = {};
  graph.routes.forEach(([a, b]) => {
    adjacency[a] = adjacency[a] || [];
    adjacency[a].push(b);
  });

  // Mock pheromone-based path search (for now just BFS-like)
  const queue = [[start, [start]]];
  const visited = new Set();

  while (queue.length > 0) {
    const [node, path] = queue.shift();
    if (node === end) return path;
    visited.add(node);
    (adjacency[node] || []).forEach((next) => {
      if (!visited.has(next)) queue.push([next, [...path, next]]);
    });
  }

  return null;
}
