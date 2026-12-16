import test from 'node:test';
import assert from 'node:assert/strict';
import {rotateBridgeCredential as rotate,revokeBridgeCredential as revoke} from '../src/core/bridge-lifecycle.mjs';
import {verifyBridgeCredential as verify} from '../src/core/bridge-credentials.mjs';
const id='12345678-1234-1234-1234-123456789abc', now=Date.parse('2026-12-16T00:00:00Z');
function fixture(){let record;return {get record(){return record},findPortal:async()=>({id,published:true,is_test:true}),replaceCredential:async r=>{record=r},revokeCredential:async()=>{record={...record,revoked:true}}}}
test('rotation persists digest and mandatory 90 day expiry',async()=>{const r=fixture();const c=await rotate(id,r,()=>now);assert.equal(c.expiresAt,now+90*86400000);assert.ok(verify('Bearer '+c.token,r.record,now));assert.equal(Object.hasOwn(r.record,'token'),false)});
test('rotation invalidates old token',async()=>{const r=fixture();const a=await rotate(id,r,()=>now);const b=await rotate(id,r,()=>now+1);assert.equal(verify('Bearer '+a.token,r.record,now+1),null);assert.ok(verify('Bearer '+b.token,r.record,now+1))});
test('revocation invalidates current token',async()=>{const r=fixture();const a=await rotate(id,r,()=>now);await revoke(id,r);assert.equal(verify('Bearer '+a.token,r.record,now),null)});
test('unpublished or production portals cannot issue tokens',async()=>{const r=fixture();for(const p of [{id,published:false,is_test:true},{id,published:true,is_test:false},null]){r.findPortal=async()=>p;await assert.rejects(rotate(id,r,()=>now));}assert.equal(r.record,undefined)});
test('failed persistence does not return credential',async()=>{const r=fixture();r.replaceCredential=async()=>{throw Error('db failure')};await assert.rejects(rotate(id,r,()=>now))});
test('invalid portal cannot be revoked',async()=>{await assert.rejects(revoke('bad',fixture()))});
