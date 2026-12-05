import { otherHiddenBytes, formatBytes } from "../utils";
import type { ScanResult } from "../types";

export function HiddenSpacePanel({
  result,
  reclaiming,
  onReclaim,
}: {
  result: ScanResult;
  reclaiming: boolean;
  onReclaim: () => Promise<void>;
}) {
  let otherHidden = otherHiddenBytes(result.hiddenBytes, result.purgeableBytes);
  const systemRootNote = "The macOS system root can include files from multiple APFS volumes. Scan the Data volume to estimate its unattributed usage.";

  if (result.hiddenBytes == null && result.purgeableBytes == null) {
    return (
      <p className="estimate-note">
        {result.combinedSystemRoot ? systemRootNote : "Volume estimates are unavailable for this scan. Scan a volume root to estimate unattributed usage."}
      </p>
    );
  }

  return (
    <section className="summary">
      <div className="summary-head">
        <h2>Volume Space Estimates</h2>
        <button
          className="collapse-btn"
          onClick={onReclaim}
          disabled={
            reclaiming || !result.purgeableBytes || result.purgeableBytes <= 0
          }
        >
          {reclaiming ? "Reclaiming..." : "Reclaim Purgeable"}
        </button>
      </div>
      <p className="scan-status">Purgeable space is volume-wide. {result.combinedSystemRoot
        ? systemRootNote
        : "Unattributed usage is estimated only for volume-root scans. Snapshots, filesystem metadata, compression, and shared blocks can affect it."}</p>
      <div className="summary-list">
        {result.hiddenBytes != null && (
          <div className="summary-row">
            <span className="type-pill dir">HID</span>
            <span className="summary-name">
              Unattributed volume usage (estimate)
            </span>
            <span className="size">{formatBytes(result.hiddenBytes)}</span>
          </div>
        )}
        {result.purgeableBytes != null && (
          <div className="summary-row">
            <span className="type-pill file">PUR</span>
            <span className="summary-name">Purgeable space</span>
            <span className="size">{formatBytes(result.purgeableBytes)}</span>
          </div>
        )}
        {otherHidden != null && (
          <div className="summary-row">
            <span className="type-pill file">OTH</span>
            <span className="summary-name">
              Other unattributed usage (estimate)
            </span>
            <span className="size">{formatBytes(otherHidden)}</span>
          </div>
        )}
      </div>
    </section>
  );
}
