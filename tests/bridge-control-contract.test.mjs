import test from "node:test";
import assert from "node:assert/strict";
import {parseBridgeControl} from "../src/core/bridge-control-contract.mjs";
const id="889b5fdc-58ef-429f-a920-a4bb6d783648";
const event={id:"10000000-0000-4000-8000-000000000001",actor_id:"10000000-0000-4000-8000-000000000002",actor:"Admin",issued_at:"2026-12-16T20:50:00.123456+00:00",reason:"QA voluntary revoke",created_at:"2026-12-16T21:00:00+00:00"};
const active={portal_id:id,status:"active",published:true,issued_at:event.issued_at,expires_at:"2026-12-23T20:50:00+00:00",server_now:"2026-12-16T21:00:00+00:00",last_window_at:"2026-12-16T20:59:00+00:00",last_window_reads:5,history:[]};
const parse=(x)=>parseBridgeControl([x],id);
test("preserves the exact credential generation",()=>assert.equal(parse(active).issued_at,event.issued_at));
test("valid unissued, revoked and expired states",()=>{
 assert.ok(parse({...active,status:"unissued",issued_at:null,expires_at:null,last_window_at:null,last_window_reads:null}));
 assert.ok(parse({...active,status:"revoked",history:[event]}));
 assert.ok(parse({...active,status:"expired",expires_at:"2026-12-16T20:55:00+00:00"}));
});
test("rejects missing and wrong portal response",()=>{
 assert.equal(parseBridgeControl([],id),null);
 assert.equal(parseBridgeControl([active,active],id),null);
 assert.equal(parse({...active,portal_id:event.id}),null);
});
test("rejects unexpected credential fields even in history",()=>{
 assert.equal(parse({...active,secret_digest:"x"}),null);
 assert.equal(parse({...active,history:[{...event,secret:"x"}]}),null);
});
test("rejects inconsistent status or timestamps",()=>{
 for(const patch of [{published:1},{status:"unknown"},{issued_at:"2026"},{expires_at:"2020-01-01T00:00:00Z"},{status:"expired"},{status:"unissued"}])assert.equal(parse({...active,...patch}),null);
});
test("rejects malformed counters and audit events",()=>{
 for(const patch of [{last_window_reads:61},{last_window_reads:0},{last_window_at:null},{last_window_reads:null},{history:[event,event]},{history:[{...event,reason:"x"}]},{history:[{...event,created_at:"invalid"}]}])assert.equal(parse({...active,...patch}),null);
});
