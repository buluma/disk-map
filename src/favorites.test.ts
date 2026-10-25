import { describe, expect, it } from "vitest";
import { favoriteLabel, parseFavoriteNames, parseFavoritePaths, renameFavorite } from "./favorites";

describe("favorite names", () => {
  it("keeps existing path-only favorites using their basename", () => {
    expect(favoriteLabel("/Users/me/Library/Caches", parseFavoriteNames(null))).toBe("Caches");
    expect(favoriteLabel("/", {})).toBe("/");
    const paths = ["/bun/cache", "/other/cache"];
    expect(parseFavoritePaths(JSON.stringify(paths))).toEqual(paths);
  });
  it("persists distinct names for folders sharing a basename", () => {
    let names = renameFavorite({}, "/bun/cache", " Bun cache ");
    names = renameFavorite(names, "/other/cache", "Other cache");
    const restored = parseFavoriteNames(JSON.stringify(names));
    expect(favoriteLabel("/bun/cache", restored)).toBe("Bun cache");
    expect(favoriteLabel("/other/cache", restored)).toBe("Other cache");
    expect(favoriteLabel("/bun/cache", renameFavorite(restored, "/bun/cache", ""))).toBe("cache");
  });
  it("ignores malformed saved names", () => {
    for (const stored of ["invalid", "[]", "null"]) expect(parseFavoriteNames(stored)).toEqual({});
    expect(parseFavoriteNames('{"/a":1,"/b":" ","/c":"Cache"}')).toEqual({"/c":"Cache"});
  });
});
