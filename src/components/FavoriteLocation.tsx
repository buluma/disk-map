import { useState } from "react";

export function FavoriteLocation({ path, label, onScan, onRename }: {
  path: string;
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
      <button className="location" title={path} onClick={onScan}>☆ {label}</button>
      <button className="favorite-rename" aria-label={`Rename ${label}`} title={`Rename ${label}`}
        onClick={() => { setName(label); setEditing(true); }}>Rename</button>
    </div>
  );
}
