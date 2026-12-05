import { formatBytes, type DiskNode } from "../utils";

export function ItemInspector({
  node,
  total,
  onReveal,
  onPreview,
  onOpen,
  onCollect,
  onFocusDirectory,
  onTerminal,
}: {
  node: DiskNode | null;
  total: number;
  onReveal: (path: string) => Promise<void>;
  onPreview: (path: string) => Promise<void>;
  onOpen: (path: string) => Promise<void>;
  onCollect: (node: DiskNode) => void;
  onFocusDirectory: (path: string) => void;
  onTerminal: (path: string, elevated: boolean) => void;
}) {
  if (!node)
    return (
      <section
        className="item-inspector inspector-empty"
        aria-label="Selected item"
      >
        Select a file or folder to see its details and actions.
      </section>
    );
  return (
    <section className="item-inspector" aria-label="Selected item">
      <div className="inspector-details">
        <strong>{node.name || "/"}</strong>
        <span className="inspector-path" title={node.path}>
          {node.path}
        </span>
        <span>
          {formatBytes(node.size)} ·{" "}
          {total ? ((node.size / total) * 100).toFixed(1) : "0.0"}% of scanned
          folder · {node.is_dir ? "Folder" : "File"}
        </span>
      </div>
      <div className="inspector-actions">
        {node.is_dir && (
          <button
            className="action-btn"
            onClick={() => onFocusDirectory(node.path)}
          >
            {node.children_truncated ? "Scan this folder" : "Focus here"}
          </button>
        )}
        <button className="action-btn" onClick={() => onReveal(node.path)}>
          Reveal
        </button>
        <button className="action-btn" onClick={() => onPreview(node.path)}>
          Preview
        </button>
        <button className="action-btn" onClick={() => onOpen(node.path)}>
          Open
        </button>
        {node.is_dir && (
          <details className="more-actions" key={node.path}>
            <summary>More actions</summary>
            <div>
              <button onClick={() => onTerminal(node.path, false)}>
                Open terminal
              </button>
              <button onClick={() => onTerminal(node.path, true)}>
                Open root terminal…
              </button>
            </div>
          </details>
        )}
        <button className="primary-action" onClick={() => onCollect(node)}>
          Add to cleanup
        </button>
      </div>
    </section>
  );
}
