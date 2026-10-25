import { Fragment, type ReactNode, useState } from "react";
import { formatBytes, type DiskNode } from "../utils";

export function FolderTable({
  root,
  selectedPath,
  onSelect,
  onFocusDirectory,
  colors,
  hoveredPath,
  onHover,
}: {
  root: DiskNode;
  selectedPath?: string;
  colors: Map<string, string>;
  hoveredPath: string | null;
  onHover: (path: string | null) => void;
  onSelect: (node: DiskNode) => void;
  onFocusDirectory: (path: string) => void;
}) {
  let [sort, setSort] = useState<"size" | "name">("size");
  let [ascending, setAscending] = useState(false);
  let [expanded, setExpanded] = useState<Set<string>>(new Set());
  function changeSort(next: "size" | "name") {
    setAscending(next === sort ? !ascending : next === "name");
    setSort(next);
  }
  function toggle(path: string) {
    setExpanded((previous) => {
      let next = new Set(previous);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }
  function rows(nodes: DiskNode[], depth: number): ReactNode {
    return [...nodes]
      .sort((a, b) => {
        let result =
          sort === "size" ? a.size - b.size : a.name.localeCompare(b.name);
        return (ascending ? result : -result) || a.path.localeCompare(b.path);
      })
      .map((node) => (
        <Fragment key={node.path}>
          <tr
            className={`${selectedPath === node.path ? "selected" : ""} ${hoveredPath === node.path ? "linked-hover" : ""}`}
            onMouseEnter={() => onHover(node.path)}
            onMouseLeave={() => onHover(null)}
            onClick={() => onSelect(node)}
            onDoubleClick={() => node.is_dir && onFocusDirectory(node.path)}
          >
            <td style={{ paddingLeft: 12 + depth * 16 }}>
              <div className="folder-name">
                <button
                  className="disclosure"
                  disabled={!node.children.length}
                  aria-label={`${expanded.has(node.path) ? "Collapse" : "Expand"} ${node.name}`}
                  aria-expanded={
                    node.children.length ? expanded.has(node.path) : undefined
                  }
                  onClick={(event) => {
                    event.stopPropagation();
                    toggle(node.path);
                  }}
                >
                  {node.children.length
                    ? expanded.has(node.path)
                      ? "⌄"
                      : "›"
                    : "·"}
                </button>
                <svg
                  className="file-icon"
                  style={{ color: colors.get(node.path) }}
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  {node.is_dir ? (
                    <path d="M2 5h6l2 2h8v10H2z" />
                  ) : (
                    <path d="M5 2h7l4 4v12H5z M12 2v5h4" />
                  )}
                </svg>
                <button
                  className="item-name"
                  aria-pressed={selectedPath === node.path}
                  onClick={() => onSelect(node)}
                  onFocus={() => onHover(node.path)}
                  onBlur={() => onHover(null)}
                  onKeyDown={(event) => {
                    if (
                      node.children.length &&
                      (event.key === "ArrowRight" || event.key === "ArrowLeft")
                    ) {
                      event.preventDefault();
                      let shouldOpen = event.key === "ArrowRight";
                      if (expanded.has(node.path) !== shouldOpen)
                        toggle(node.path);
                    }
                  }}
                  title={node.path}
                >
                  {node.name || "/"}
                </button>
              </div>
            </td>
            <td className="folder-size">{formatBytes(node.size)}</td>
            <td className="share-cell">
              <div className="size-track">
                <div
                  style={{
                    background: colors.get(node.path),
                    width: `${root.size ? Math.min(100, (node.size / root.size) * 100) : 0}%`,
                  }}
                />
              </div>
              <span>
                {root.size ? ((node.size / root.size) * 100).toFixed(1) : "0.0"}
                %
              </span>
            </td>
          </tr>
          {expanded.has(node.path) && rows(node.children, depth + 1)}
        </Fragment>
      ));
  }
  return (
    <section className="folder-panel" aria-label="Folder browser">
      <div className="panel-heading">
        <h2>Files & folders</h2>
        <button
          className="action-btn"
          onClick={() => onSelect(root)}
          title={root.path}
        >
          Current folder
        </button>
      </div>
      <div className="folder-scroll">
        <table className="folder-table">
          <colgroup>
            <col />
            <col style={{ width: 100 }} />
            <col style={{ width: 120 }} />
          </colgroup>
          <thead>
            <tr>
              <th
                aria-sort={
                  sort === "name"
                    ? ascending
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                <button onClick={() => changeSort("name")}>
                  Name {sort === "name" && (ascending ? "↑" : "↓")}
                </button>
              </th>
              <th
                aria-sort={
                  sort === "size"
                    ? ascending
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                <button onClick={() => changeSort("size")}>
                  Size {sort === "size" && (ascending ? "↑" : "↓")}
                </button>
              </th>
              <th>Share</th>
            </tr>
          </thead>
          <tbody>
            {rows(root.children.length ? root.children : [root], 0)}
          </tbody>
        </table>
      </div>
      {!root.children.length && root.is_dir && (
        <p className="table-note">
          No deeper entries retained. Increase display depth and rescan to
          explore further.
        </p>
      )}
    </section>
  );
}
