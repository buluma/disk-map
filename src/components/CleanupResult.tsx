import type { CleanupOutcome } from "../cleanup";
import { formatBytes } from "../utils";
export function CleanupResult({ outcome, onDismiss }: { outcome: CleanupOutcome; onDismiss: () => void }) {
  return <section className="cleanup-result" role="status" aria-label="Cleanup result">
    <div className="progress-head"><strong>{outcome.succeeded.length} {outcome.action === "trash" ? "moved to Trash" : "permanently deleted"}; {outcome.failures.length} failed</strong><button onClick={onDismiss}>Dismiss</button></div>
    {outcome.action === "trash" && <p>Items in Trash still use storage. Empty Trash in Finder when you’re ready to reclaim it.</p>}
    {outcome.volumeChanges.map(volume => <p key={volume.path}><code>{volume.path}</code>: {volume.delta === null ? "free-space measurement unavailable" : `${volume.delta >= 0 ? "+" : "−"}${formatBytes(Math.abs(volume.delta))} free space observed`}</p>)}
    {outcome.measurementIncomplete && <p>Free-space measurements are incomplete. Cleanup results above are still valid.</p>}
    {outcome.failures.length > 0 && <p>Some files may already have been removed or moved. Review the failed paths before retrying.</p>}
    <p>Other activity, snapshots and shared blocks can affect observed free space. Affected folders are being rescanned; unavailable or active scans remain marked for refresh.</p>
    {outcome.failures.length > 0 && <details><summary>Failed paths</summary><ul>{outcome.failures.map(item => <li key={item.path}><code>{item.path}</code> — {item.error}</li>)}</ul></details>}
  </section>;
}
