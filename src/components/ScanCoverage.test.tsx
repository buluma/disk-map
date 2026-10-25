import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ScanCoverage } from "./ScanCoverage";
import type { ScanResult } from "../types";
const result: ScanResult = { root: {name:"root",path:"/",size:1,is_dir:true,children:[]}, largestFiles:[],fileTypes:[],skippedPaths:[{path:"/excluded",reason:"Excluded"}],nodes:1,files:0,dirs:1,skipped:300,permissionDenied:0,errors:0,elapsedMs:0 };
it("does not present intentional exclusions as incomplete coverage", () => {
  expect(renderToStaticMarkup(<ScanCoverage result={result} />)).toBe("");
});
it("uses aggregate error counts instead of truncated path samples", () => {
  const html=renderToStaticMarkup(<ScanCoverage result={{...result,permissionDenied:150,errors:2,skippedPaths:[...result.skippedPaths,{path:"/private",reason:"PermissionDenied"}]}} />);
  expect(html).toContain("150"); expect(html).toContain("1 shown of 152");
  expect(html).toContain("/private"); expect(html).not.toContain("/excluded");
  expect(html).toContain("Full Disk Access"); expect(html).toContain("readable items only");
});
