import { expect, it } from "vitest";
import { parseSnapshots, recordSnapshot } from "./scanComparison";
import type { ScanResult } from "./types";
const result: ScanResult = {root:{name:"root",path:"/root",size:20,is_dir:true,children:[{name:"a",path:"/root/a",size:20,is_dir:true,children:[]}]},largestFiles:[],fileTypes:[],skippedPaths:[],nodes:2,files:0,dirs:2,skipped:0,permissionDenied:0,errors:0,elapsedMs:1};
it("persists a bounded baseline and compares growth and removed children",()=>{
 const first=recordSnapshot({},"/root",result,[".git"],4,1000);
 expect(first.view.comparison).toBeUndefined();
 const second=recordSnapshot(parseSnapshots(JSON.stringify(first.store)),"/root",{...result,root:{...result.root,size:30,children:[{name:"b",path:"/root/b",size:30,is_dir:true,children:[]}]}},[".git"],4,2000);
 expect(second.view.comparison).toEqual({previousAt:1000,delta:10,changes:[{path:"/root/b",delta:30},{path:"/root/a",delta:-20}]});
});
it("does not compare changed options or incomplete coverage",()=>{
 const first=recordSnapshot({},"/root",result,[],4,1000);
 expect(recordSnapshot(first.store,"/root",result,["cache"],4,2000).view.comparison).toBeUndefined();
 expect(recordSnapshot(first.store,"/root",{...result,permissionDenied:1},[],4,2000).store).toEqual({});
 expect(recordSnapshot({},"/root",result,[],4,3000).view.comparison).toBeUndefined();
});
it("bounds storage and rejects malformed snapshots",()=>{
 expect(parseSnapshots('{"/root":{"path":"/root","children":[]}}')).toEqual({});
 let store={};for(let i=1;i<=30;i++) store=recordSnapshot(store,`/${i}`,result,[],4,i).store;
 expect(Object.keys(store)).toHaveLength(20);
});
