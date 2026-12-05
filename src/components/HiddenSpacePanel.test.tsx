import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HiddenSpacePanel } from "./HiddenSpacePanel";
import type { ScanResult } from "../types";

const base: ScanResult = {
  root: { name: "root", path: "/", size: 0, is_dir: true, children: [] },
  largestFiles: [],
  fileTypes: [],
  skippedPaths: [],
  nodes: 1,
  files: 0,
  dirs: 1,
  skipped: 0,
  permissionDenied: 0,
  errors: 0,
  elapsedMs: 0,
};
function render(extra: Partial<ScanResult>) {
  return renderToStaticMarkup(
    <HiddenSpacePanel
      result={{ ...base, ...extra }}
      reclaiming={false}
      onReclaim={async () => {}}
    />,
  );
}
describe("volume estimates", () => {
  it("collapses null estimates into one explanation", () => {
    let html = render({ hiddenBytes: null, purgeableBytes: null });
    expect(html).toContain("estimate-note");
    expect(html).not.toContain("summary-row");
    expect(html).not.toContain("Reclaim Purgeable");
  });
  it("keeps known zero estimates visible", () => {
    let html = render({ hiddenBytes: 0, purgeableBytes: 0 });
    expect(html).toContain("Unattributed volume usage");
    expect(html).toContain("0 B");
    expect(html).toContain("disabled");
    expect(html).not.toContain("Unavailable");
  });
  it("directs scans of the combined macOS root to the Data volume", () => {
    expect(render({ combinedSystemRoot: true })).toContain("Scan the Data volume");
    expect(render({ combinedSystemRoot: true, purgeableBytes: 1024 })).toContain("Scan the Data volume");
  });
  it("shows known purgeable space without unavailable estimate rows", () => {
    let html = render({ hiddenBytes: null, purgeableBytes: 1024 });
    expect(html).toContain("1.00 KB");
    expect(html).not.toContain("Unattributed volume usage (estimate)");
    expect(html).not.toContain("Other unattributed usage");
    expect(html).not.toContain("Unavailable");
  });
});
