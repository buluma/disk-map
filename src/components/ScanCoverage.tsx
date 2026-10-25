import type { ScanResult } from "../types";

export function ScanCoverage({ result }: { result: ScanResult }) {
  const unreadable = result.permissionDenied + result.errors;
  if (!unreadable) return null;
  const affected = result.skippedPaths.filter((entry) => entry.reason !== "Excluded");
  return (
    <section className="scan-coverage" aria-label="Incomplete scan">
      <strong>Some folders or files couldn’t be read</strong>
      <p>Sizes include readable items only. {result.permissionDenied.toLocaleString()} permission denied; {result.errors.toLocaleString()} other errors. Your partial results remain available below.</p>
      {result.permissionDenied > 0 && <p>On macOS, allow Disk Map access in System Settings → Privacy &amp; Security → Files and Folders. For protected locations, check Full Disk Access, quit and reopen Disk Map, then rescan. On other systems, check this folder’s read permissions.</p>}
      <details>
        <summary>Affected paths ({affected.length} shown of {unreadable.toLocaleString()})</summary>
        {affected.length ? <ul>{affected.map((entry, index) => <li key={`${entry.path}-${index}`}><code>{entry.path}</code> — {entry.reason}</li>)}</ul> : <p>The bounded path sample contains no error entries. Other skipped entries may have filled it first.</p>}
      </details>
    </section>
  );
}
