import type { ComparisonState } from "../scanComparison";
import { formatBytes } from "../utils";
const change = (bytes: number) => `${bytes > 0 ? "+" : bytes < 0 ? "−" : ""}${formatBytes(Math.abs(bytes))}`;
export function ScanComparisonPanel({ view }: { view?: ComparisonState }) {
  if (!view) return null;
  const c = view.comparison;
  if (!c) return <p className="scan-status">{view.note}</p>;
  return <section className="scan-comparison" aria-label="Changes since previous scan">
    <strong>{change(c.delta)} since {new Date(c.previousAt).toLocaleString()}</strong>
    <p>Scanned size change. Largest changes among immediate files and folders:</p>
    {c.changes.length ? <ul>{c.changes.map(item => <li key={item.path}><span title={item.path}>{item.path.split("/").pop()}</span><strong>{change(item.delta)}</strong></li>)}</ul> : <p>No immediate-item size changes.</p>}
  </section>;
}
