import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { homeDir } from "@tauri-apps/api/path";
import { open } from "@tauri-apps/plugin-dialog";
import {
  clampDepth,
  findPathToNode,
  filterTree,
  filterTreeByFileType,
  hasTruncatedChildren,
  parseExcludePatterns,
} from "../utils";
import type {
  ScanResult,
  ScanProgress,
  VolumeInfo,
} from "../types";

import { initialSessionState, isPathScanning, sessionReducer } from "../scanSessions";

import { moveFavorite, parseFavoriteNames, parseFavoritePaths, parseFavoriteScans, renameFavorite } from "../favorites";

import { normalizeFolderPath, tryNormalizeFolderPath } from "../folderPaths";

import { parseSnapshots, recordSnapshot, type ComparisonState } from "../scanComparison";

import { containsPath } from "../cleanup";

type ScanOptions = { depth: number; excludes: string[]; select?: boolean; updatePath?: boolean; exactPath?: boolean };

const STORAGE_KEYS = {
  path: "disk-map:path",
  maxDepth: "disk-map:max-depth",
  filterQuery: "disk-map:filter-query",
  excludes: "disk-map:excludes",
  favorites: "disk-map:favorites",
  favoriteNames: "disk-map:favorite-names",
  favoriteScans: "disk-map:favorite-scans",
} as const;

export function useScanSessions() {
  let [path, setPath] = useState("");
  let [homePath, setHomePath] = useState("");
  let [filterQuery, setFilterQuery] = useState("");
  let [maxDisplayDepth, setMaxDisplayDepth] = useState(4);
  let [excludeInput, setExcludeInput] = useState(".git,node_modules");
  let [focusedPath, setFocusedPath] = useState<string | null>(null);
  let [error, setError] = useState("");
  let [sessionState, dispatch] = useReducer(sessionReducer, initialSessionState);
  let stateRef = useRef(sessionState);
  stateRef.current = sessionState;
  let sessionOptions = useRef(new Map<number, ScanOptions>());
  let scanSessions = sessionState.sessions;
  let activeClientScanId = sessionState.selectedId;
  let nextScanId = useRef(Date.now());
  let pendingPaths = useRef(new Set<string>());
  let canceledScans = useRef(new Set<number>());
  let cleanupGeneration = useRef(0);
  let snapshots = useRef(parseSnapshots(localStorage.getItem("disk-map:scan-snapshots")));
  let [comparisons, setComparisons] = useState<Record<number, ComparisonState>>({});
  let targetScanning = isPathScanning(scanSessions, tryNormalizeFolderPath(path, homePath));
  let selectedSession = scanSessions.find((session) => session.clientScanId === activeClientScanId);
  let scanResult = selectedSession?.result ?? null;
  let scanStatus = selectedSession?.status ?? "idle";
  let scanProgress = selectedSession?.status === "scanning" ? selectedSession.progress : null;
  let loading = scanSessions.some((session) => session.status === "scanning");
  function setScanResult(updater: (result: ScanResult | null) => ScanResult | null) {
    dispatch({ type: "update", id: activeClientScanId, updater });
  }
  function selectSession(id: number) {
    dispatch({ type: "select", id });
    setFocusedPath(null);
    setFileTypeFilter(null);
  }
  async function invalidateAfterCleanup(changedPaths: string[] = []) {
    const before = stateRef.current;
    cleanupGeneration.current += 1;
    dispatch({ type: "cleanup" });
    snapshots.current = {};
    localStorage.removeItem("disk-map:scan-snapshots");
    setComparisons({});
    await refreshVolumes();
    const refresh = before.sessions.filter(session => session.result && session.status !== "scanning" &&
      changedPaths.some(path => containsPath(session.rootPath, path)) &&
      !changedPaths.some(path => containsPath(path, session.rootPath)));
    for (const session of refresh) {
      if (before.sessions.some(active => active.status === "scanning" && active.rootPath === session.rootPath)) continue;
      const options = sessionOptions.current.get(session.clientScanId);
      if (options) void scan(session.rootPath, { ...options, select: stateRef.current.selectedId === session.clientScanId, updatePath: false, exactPath: true });
    }
  }
  let [volumes, setVolumes] = useState<VolumeInfo[]>([]);
  let [volumesOpen, setVolumesOpen] = useState(false);
  let [treeOpen, setTreeOpen] = useState(true);
  let [reclaiming, setReclaiming] = useState(false);
  let [pathSuggestions, setPathSuggestions] = useState<string[]>([]);
  let [favorites, setFavorites] = useState(() => parseFavoritePaths(localStorage.getItem(STORAGE_KEYS.favorites)));
  let [favoriteScans, setFavoriteScans] = useState(() => parseFavoriteScans(localStorage.getItem(STORAGE_KEYS.favoriteScans)));
  let [favoriteNames, setFavoriteNames] = useState(() => parseFavoriteNames(localStorage.getItem(STORAGE_KEYS.favoriteNames)));
  let [fileTypeFilter, setFileTypeFilter] = useState<string | null>(null);

  let fullTree = scanResult?.root ?? null;
  let focusChain = useMemo(
    () =>
      fullTree
        ? focusedPath
          ? findPathToNode(fullTree, focusedPath) ?? [fullTree]
          : [fullTree]
        : null,
    [fullTree, focusedPath],
  );
  let currentRoot = focusChain?.[focusChain.length - 1] ?? fullTree;
  const treeTruncated = useMemo(() => currentRoot ? hasTruncatedChildren(currentRoot) : false, [currentRoot]);
  let typeFilteredTree = useMemo(
    () => (currentRoot ? filterTreeByFileType(currentRoot, fileTypeFilter) : null),
    [currentRoot, fileTypeFilter],
  );
  let filteredTree = useMemo(
    () => (typeFilteredTree ? filterTree(typeFilteredTree, filterQuery) : null),
    [typeFilteredTree, filterQuery],
  );

  useEffect(() => {
    let storedPath = localStorage.getItem(STORAGE_KEYS.path);
    if (storedPath && storedPath.trim()) {
      setPath(storedPath);
    }

    let storedMaxDisplayDepth = localStorage.getItem(STORAGE_KEYS.maxDepth);
    if (storedMaxDisplayDepth) {
      let parsed = Number(storedMaxDisplayDepth);
      if (!Number.isNaN(parsed)) {
        setMaxDisplayDepth(clampDepth(parsed));
      }
    }

    let storedFilterQuery = localStorage.getItem(STORAGE_KEYS.filterQuery);
    if (storedFilterQuery) {
      setFilterQuery(storedFilterQuery);
    }

    let storedExcludes = localStorage.getItem(STORAGE_KEYS.excludes);
    if (storedExcludes !== null) {
      setExcludeInput(storedExcludes);
    }


  }, []);

  useEffect(() => {
    homeDir()
      .then((home) => {
        let clean = home.replace(/\/+$/, "");
        setHomePath(clean);
        setPathSuggestions([`${clean}/Documents/GitHub`]);
        setPath((prev) => (prev.trim() ? prev : clean));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!homePath) return;
    setFavorites((previous) => [...new Set(previous.map((entry) => tryNormalizeFolderPath(entry, homePath)))]);
    setFavoriteNames((previous) => Object.fromEntries(Object.entries(previous).map(([entry, name]) => [tryNormalizeFolderPath(entry, homePath), name])));
  }, [homePath]);

  useEffect(() => {
    let mounted = true;
    invoke<VolumeInfo[]>("list_volumes")
      .then((result) => {
        if (mounted) {
          setVolumes(result);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(String(err));
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.path, path);
  }, [path]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.maxDepth, String(maxDisplayDepth));
  }, [maxDisplayDepth]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.filterQuery, filterQuery);
  }, [filterQuery]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.excludes, excludeInput);
  }, [excludeInput]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.favoriteScans, JSON.stringify(favoriteScans));
  }, [favoriteScans]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.favoriteNames, JSON.stringify(favoriteNames));
  }, [favoriteNames]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    let disposed = false;
    let unlisten: UnlistenFn | null = null;
    listen<ScanProgress>("scan-progress", (event) => {
      dispatch({ type: "progress", progress: event.payload });
    }).then((fn) => { if (disposed) fn(); else unlisten = fn; })
      .catch((err) => { if (!disposed) setError(String(err)); });
    return () => { disposed = true; unlisten?.(); };
  }, []);

  async function scan(targetOverride?: string, options?: ScanOptions) {
    let targetPath: string;
    try {
      const entered = targetOverride ?? path;
      const home = entered.trim().startsWith("~") ? homePath || await homeDir() : homePath;
      targetPath = options?.exactPath ? entered : normalizeFolderPath(entered, home);
    } catch (err) { setError(String(err)); return; }
    if (!targetPath) return;
    if (pendingPaths.current.has(targetPath) || isPathScanning(stateRef.current.sessions, targetPath, options?.exactPath)) {
      setError(`A scan is already running for ${targetPath}`);
      return;
    }

    if (options?.updatePath !== false) setPath(targetPath);
    pendingPaths.current.add(targetPath);
    let clientScanId = ++nextScanId.current;
    const scanExcludes = options?.excludes ?? parseExcludePatterns(excludeInput);
    const scanDepth = options?.depth ?? maxDisplayDepth;
    sessionOptions.current.set(clientScanId, { depth: scanDepth, excludes: scanExcludes });
    const generation = cleanupGeneration.current;
    setError("");
    if (options?.select !== false) {
      setFocusedPath(null);
      setFileTypeFilter(null);
    }
    dispatch({ type: "start", id: clientScanId, path: targetPath, select: options?.select });

    try {
      let result = await invoke<ScanResult>("scan_directory", {
        path: targetPath,
        maxDisplayDepth: scanDepth,
        excludes: scanExcludes,
        clientScanId,
      });
      if (canceledScans.current.has(clientScanId)) return;
      dispatch({ type: "complete", id: clientScanId, result });
      if (generation === cleanupGeneration.current) {
        const recorded = recordSnapshot(snapshots.current, targetPath, result, scanExcludes, scanDepth, Date.now());
        snapshots.current = recorded.store;
        try { localStorage.setItem("disk-map:scan-snapshots", JSON.stringify(recorded.store)); } catch { /* Quota limits do not invalidate a completed scan. */ }
        setComparisons((previous) => ({ ...previous, [clientScanId]: recorded.view }));
        setFavoriteScans((previous) => parseFavoriteScans(JSON.stringify({ ...previous, [targetPath]: {
          bytes: result.root.size, scannedAt: Date.now(), partial: result.permissionDenied + result.errors > 0,
        } })));
      }
    } catch (err) {
      dispatch({ type: "fail", id: clientScanId, error: String(err) });
    } finally {
      pendingPaths.current.delete(targetPath);
      canceledScans.current.delete(clientScanId);
    }
  }

  async function cancelScan() {
    if (!loading) return;
    let ids = scanSessions.filter((session) => session.status === "scanning").map((session) => session.clientScanId);
    try {
      await invoke("cancel_scan");
      ids.forEach(id => canceledScans.current.add(id));
      dispatch({ type: "cancel", ids });
    } catch (err) { setError(String(err)); }
  }

  async function chooseFolder() {
    let selected = await open({
      directory: true,
      multiple: false,
      defaultPath: path,
    });

    if (typeof selected === "string") {
      setPath(selected);
    }
  }

  async function refreshVolumes() {
    try {
      let result = await invoke<VolumeInfo[]>("list_volumes");
      setVolumes(result);
    } catch (err) {
      setError(String(err));
    }
  }

  function onFocusDirectory(targetPath: string) {
    if (!fullTree) return;
    const node = findPathToNode(fullTree, targetPath)?.slice(-1)[0];
    if (!node || node.children_truncated) {
      const active = scanSessions.find((session) => session.rootPath === targetPath && session.status === "scanning");
      if (active) {
        selectSession(active.clientScanId);
        return;
      }
      const previous = activeClientScanId == null ? undefined : sessionOptions.current.get(activeClientScanId);
      if (previous) void scan(targetPath, { ...previous, exactPath: true });
      return;
    }
    setFocusedPath(targetPath);
  }

  async function revealInFinder(targetPath: string) {
    try {
      await invoke("reveal_in_finder", { path: targetPath });
    } catch (err) {
      setError(String(err));
    }
  }

  async function openPath(targetPath: string) {
    try {
      await invoke("open_path", { path: targetPath });
    } catch (err) {
      setError(String(err));
    }
  }

  async function previewPath(targetPath: string) {
    try {
      await invoke("preview_path", { path: targetPath });
    } catch (err) {
      setError(String(err));
    }
  }

  async function reclaimPurgeable() {
    if (!scanResult) return;
    let ok = window.confirm(
      "Reclaim purgeable space for this volume?\n\nThis can take time, and macOS may not reclaim every byte immediately.",
    );
    if (!ok) return;
    setReclaiming(true);
    setError("");
    try {
      await invoke("reclaim_purgeable_space", { path: scanResult.root.path });
      await invalidateAfterCleanup();
      for (let i = 0; i < 6; i += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 3000));
        let purgeableBytes = await invoke<number | null>("get_purgeable_space", {
          path: scanResult.root.path,
        });
        setScanResult((prev) => (prev ? { ...prev, purgeableBytes } : prev));
      }
      await refreshVolumes();
    } catch (err) {
      setError(String(err));
    } finally {
      setReclaiming(false);
    }
  }

  function toggleFavorite() {
    let targetPath: string;
    try { targetPath = normalizeFolderPath(path, homePath); }
    catch (err) { setError(String(err)); return; }
    if (!targetPath) return;
    setPath(targetPath);
    setFavorites((prev) =>
      prev.includes(targetPath)
        ? prev.filter((favorite) => favorite !== targetPath)
        : [...prev, targetPath],
    );
  }

  function scanFavorite(favorite: string) {
    setPath(favorite);
    const target = tryNormalizeFolderPath(favorite, homePath);
    const active = scanSessions.find((session) => session.rootPath === target && session.status === "scanning");
    if (active) { setError(""); selectSession(active.clientScanId); }
    else void scan(target);
  }

  return {
    favoriteTarget: tryNormalizeFolderPath(path, homePath),
    path,
    setPath,
    filterQuery,
    setFilterQuery,
    maxDisplayDepth,
    setMaxDisplayDepth,
    excludeInput,
    setExcludeInput,
    scanResult,
    comparison: activeClientScanId == null ? undefined : comparisons[activeClientScanId],
    setScanResult,
    focusedPath,
    setFocusedPath,
    loading,
    targetScanning,
    error: error || selectedSession?.error || "",
    setError,
    scanStatus,
    scanProgress,
    scanSessions,
    activeClientScanId,
    selectSession,
    invalidateAfterCleanup,
    resultStale: Boolean(selectedSession?.result && selectedSession.stale),
    volumes,
    volumesOpen,
    setVolumesOpen,
    reclaiming,
    homePath,
    pathSuggestions,
    favorites,
    favoriteNames,
    favoriteScans,
    moveFavorite: (target: string, direction: -1 | 1) => setFavorites((previous) => moveFavorite(previous, target, direction)),
    removeFavorite: (target: string) => setFavorites((previous) => previous.filter((entry) => entry !== target)),
    renameFavorite: (target: string, name: string) => setFavoriteNames((previous) => renameFavorite(previous, target, name)),
    setFavorites,
    treeOpen,
    setTreeOpen,
    fileTypeFilter,
    setFileTypeFilter,
    currentRoot,
    filteredTree,
    treeTruncated,
    focusChain,
    scan,
    cancelScan,
    chooseFolder,
    refreshVolumes,
    onFocusDirectory,
    revealInFinder,
    openPath,
    previewPath,
    toggleFavorite,
    scanFavorite,
    reclaimPurgeable,
  };
}
