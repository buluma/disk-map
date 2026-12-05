import { expect, it } from "vitest";
import { containsPath, runCleanup } from "./cleanup";
it("reports partial cleanup and measures a volume once after removal", async()=>{
 let removed=false;
 const outcome=await runCleanup(["/a","/b"],"trash",async path=>{if(path==="/b") throw Error("denied"); removed=true;},async()=>({path:"/",availableBytes:removed?110:100}));
 expect(outcome.succeeded).toEqual(["/a"]);expect(outcome.failures[0].path).toBe("/b");
 expect(outcome.volumeChanges).toEqual([{path:"/",delta:10}]);expect(outcome.action).toBe("trash");
});
it("does not block cleanup when measurements fail",async()=>{
 const outcome=await runCleanup(["/a"],"permanent",async()=>{},async()=>{throw Error("unavailable");});
 expect(outcome.succeeded).toEqual(["/a"]);expect(outcome.measurementIncomplete).toBe(true);
});
it("preserves negative observed changes and separates volumes",async()=>{
 const reads=new Map<string,number>();
 const outcome=await runCleanup(["/a","/external"],"permanent",async()=>{},async path=>{const mount=path==="/external"?"/external":"/";const count=reads.get(mount)??0;reads.set(mount,count+1);return {path:mount,availableBytes:count?90:100};});
 expect(outcome.volumeChanges).toEqual([{path:"/",delta:-10},{path:"/external",delta:-10}]);
});
it("matches cleanup descendants without matching sibling prefixes",()=>{
 expect(containsPath("/cache","/cache/file")).toBe(true);
 expect(containsPath("/cache","/cache-other")).toBe(false);
 expect(containsPath("/","/cache")).toBe(true);
});

it("includes a failed recursive removal in the paths that need a scan refresh", async () => {
  let removedChild = false;
  const outcome = await runCleanup(["/parent/folder"], "permanent", async () => {
    removedChild = true;
    throw Error("could not remove another child");
  }, async () => ({ path: "/", availableBytes: removedChild ? 110 : 100 }));
  expect(outcome.succeeded).toEqual([]);
  expect(outcome.failures).toHaveLength(1);
  expect(outcome.affectedPaths).toEqual(["/parent/folder"]);
});
