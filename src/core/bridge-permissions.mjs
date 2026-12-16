// Transport-independent server handler. Repositories must use trusted server-side data.
import {parseBridgeAuthorization,verifyBridgeCredential} from './bridge-credentials.mjs';
import {resolvePortalModules} from './module-portal-adapter.mjs';
const response=(status,body)=>({status,headers:{'Cache-Control':'no-store','Content-Type':'application/json'},body});
export async function readBridgePermissions({method,authorization},repository,clock=Date.now){
 if(method!=='GET') return response(405,{error:'method_not_allowed'});
 const parsed=parseBridgeAuthorization(authorization);
 if(!parsed) return response(401,{error:'unauthorized'});
 try{
  const record=await repository.findCredential(parsed.portalId);
  const identity=verifyBridgeCredential(authorization,record,clock());
  if(!identity) return response(401,{error:'unauthorized'});
  const portal=await repository.findPortal(identity.portalId);
  if(!portal||portal.id!==identity.portalId||portal.is_test!==true||portal.published!==true) return response(403,{error:'unavailable'});
  const rows=await repository.findModuleRows(identity.portalId);
  if(!Array.isArray(rows)) return response(503,{error:'unavailable'});
  const now=clock();
  // Re-read credentials after database lookups to reduce the revocation race.
  const current=await repository.findCredential(identity.portalId);
  if(!verifyBridgeCredential(authorization,current,clock())) return response(401,{error:'unauthorized'});
  return response(200,{version:1,portalId:identity.portalId,modules:resolvePortalModules(identity.portalId,rows,now),checkedAt:new Date(now).toISOString()});
 }catch{
  return response(503,{error:'unavailable'});
 }
}
