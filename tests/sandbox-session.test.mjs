import {test} from "node:test";
import assert from "node:assert/strict";
import {parseSandboxResponse,sandboxSeconds} from "../src/core/sandbox-session.mjs";
const start="2026-12-16T20:00:00.000Z",end="2026-12-16T20:15:00.000Z",now="2026-12-16T20:00:01.000Z";
const active={state:"active",preview_used:3,starts_at:start,ends_at:end,server_now:now,next_preview_at:null};
const idle={state:"ready",preview_used:0,starts_at:null,ends_at:null,server_now:now,next_preview_at:null};
const parse=(row)=>parseSandboxResponse([row],100,200);
test("third active session is recoverable without another activation",()=>{const s=parse(active);assert.equal(s.used,3);assert.equal(sandboxSeconds(s,200),899);});
test("round-trip latency deducted and hard expiry fails closed",()=>{const s=parse({...active,server_now:"2026-12-16T20:14:58.000Z"});assert.equal(sandboxSeconds(s,200),2);assert.equal(sandboxSeconds(s,2100),0);});
test("server lease expires before a stale client can keep showing sandbox",()=>{const s=parse(active);assert.ok(sandboxSeconds(s,20099)>0);assert.equal(sandboxSeconds(s,20100),0);});
test("empty, duplicate and malformed RPC responses fail closed",()=>{for(const a of [null,[],[active,active],{},[{...active,preview_used:4}],[{...active,ends_at:"bad"}]])assert.equal(parseSandboxResponse(a,100,200),null);});
test("reject altered or expired time windows",()=>{assert.equal(parse({...active,ends_at:"2026-12-16T20:16:00.000Z"}),null);assert.equal(parse({...active,server_now:end}),null);assert.equal(parse({...active,server_now:"2026-12-16T19:59:59.000Z"}),null);});
test("ready does not count as active and exhausted never becomes ready",()=>{assert.equal(sandboxSeconds(parse(idle),200),0);assert.equal(parse({...idle,preview_used:3}),null);assert.equal(parse({...idle,state:"exhausted",preview_used:3}).state,"exhausted");});
test("cooldown must have a valid future server date and usage",()=>{assert.equal(parse({...idle,state:"cooldown",preview_used:1,next_preview_at:"2026-12-17T20:00:00.000Z"}).state,"cooldown");assert.equal(parse({...idle,state:"cooldown",preview_used:1,next_preview_at:start}),null);});
test("slow, reversed or absent timing cannot admit a session",()=>{assert.equal(parseSandboxResponse([active],100,8101),null);assert.equal(parseSandboxResponse([active],200,100),null);assert.equal(sandboxSeconds(null,0),0);});

test("courtesy is separate from the three normal attempts and can be ready",()=>{
 const s=parse({...idle,preview_used:3,courtesy_available:1,courtesy_used:0});
 assert.equal(s.state,"ready");assert.equal(s.used,3);assert.equal(s.courtesyAvailable,1);
});
test("courtesy cooldown still requires a future timestamp",()=>{
 const r={...idle,state:"cooldown",preview_used:3,courtesy_available:1,courtesy_used:1,next_preview_at:"2026-12-17T20:00:00.000Z"};
 assert.equal(parse(r).state,"cooldown");assert.equal(parse({...r,next_preview_at:start}),null);
});
test("consumed second courtesy is an active session with normal quota unchanged",()=>{
 const s=parse({...active,courtesy_available:0,courtesy_used:2});
 assert.equal(s.used,3);assert.equal(s.courtesyUsed,2);assert.ok(sandboxSeconds(s,200)>0);
});
test("malformed or excessive courtesy balances fail closed",()=>{
 for(const patch of [{courtesy_available:2,courtesy_used:0},{courtesy_available:1,courtesy_used:2},{courtesy_available:0,courtesy_used:3},{courtesy_available:1},{courtesy_available:-1,courtesy_used:0}]) assert.equal(parse({...active,...patch}),null);
 assert.equal(parse({...idle,courtesy_available:1,courtesy_used:0}),null);
 assert.equal(parse({...idle,state:"exhausted",preview_used:3,courtesy_available:1,courtesy_used:0}),null);
});
