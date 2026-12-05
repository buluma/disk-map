import { useScanSessions } from "./hooks/useScanSessions";
import { useCollector } from "./hooks/useCollector";
import {
  clampDepth,
  formatBytes,
  removeCollectorItem,
  usedPercent,
} from "./utils";
import { FolderTable } from "./components/FolderTable";
import { ItemInspector } from "./components/ItemInspector";
import { findPathToNode } from "./utils";
import type { DiskNode } from "./utils";
import { GlobalLargestFiles } from "./components/GlobalLargestFiles";
import { FileTypeBreakdown } from "./components/FileTypeBreakdown";
import { HiddenSpacePanel } from "./components/HiddenSpacePanel";
import { CollectorPanel } from "./components/CollectorPanel";
import { CollectorDryRunModal } from "./components/CollectorDryRunModal";
import { SkippedPathsPanel } from "./components/SkippedPathsPanel";
import { SunburstMap } from "./components/SunburstMap";
import { ask } from "@tauri-apps/plugin-dialog";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { buildStorageColors, formatElapsed } from "./storageColors";
import "./App.css";
import { CleanupResult } from "./components/CleanupResult";
import { ScanComparisonPanel } from "./components/ScanComparisonPanel";
import { ScanCoverage } from "./components/ScanCoverage";
import { FavoriteLocation } from "./components/FavoriteLocation";
import { favoriteLabel } from "./favorites";

// xterm is heavy and only needed once a terminal is opened.
let TerminalPanel = lazy(() =>
  import("./components/TerminalPanel").then((m) => ({
    default: m.TerminalPanel,
  })),
);

export default function App() {
  let scan = useScanSessions();
  let collector = useCollector({
    homePath: scan.homePath,
    onCleanup: scan.invalidateAfterCleanup,
    setError: scan.setError,
  });
  let pending = collector.pendingCollectorAction;
  let [hoveredPath, setHoveredPath] = useState<string | null>(null);
  let colors = useMemo(
    () =>
      scan.scanResult
        ? buildStorageColors(scan.scanResult.root)
        : new Map<string, string>(),
    [scan.scanResult],
  );
  let [terminal, setTerminal] = useState<{
    path: string;
    elevated: boolean;
  } | null>(null);

  let [selection, setSelection] = useState<{
    root: DiskNode;
    path: string;
  } | null>(null);
  // Root identity changes with a session, focus, filter, rescan or cleanup update.
  let selectedNode =
    selection && selection.root === scan.filteredTree
      ? (findPathToNode(scan.filteredTree!, selection.path)?.slice(-1)[0] ??
        null)
      : null;
  useEffect(() => {
    setSelection(null);
    setHoveredPath(null);
  }, [scan.filteredTree, scan.activeClientScanId]);
  function selectNode(node: DiskNode) {
    if (scan.filteredTree)
      setSelection({ root: scan.filteredTree, path: node.path });
  }

  async function openTerminal(path: string, elevated: boolean) {
    if (elevated) {
      let confirmed = await ask(
        `Open a root shell in ${path}? Deletes there bypass the Trash and cannot be undone.`,
        { title: "Root terminal", kind: "warning" },
      );
      if (!confirmed) return;
    }
    setTerminal({ path, elevated });
  }

  return (
    <main className="app">
      <aside className="workspace-sidebar">
        <details className="sidebar-disclosure" open>
          <summary className="sidebar-toggle" aria-label="Disk Map sidebar" title="Toggle sidebar">
            <span className="brand" aria-hidden="true">
              ◉ <span>Disk Map</span>
            </span>
            <span className="sidebar-toggle-icon" aria-hidden="true" />
          </summary>
          <h2>Locations</h2>
          {scan.volumes.map((volume) => (
            <button
              className="location"
              key={volume.path}
              onClick={() => scan.setPath(volume.path)}
              title={volume.path}
            >
              <span>▱ {volume.name}</span>
              <small>{formatBytes(volume.availableBytes)} free</small>
            </button>
          ))}
          <button className="location" onClick={scan.chooseFolder}>
            ＋ Choose folder…
          </button>
          <h2>Favorites</h2>
          {scan.favorites.map(
            (path, index) => (
              <FavoriteLocation
                key={path}
                path={path}
                first={index === 0}
                last={index === scan.favorites.length - 1}
                scan={scan.favoriteScans[path]}
                onMove={(direction) => scan.moveFavorite(path, direction)}
                onRemove={() => scan.removeFavorite(path)}
                label={favoriteLabel(path, scan.favoriteNames)}
                onScan={() => scan.scanFavorite(path)}
                onRename={(name) => scan.renameFavorite(path, name)}
              />
            ),
          )}
          {!scan.favorites.length && (
            <p className="sidebar-hint">
              Save a location with the star beside its path.
            </p>
          )}
          <h2>
            Scan history <span>{scan.scanSessions.length}</span>
          </h2>
          {scan.scanSessions.map((session) => (
            <button
              key={session.clientScanId}
              className={`location session-location ${session.clientScanId === scan.activeClientScanId ? "active" : ""}`}
              aria-pressed={session.clientScanId === scan.activeClientScanId}
              title={session.rootPath}
              onClick={() => scan.selectSession(session.clientScanId)}
            >
              <span>
                {session.rootPath.split("/").filter(Boolean).pop() || "/"}
              </span>
              <small>
                {session.status} ·{" "}
                {formatBytes(
                  session.result?.root.size ?? session.progress.bytesAccumulated,
                )}
              </small>
            </button>
          ))}
          {!scan.scanSessions.length && (
            <p className="sidebar-hint">Your scans will appear here.</p>
          )}
        </details>
      </aside>
      <div className="workspace-main">
        <header className="workspace-header">
          <div>
            <h1>Storage explorer</h1>
            <p className="subtitle">See what takes up space.</p>
          </div>
          <span className={`status-badge ${scan.scanStatus}`} role="status">
            {
              {
                idle: "Ready to scan",
                scanning: "Scanning…",
                success: "Scan complete",
                canceled: "Scan canceled",
                error: "Scan failed",
              }[scan.scanStatus]
            }
          </span>
        </header>
        <div className="toolbar">
          <input
            value={scan.path}
            onChange={(e) => scan.setPath(e.target.value)}
            aria-label="Folder path"
            placeholder="/Users/yourname"
            spellCheck={false}
          />
          <button
            className="action-btn"
            onClick={scan.chooseFolder}
            disabled={scan.loading}
          >
            Choose Folder
          </button>
          <button
            className="action-btn favorite-toggle"
            aria-label={
              scan.favorites.includes(scan.favoriteTarget)
                ? "Remove favorite"
                : "Save favorite"
            }
            aria-pressed={scan.favorites.includes(scan.favoriteTarget)}
            onClick={scan.toggleFavorite}
            disabled={!scan.path.trim()}
          >
            {scan.favorites.includes(scan.favoriteTarget) ? "★" : "☆"}
          </button>
          {scan.loading && (
            <button onClick={scan.cancelScan}>Cancel scans</button>
          )}
          <button onClick={() => scan.scan()} disabled={!scan.path.trim() || scan.targetScanning}>
            {scan.targetScanning ? "Scanning…" : "Scan"}
          </button>
        </div>

        <details className="scan-options">
          <summary>Scan options</summary>
          <div className="scan-options-body">
            <label>
              Display depth{" "}
              <input
                className="depth-input"
                type="number"
                min={1}
                max={12}
                value={scan.maxDisplayDepth}
                onChange={(e) => {
                  let next = Number(e.target.value);
                  if (!Number.isFinite(next)) return;
                  scan.setMaxDisplayDepth(clampDepth(next));
                }}
                aria-label="Max display depth"
                title="Max display depth"
              />
            </label>
            <label>
              Exclude patterns
              <input
                value={scan.excludeInput}
                onChange={(e) => scan.setExcludeInput(e.target.value)}
                placeholder=".git,node_modules"
              />
            </label>
            <button
              className="action-btn"
              onClick={scan.refreshVolumes}
              disabled={scan.loading}
            >
              Refresh volumes
            </button>
          </div>
        </details>
        <div className="toolbar">
          <input
            value={scan.filterQuery}
            onChange={(e) => scan.setFilterQuery(e.target.value)}
            aria-label="Filter files and folders"
            placeholder="Search files and folders…"
            spellCheck={false}
            disabled={!scan.currentRoot}
          />
        </div>

        {scan.treeTruncated && (scan.filterQuery.trim() || scan.fileTypeFilter) && (
          <p className="scan-status" role="status">
            Filters search the displayed tree. Clear filters and open a deeper folder to scan its contents.
          </p>
        )}
        {scan.error && <p className="error">{scan.error}</p>}
        {collector.cleanupOutcome && <CleanupResult outcome={collector.cleanupOutcome} onDismiss={collector.dismissCleanupOutcome} />}

        {scan.scanResult && (
          <section className="overview-metrics">
            <div>
              <strong>
                {formatBytes(
                  scan.currentRoot?.size ?? scan.scanResult.root.size,
                )}
              </strong>
              <span>Folder size</span>
            </div>
            <div>
              <strong>{scan.scanResult.files.toLocaleString()}</strong>
              <span>Files in scan</span>
            </div>
            <div>
              <strong>{formatElapsed(scan.scanResult.elapsedMs)}</strong>
              <span>Scan time</span>
            </div>
          </section>
        )}
        {scan.scanResult && !scan.resultStale && <ScanComparisonPanel view={scan.comparison} />}
        {scan.scanResult && <ScanCoverage result={scan.scanResult} />}
        {scan.scanProgress && (
          <section className="scan-progress">
            <div className="progress-head">
              <strong>Live Scan Progress</strong>
              <span>{formatElapsed(scan.scanProgress.elapsedMs)}</span>
            </div>
            <div className="progress-grid">
              <span>Entries: {scan.scanProgress.entriesScanned}</span>
              <span>Dirs: {scan.scanProgress.dirsScanned}</span>
              <span>
                Bytes: {formatBytes(scan.scanProgress.bytesAccumulated)}
              </span>
            </div>
          </section>
        )}

        {scan.resultStale && (
          <p role="status">
            These results predate cleanup. Rescan this folder to refresh sizes
            and analytics.{" "}
            <button onClick={() => scan.scan(scan.scanResult?.root.path)}>
              Rescan
            </button>
          </p>
        )}
        {pending && (
          <CollectorDryRunModal
            busy={collector.committing}
            action={pending}
            items={collector.collectorItems}
            homePath={scan.homePath}
            deleteConfirmation={collector.deleteConfirmation}
            onDeleteConfirmationChange={collector.setDeleteConfirmation}
            onCancel={() => {
              collector.setPendingCollectorAction(null);
              collector.setDeleteConfirmation("");
            }}
            onConfirm={() => collector.commitCollector(pending)}
          />
        )}
        {scan.filteredTree && (
          <>
            {scan.focusChain && scan.focusChain.length > 0 && (
              <section className="breadcrumbs">
                {scan.focusChain.map((node, index) => (
                  <button
                    key={node.path}
                    onClick={() => scan.setFocusedPath(node.path)}
                    className={
                      index === scan.focusChain!.length - 1
                        ? "crumb active"
                        : "crumb"
                    }
                    title={node.path}
                  >
                    {node.name || "/"}
                  </button>
                ))}
              </section>
            )}
            <div className="explorer-workspace">
              <SunburstMap
                key={scan.filteredTree.path}
                root={scan.filteredTree}
                onFocusDirectory={scan.onFocusDirectory}
                onSelect={selectNode}
                selectedPath={selectedNode?.path}
                colors={colors}
                hoveredPath={hoveredPath}
                onHover={setHoveredPath}
              />
              <FolderTable
                key={`${scan.activeClientScanId}:${scan.filteredTree.path}`}
                root={scan.filteredTree}
                selectedPath={selectedNode?.path}
                colors={colors}
                hoveredPath={hoveredPath}
                onHover={setHoveredPath}
                onSelect={selectNode}
                onFocusDirectory={scan.onFocusDirectory}
              />
            </div>
            <ItemInspector
              node={selectedNode}
              total={scan.scanResult?.root.size ?? 0}
              onReveal={scan.revealInFinder}
              onPreview={scan.previewPath}
              onOpen={scan.openPath}
              onCollect={collector.collectNode}
              onFocusDirectory={scan.onFocusDirectory}
              onTerminal={openTerminal}
            />
          </>
        )}

        {scan.scanResult && (
          <details className="secondary-analysis">
            <summary>File types & skipped paths</summary>
            {scan.fileTypeFilter && (
              <p className="scan-status">
                File type filter: {scan.fileTypeFilter}
              </p>
            )}
            <FileTypeBreakdown
              fileTypes={scan.scanResult?.fileTypes ?? []}
              selectedType={scan.fileTypeFilter}
              onSelect={scan.setFileTypeFilter}
            />
            <SkippedPathsPanel paths={scan.scanResult.skippedPaths} total={scan.scanResult.skipped} />
          </details>
        )}
        {terminal && (
          <Suspense fallback={<p role="status">Loading terminal…</p>}>
            <TerminalPanel
              path={terminal.path}
              elevated={terminal.elevated}
              onClose={() => setTerminal(null)}
              onError={scan.setError}
            />
          </Suspense>
        )}

        {scan.currentRoot && !scan.filteredTree && (
          <p className="empty">
            {scan.treeTruncated ? "No matches in the displayed tree." : "No results match the current filters."}{" "}
            <button
              className="action-btn"
              onClick={() => {
                scan.setFilterQuery("");
                scan.setFileTypeFilter(null);
              }}
            >
              Clear filters
            </button>
          </p>
        )}

        <details className="secondary-analysis">
          <summary>Scan details & volume information</summary>
          {scan.scanResult && (
            <section className="scan-metrics">
              <span>
                Logical size: {formatBytes(scan.scanResult.root.size)}
              </span>
              <span>
                Allocated:{" "}
                {scan.scanResult.allocatedBytes == null
                  ? "Unavailable"
                  : formatBytes(scan.scanResult.allocatedBytes)}
              </span>
              <span>
                Hard-link duplicates: {scan.scanResult.hardLinkDuplicates ?? 0}
              </span>
              <span>Nodes: {scan.scanResult.nodes}</span>
              <span>Files: {scan.scanResult.files}</span>
              <span>Dirs: {scan.scanResult.dirs}</span>
              <span>Skipped: {scan.scanResult.skipped}</span>
              <span>Permission denied: {scan.scanResult.permissionDenied}</span>
              <span>Errors: {scan.scanResult.errors}</span>
              <span>Elapsed: {formatElapsed(scan.scanResult.elapsedMs)}</span>
            </section>
          )}
          {scan.scanResult && (
            <HiddenSpacePanel
              result={scan.scanResult}
              reclaiming={scan.reclaiming}
              onReclaim={scan.reclaimPurgeable}
            />
          )}

          <GlobalLargestFiles
            files={scan.scanResult?.largestFiles ?? []}
            onFocusDirectory={scan.onFocusDirectory}
            onReveal={scan.revealInFinder}
            onPreview={scan.previewPath}
            onOpen={scan.openPath}
            onCollect={collector.collectItem}
          />

          {scan.volumes.length > 0 && (
            <section className="summary">
              <div className="summary-head">
                <h2>Mounted Volumes</h2>
                <button
                  className="collapse-btn"
                  onClick={() => scan.setVolumesOpen((v) => !v)}
                >
                  {scan.volumesOpen
                    ? "Collapse"
                    : `Expand (${scan.volumes.length})`}
                </button>
              </div>
              {scan.volumesOpen && (
                <div className="summary-list">
                  {scan.volumes.map((volume) => (
                    <div className="summary-row" key={volume.path}>
                      <span className="type-pill dir">VOL</span>
                      <button
                        className="summary-link"
                        onClick={() => scan.setPath(volume.path)}
                        title={volume.path}
                      >
                        {volume.name}
                      </button>
                      <span className="size">
                        Used:{" "}
                        {usedPercent(
                          volume.totalBytes,
                          volume.usedBytes,
                        ).toFixed(1)}
                        %
                      </span>
                      <span className="size">
                        Free: {formatBytes(volume.availableBytes)}
                      </span>
                      <span className="size">
                        Including purgeable:{" "}
                        {formatBytes(volume.availableIncludingPurgeableBytes)}
                      </span>
                      <span className="size">
                        Purgeable:{" "}
                        {volume.purgeableBytes === undefined ||
                        volume.purgeableBytes === null
                          ? "Unavailable"
                          : formatBytes(volume.purgeableBytes)}
                      </span>
                      <span className="size">
                        Total: {formatBytes(volume.totalBytes)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </details>
        <CollectorPanel
          busy={collector.committing}
          items={collector.collectorItems}
          onRemove={(targetPath) =>
            collector.setCollectorItems((prev) =>
              removeCollectorItem(prev, targetPath),
            )
          }
          onClear={() => collector.setCollectorItems([])}
          onMoveToTrash={() => collector.requestCollectorCommit("trash")}
          onPermanentDelete={() =>
            collector.requestCollectorCommit("permanent")
          }
          homePath={scan.homePath}
        />
        {!scan.currentRoot && !scan.loading && (
          <section className="welcome-state">
            <span>◉</span>
            <h2>Your storage, at a glance.</h2>
            <p>
              Choose a folder or a volume, then scan to explore its contents.
            </p>
            <button onClick={scan.chooseFolder}>Choose folder…</button>
          </section>
        )}
      </div>
    </main>
  );
}
