// Server-only PostgREST adapter. Never import into the browser bundle.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function createBridgeRepository({url,serviceKey,fetchImpl=fetch}){
 const base=new URL(url);
 if(base.protocol!=='https:'||base.username||base.password||base.pathname!=='/'||base.search||base.hash||!serviceKey)throw Error('Invalid bridge configuration');
 async function request(table,params,method='GET',body,prefer){
  const target=new URL('/rest/v1/'+table,base);
  for(const [k,v] of Object.entries(params))target.searchParams.set(k,v);
  const res=await fetchImpl(target,{method,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000),headers:{apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Content-Type':'application/json',...(prefer?{Prefer:prefer}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!res.ok)throw Error('Bridge database unavailable');
  if(res.status===204)return null;
  return res.json();
 }
 const filter=id=>{if(typeof id!=='string'||!UUID.test(id))throw Error('Invalid portal');return 'eq.'+id};
 const one=rows=>{if(!Array.isArray(rows)||rows.length>1)throw Error('Unexpected database response');return rows[0]??null};
 return {
  async findCredential(id){const r=one(await request('zc_bridge_credentials',{portal_id:filter(id),select:'portal_id,secret_digest,revoked,is_test,expires_at',limit:'2'}));return r?{portalId:r.portal_id,secretDigest:r.secret_digest,revoked:r.revoked,isTest:r.is_test,expiresAt:typeof r.expires_at==='string'?Date.parse(r.expires_at):NaN}:null},
  async findPortal(id){return one(await request('zc_portal_projects',{id:filter(id),select:'id,is_test,published',limit:'2'}))},
  async findModuleRows(id){return request('zc_module_status',{portal_id:filter(id),select:'portal_id,module_key,status,effective_status,billing,valid_until,visible,is_test,test_entitled'})},
  async replaceCredential(r){filter(r.portalId);if(r.isTest!==true||r.revoked!==false)throw Error('Invalid credential');await request('zc_bridge_credentials',{on_conflict:'portal_id'},'POST',{portal_id:r.portalId,secret_digest:r.secretDigest,revoked:false,is_test:true,issued_at:new Date(r.issuedAt).toISOString(),expires_at:new Date(r.expiresAt).toISOString()},'resolution=merge-duplicates,return=minimal')},
  async revokeCredential(id){await request('zc_bridge_credentials',{portal_id:filter(id),is_test:'eq.true'},'PATCH',{revoked:true},'return=minimal')}
 };
}
