import { describe, expect, it } from "vitest";
import { buildStorageColors, formatElapsed } from "./storageColors";
import type { DiskNode } from "./utils";

const root: DiskNode = {
  name: "root",
  path: "/root",
  size: 100,
  is_dir: true,
  children: [
    {
      name: "a",
      path: "/root/a",
      size: 60,
      is_dir: true,
      children: [
        {
          name: "data",
          path: "/root/a/data",
          size: 60,
          is_dir: false,
          children: [],
        },
      ],
    },
    { name: "b", path: "/root/b", size: 40, is_dir: false, children: [] },
  ],
};
describe("storage colors", () => {
  it("preserves branch colors when sibling order or unrelated branches change", () => {
    let original = buildStorageColors(root);
    let reordered = buildStorageColors({
      ...root,
      children: [...root.children].reverse(),
    });
    let filtered = buildStorageColors({
      ...root,
      children: root.children.slice(0, 1),
    });
    expect(reordered.get("/root/a")).toBe(original.get("/root/a"));
    expect(filtered.get("/root/a/data")).toBe(original.get("/root/a/data"));
    expect(original.get("/root/a/data")?.split(" ")[0]).toBe(
      original.get("/root/a")?.split(" ")[0],
    );
    expect(original.get("/root/a/data")).not.toBe(original.get("/root/a"));
  });
});
describe("elapsed time", () => {
  it.each([
    [0, "0s"],
    [-1000, "0s"],
    [59499, "59s"],
    [59500, "1m 0s"],
    [67266, "1m 7s"],
    [3600000, "1h 0m"],
  ])("formats %i ms as %s", (ms, expected) =>
    expect(formatElapsed(ms as number)).toBe(expected),
  );
});
