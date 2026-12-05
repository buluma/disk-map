import type { CollectorAction } from "./types";
export type CleanupVolume = { path: string; availableBytes: number };
export type CleanupOutcome = {
  action: CollectorAction;
  succeeded: string[];
  failures: { path: string; error: string }[];
  affectedPaths: string[];
  volumeChanges: { path: string; delta: number | null }[];
  measurementIncomplete: boolean;
};

/** Measurement is best effort: it must never prevent a user-confirmed cleanup. */
export async function runCleanup(paths: string[], action: CollectorAction, remove: (path: string) => Promise<unknown>, measure: (path: string) => Promise<CleanupVolume>): Promise<CleanupOutcome> {
  const outcome: CleanupOutcome = { action, succeeded: [], failures: [], affectedPaths: [], volumeChanges: [], measurementIncomplete: false };
  const before = new Map<string, CleanupVolume>();
  for (const path of paths) {
    try { const volume = await measure(path); if (!before.has(volume.path)) before.set(volume.path, volume); }
    catch { outcome.measurementIncomplete = true; }
  }
  for (const path of paths) {
    // A removal can change the filesystem before reporting an error.
    outcome.affectedPaths.push(path);
    try { await remove(path); outcome.succeeded.push(path); }
    catch (error) { outcome.failures.push({ path, error: String(error) }); }
  }
  for (const volume of before.values()) {
    let delta: number | null = null;
    try { const after = await measure(volume.path); if (after.path === volume.path && Number.isFinite(after.availableBytes)) delta = after.availableBytes - volume.availableBytes; }
    catch { /* Keep cleanup outcome even when measurement fails. */ }
    if (delta === null) outcome.measurementIncomplete = true;
    outcome.volumeChanges.push({path:volume.path,delta});
  }
  return outcome;
}

export function containsPath(parent: string, child: string): boolean {
  const clean = parent.replace(/\/+$/, "");
  return child === parent || child.startsWith(`${clean}/`);
}
