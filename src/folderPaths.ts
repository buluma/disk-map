/** Normalize spelling without resolving symlinks or changing dot-component semantics. */
export function normalizeFolderPath(input: string, home: string): string {
  let path = input.trim();
  if (!path) return "";
  if (path === "~" || path.startsWith("~/")) {
    if (!home) throw new Error("Home folder is not available yet. Try again or enter a full path.");
    path = home.replace(/\/+$/, "") + path.slice(1);
  } else if (path.startsWith("~")) {
    throw new Error("Use ~ for your home folder, or enter the full folder path. ~user paths are not supported.");
  }
  if (path.startsWith("/")) return path.replace(/\/{2,}/g, "/").replace(/\/+$/, "") || "/";
  // Keep Windows drive and UNC roots intact.
  if (/^[a-z]:[\\/]/i.test(path)) return path.replace(/\\/g, "/").replace(/\/{2,}/g, "/").replace(/\/+$/, "") + (/^[a-z]:$/i.test(path.replace(/[\\/]+$/, "")) ? "/" : "");
  if (path.startsWith("\\\\")) return path.replace(/\\+$/, "");
  throw new Error("Enter a full folder path, or start with ~/ for your home folder.");
}

export function tryNormalizeFolderPath(input: string, home: string): string {
  try { return normalizeFolderPath(input, home); } catch { return input.trim(); }
}
