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
