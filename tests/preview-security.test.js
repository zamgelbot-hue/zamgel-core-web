import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const config=JSON.parse(readFileSync(new URL("../vercel.json",import.meta.url),"utf8"));
test("both private entry routes and trailing slashes configure protective response headers",()=>{
 for(const path of ["/business-center","/business-center/","/client-portal","/client-portal/"]){
  const rule=config.headers.find(r=>r.source===path);assert.ok(rule,path);
  const h=Object.fromEntries(rule.headers.map(x=>[x.key.toLowerCase(),x.value]));
  assert.equal(h["cache-control"],"private, no-store");assert.equal(h["x-frame-options"],"DENY");assert.equal(h["x-content-type-options"],"nosniff");assert.equal(h["referrer-policy"],"no-referrer");assert.equal(h["x-robots-tag"],"noindex, nofollow");
 }
});
test("private header rules do not target commercial pages and SPA rewrite stays intact",()=>{
 assert.deepEqual(config.headers.map(x=>x.source).sort(),["/business-center","/business-center/","/client-portal","/client-portal/"].sort());
 assert.ok(config.rewrites.some(r=>r.source==="/((?!api/).*)"&&r.destination==="/"));
});
