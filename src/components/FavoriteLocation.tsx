import type { FavoriteScan } from "../favorites";
import { formatBytes } from "../utils";
import { useState } from "react";

export function FavoriteLocation({ path, label, onScan, onRename, onRemove, onMove, first, last, scan }: {
  path: string;
  scan?: FavoriteScan;
  first: boolean;
  last: boolean;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
  label: string;
  onScan: () => void;
  onRename: (name: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(label);
  return editing ? (
    <form className="favorite-editor" onSubmit={(event) => {
      event.preventDefault();
      onRename(name);
      setEditing(false);
    }}>
      <input autoFocus aria-label={`Favorite name for ${path}`} value={name}
        placeholder="Folder name" onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Escape") setEditing(false); }} />
      <div>
        <button type="submit">Save</button>
        <button type="button" onClick={() => setEditing(false)}>Cancel</button>
      </div>
    </form>
  ) : (
    <div className="favorite-location">
      <button className="location" title={path} onClick={onScan}>
        <span>☆ {label}</span>
        <small>{scan ? `${formatBytes(scan.bytes)}${scan.partial ? " · partial" : ""} · ${new Date(scan.scannedAt).toLocaleString()}` : "Not scanned yet"}</small>
      </button>
      <details className="favorite-menu">
        <summary aria-label={`Manage ${label}`} title={`Manage ${label}`}>⋯</summary>
        <div>
      <button className="favorite-rename" aria-label={`Rename ${label}`} title={`Rename ${label}`}
        onClick={() => { setName(label); setEditing(true); }}>Rename</button>
          <button disabled={first} onClick={() => onMove(-1)}>Move up</button>
          <button disabled={last} onClick={() => onMove(1)}>Move down</button>
          <button onClick={onRemove}>Remove favorite</button>
        </div>
      </details>
    </div>
  );
}
