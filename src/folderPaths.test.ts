import { expect, it } from "vitest";
import { normalizeFolderPath } from "./folderPaths";
it("expands home paths and normalizes spelling without resolving symlinks", () => {
  expect(normalizeFolderPath(" ~/Library//Caches/ ", "/Users/me/")).toBe("/Users/me/Library/Caches");
  expect(normalizeFolderPath("~", "/Users/me")).toBe("/Users/me");
  expect(normalizeFolderPath("///", "")).toBe("/");
  expect(normalizeFolderPath("/link/../folder/", "")).toBe("/link/../folder");
  expect(normalizeFolderPath("C:\\", "")).toBe("C:/");
  expect(normalizeFolderPath("C:\\Users\\me\\", "")).toBe("C:/Users/me");
});
it("reports unsupported or unresolved paths and accepts empty input", () => {
  expect(normalizeFolderPath(" ", "")).toBe("");
  expect(() => normalizeFolderPath("~/cache", "")).toThrow("Home folder");
  expect(() => normalizeFolderPath("~other/cache", "/home/me")).toThrow("~user");
  expect(() => normalizeFolderPath("relative", "")).toThrow("full folder path");
});
