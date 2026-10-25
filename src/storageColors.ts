import type { DiskNode } from "./utils";

// Hash full branch paths so sorting, filtering and focusing never reassign colors.
export function buildStorageColors(root: DiskNode): Map<string, string> {
  let colors = new Map<string, string>();
  function walk(node: DiskNode, hue: number, depth: number) {
    colors.set(node.path, `hsl(${hue} 48% ${Math.max(36, 64 - depth * 4)}%)`);
    for (let child of node.children) walk(child, hue, depth + 1);
  }
  for (let branch of root.children) {
    let hash = 0;
    for (let character of branch.path)
      hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
    let palette = [220, 160, 35, 280, 340, 190, 85, 15];
    let hue = palette[((hash ^ (hash >>> 16)) >>> 0) % palette.length];
    walk(branch, hue, 0);
  }
  return colors;
}

export function formatElapsed(milliseconds: number): string {
  let seconds = Math.max(0, Math.round(milliseconds / 1000));
  if (seconds < 60) return `${seconds}s`;
  let minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
