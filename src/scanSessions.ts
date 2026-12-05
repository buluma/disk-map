import type { ScanProgress, ScanResult, ScanSession } from "./types";

export type SessionState = {
  sessions: ScanSession[];
  selectedId: number | null;
  generation: number;
};
export const initialSessionState: SessionState = { sessions: [], selectedId: null, generation: 0 };
export type SessionAction =
  | { type: "start"; id: number; path: string; select?: boolean }
  | { type: "select"; id: number }
  | { type: "progress"; progress: ScanProgress }
  | { type: "complete"; id: number; result: ScanResult }
  | { type: "fail"; id: number; error: string }
  | { type: "cancel"; ids?: number[] }
  | { type: "cleanup" }
  | { type: "update"; id: number | null; updater: (result: ScanResult | null) => ScanResult | null };

function retainSessions(sessions: ScanSession[], selectedId: number | null): ScanSession[] {
  const finishedLimit = 5;
  // Keep the result the user is viewing even when newer scans have finished.
  const selectedFinished = sessions.some((session) => session.clientScanId === selectedId && session.status !== "scanning");
  let remaining = selectedFinished ? finishedLimit - 1 : finishedLimit;
  return sessions.filter((session) => {
    if (session.status === "scanning" || session.clientScanId === selectedId) return true;
    if (remaining === 0) return false;
    remaining -= 1;
    return true;
  });
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  if (action.type === "select") {
    return state.sessions.some((session) => session.clientScanId === action.id)
      ? { ...state, selectedId: action.id } : state;
  }
  if (action.type === "start") {
    let session: ScanSession = {
      clientScanId: action.id, rootPath: action.path, status: "scanning", generation: state.generation,
      progress: { clientScanId: action.id, rootPath: action.path, entriesScanned: 0,
        dirsScanned: 0, bytesAccumulated: 0, elapsedMs: 0 },
    };
    const active = state.sessions.filter((item) => item.status === "scanning");
    const finished = state.sessions.filter((item) => item.status !== "scanning" && item.rootPath !== action.path);
    const previous = [...active, ...finished];
    const preserveSelection = action.select === false &&
      (state.selectedId === null || previous.some((item) => item.clientScanId === state.selectedId));
    const selectedId = preserveSelection ? state.selectedId : action.id;
    return { ...state, selectedId, sessions: retainSessions([session, ...previous], selectedId) };
  }
  if (action.type === "cleanup") {
    return { ...state, generation: state.generation + 1,
      sessions: state.sessions.map((session) => ({ ...session, stale: true })) };
  }
  const sessions = state.sessions.map((session): ScanSession => {
    if (action.type === "cancel") return session.status === "scanning" && (!action.ids || action.ids.includes(session.clientScanId)) ? { ...session, status: "canceled" } : session;
    if (action.type === "progress") return session.clientScanId === action.progress.clientScanId && session.status === "scanning"
      ? { ...session, progress: action.progress } : session;
    if (session.clientScanId !== action.id) return session;
    if (action.type === "update") return { ...session, result: action.updater(session.result ?? null) ?? undefined };
    if (session.status !== "scanning") return session;
    if (action.type === "complete") return { ...session, result: action.result, status: "success", stale: session.generation !== state.generation };
    return { ...session, status: action.error.includes("Scan canceled") ? "canceled" : "error", error: action.error };
  });
  const finishing = action.type === "complete" || action.type === "fail" || action.type === "cancel";
  return { ...state, sessions: finishing ? retainSessions(sessions, state.selectedId) : sessions };
}

export function isPathScanning(sessions: ScanSession[], path: string, exactPath = false): boolean {
  const target = exactPath ? path : path.trim();
  return sessions.some((session) => session.rootPath === target && session.status === "scanning");
}
