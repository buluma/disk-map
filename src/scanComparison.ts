import type { ScanResult } from "./types";

export type ScanSnapshot = { path: string; options: string; at: number; bytes: number; children: { path: string; bytes: number }[] };
export type SnapshotStore = Record<string, ScanSnapshot>;
export type ScanComparison = { previousAt: number; delta: number; changes: { path: string; delta: number }[] };
export type ComparisonState = { comparison?: ScanComparison; note?: string };

export function parseSnapshots(stored: string | null): SnapshotStore {
  try {
    const value = JSON.parse(stored ?? "{}");
    if (!value || Array.isArray(value) || typeof value !== "object") return {};
    const valid = Object.entries(value).filter((entry): entry is [string, ScanSnapshot] => {
      const s = entry[1] as ScanSnapshot | null;
      return Boolean(s && s.path === entry[0] && typeof s.options === "string" && Number.isFinite(s.at) && s.at > 0 && Number.isFinite(s.bytes) && s.bytes >= 0 && Array.isArray(s.children) && s.children.length <= 200 && s.children.every(c => c && typeof c.path === "string" && Number.isFinite(c.bytes) && c.bytes >= 0));
    });
    return Object.fromEntries(valid.sort((a,b) => b[1].at - a[1].at).slice(0,20));
  } catch { return {}; }
}

export function recordSnapshot(store: SnapshotStore, path: string, result: ScanResult, excludes: string[], depth: number, at: number): { store: SnapshotStore; view: ComparisonState } {
  // Never compare partial coverage or a truncated immediate-child summary.
  if (result.permissionDenied || result.errors || result.root.children.length > 200) {
    const next = { ...store }; delete next[path];
    return { store: next, view: { note: "Comparison unavailable for incomplete scans or folders with more than 200 immediate entries." } };
  }
  const options = JSON.stringify({ excludes: [...new Set(excludes.map(x => x.trim().toLowerCase()).filter(Boolean))].sort(), depth });
  const snapshot: ScanSnapshot = { path, options, at, bytes: result.root.size, children: result.root.children.map(c => ({path:c.path,bytes:c.size})) };
  const previous = store[path];
  const next = parseSnapshots(JSON.stringify({ ...store, [path]: snapshot }));
  if (!previous || previous.options !== options) return { store: next, view: { note: "Baseline saved. Scan this folder again with the same options to see what changed." } };
  const before = new Map(previous.children.map(c => [c.path,c.bytes]));
  const after = new Map(snapshot.children.map(c => [c.path,c.bytes]));
  const changes = [...new Set([...before.keys(),...after.keys()])].map(child => ({path:child,delta:(after.get(child) ?? 0)-(before.get(child) ?? 0)})).filter(c => c.delta !== 0).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
  return {store:next,view:{comparison:{previousAt:previous.at,delta:snapshot.bytes-previous.bytes,changes:changes.slice(0,5)}}};
}
