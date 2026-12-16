import test from 'node:test';
import assert from 'node:assert/strict';
import {issueBridgeCredential} from '../src/core/bridge-credentials.mjs';
import {readBridgePermissions as read} from '../src/core/bridge-permissions.mjs';
const id='12345678-1234-1234-1234-123456789abc',other='12345678-1234-1234-1234-123456789abd';
const now=Date.parse('2026-12-16T00:00:00Z');
function fixture(){
 const c=issueBridgeCredential(id);
 const req={method:'GET',authorization:'Bearer '+c.token};
 const row={portal_id:id,module_key:'catalog',status:'active',effective_status:'active',billing:'included',valid_until:null,visible:true,is_test:true,test_entitled:true,price_cents:1000};
 const repo={findCredential:async()=>c.record,findPortal:async()=>({id,is_test:true,published:true}),findModuleRows:async()=>[row]};
 return {req,repo,c,row};
}
test('returns minimal permissions without commercial fields',async()=>{const {req,repo}=fixture();const r=await read(req,repo,()=>now);assert.equal(r.status,200);assert.equal(r.body.modules.catalog,true);assert.equal(r.body.modules.inventory,false);assert.equal(r.headers['Cache-Control'],'no-store');assert.deepEqual(Object.keys(r.body).sort(),['checkedAt','modules','portalId','version']);});
test('invalid credentials never query portal',async()=>{const {req,repo}=fixture();repo.findPortal=async()=>{throw Error('unexpected')};assert.equal((await read({...req,authorization:'bad'},repo)).status,401)});
test('wrong portal and unpublished portal denied',async()=>{const {req,repo}=fixture();for(const portal of [{id:other,is_test:true,published:true},{id,is_test:true,published:false},{id,is_test:false,published:true}]){repo.findPortal=async()=>portal;assert.equal((await read(req,repo)).status,403)}});
test('cross-portal module rows ignored',async()=>{const {req,repo,row}=fixture();repo.findModuleRows=async()=>[{...row,portal_id:other}];assert.equal((await read(req,repo,()=>now)).body.modules.catalog,false)});
test('revocation during lookup denied',async()=>{const {req,repo,c}=fixture();let n=0;repo.findCredential=async()=>++n===1?c.record:{...c.record,revoked:true};assert.equal((await read(req,repo)).status,401)});
test('database errors fail closed',async()=>{const {req,repo}=fixture();repo.findModuleRows=async()=>{throw Error('private details')};assert.deepEqual((await read(req,repo)).body,{error:'unavailable'})});
test('unsupported method denied',async()=>{const {req,repo}=fixture();assert.equal((await read({...req,method:'POST'},repo)).status,405)});
