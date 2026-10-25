export function favoriteLabel(path: string, names: Record<string, string>): string {
  return names[path]?.trim() || path.split("/").filter(Boolean).pop() || "/";
}

export function parseFavoriteNames(stored: string | null): Record<string, string> {
  try {
    const value: unknown = JSON.parse(stored ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] =>
      typeof entry[1] === "string" && Boolean(entry[1].trim()),
    ));
  } catch { return {}; }
}

export function renameFavorite(names: Record<string, string>, path: string, name: string): Record<string, string> {
  const next = { ...names };
  if (name.trim()) next[path] = name.trim();
  else delete next[path];
  return next;
}

export function parseFavoritePaths(stored: string | null): string[] {
  try {
    const value: unknown = JSON.parse(stored ?? "[]");
    return Array.isArray(value) ? value.filter((path): path is string => typeof path === "string") : [];
  } catch { return []; }
}

export function moveFavorite(paths: string[], path: string, direction: -1 | 1): string[] {
  const index = paths.indexOf(path), destination = index + direction;
  if (index < 0 || destination < 0 || destination >= paths.length) return paths;
  const next = [...paths];
  [next[index], next[destination]] = [next[destination], next[index]];
  return next;
}

export type FavoriteScan = { bytes: number; scannedAt: number; partial: boolean };
export function parseFavoriteScans(stored: string | null): Record<string, FavoriteScan> {
  try {
    const value = JSON.parse(stored ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, FavoriteScan] => {
      const item = entry[1] as FavoriteScan | null;
      return Boolean(item && Number.isFinite(item.bytes) && item.bytes >= 0 && Number.isFinite(item.scannedAt) && item.scannedAt > 0 && typeof item.partial === "boolean");
    }).sort((a,b) => b[1].scannedAt - a[1].scannedAt).slice(0,100));
  } catch { return {}; }
}
