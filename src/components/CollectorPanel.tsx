import { useState } from "react";
import {
  collectorRisks,
  collectorSummary,
  hasPermanentDeleteBlocker,
  formatBytes,
  type CollectorItem,
} from "../utils";

export function CollectorPanel({
  busy,
  items,
  onRemove,
  onClear,
  onMoveToTrash,
  onPermanentDelete,
  homePath,
}: {
  busy: boolean;
  items: CollectorItem[];
  onRemove: (path: string) => void;
  onClear: () => void;
  onMoveToTrash: () => void;
  onPermanentDelete: () => void;
  homePath?: string;
}) {
  let [expanded, setExpanded] = useState(false);
  let total = collectorSummary(items).bytes;
  let risks = collectorRisks(items, homePath);
  let permanentDeleteBlocked = hasPermanentDeleteBlocker(risks);

  if (!items.length) return null;

  return (
    <section className="summary collector" aria-label="Cleanup tray">
      <div className="summary-head">
        <div>
          <h2>
            Cleanup · {items.length} {items.length === 1 ? "item" : "items"}
          </h2>
          <span>{formatBytes(total)} selected</span>
        </div>
        <div className="button-row">
          <button
            className="collapse-btn"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Hide items" : "Review items"}
          </button>
          <button className="collapse-btn" disabled={busy} onClick={onClear}>
            Clear
          </button>
          <button
            className="collapse-btn"
            disabled={busy}
            onClick={onMoveToTrash}
          >
            Move to Trash
          </button>
          <button
            className="collapse-btn danger"
            onClick={onPermanentDelete}
            disabled={busy || permanentDeleteBlocked}
          >
            Delete Permanently
          </button>
        </div>
      </div>
      <div className="summary-list cleanup-list">
        {risks.length > 0 && (
          <div className="collector-risks">
            {risks.map((risk, index) => (
              <div
                className={`collector-risk ${risk.severity}`}
                key={`${risk.path}-${index}`}
              >
                <strong>
                  {risk.severity === "blocker" ? "Blocked" : "Warning"}
                </strong>
                <span title={risk.path}>{risk.message}</span>
              </div>
            ))}
          </div>
        )}
        {expanded &&
          items.map((item) => (
            <div className="summary-row" key={item.path}>
              <span className={`type-pill ${item.isDir ? "dir" : "file"}`}>
                {item.isDir ? "DIR" : "FILE"}
              </span>
              <span className="summary-name" title={item.path}>
                {item.name}
              </span>
              <span className="size">{formatBytes(item.size)}</span>
              <button
                className="action-btn"
                disabled={busy}
                onClick={() => onRemove(item.path)}
              >
                Remove
              </button>
            </div>
          ))}
        {expanded && (
          <div className="summary-row total-row">
            <span className="summary-name">Total selected</span>
            <span className="size">{formatBytes(total)}</span>
          </div>
        )}
      </div>
    </section>
  );
}
