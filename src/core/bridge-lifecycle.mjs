import {issueBridgeCredential} from './bridge-credentials.mjs';
const DAY=86400000;
export async function rotateBridgeCredential(portalId,repository,clock=Date.now){
 const now=clock();
 if(!Number.isSafeInteger(now)||now<0)throw new Error('Invalid clock');
 const portal=await repository.findPortal(portalId);
 if(!portal||portal.id!==portalId||portal.is_test!==true||portal.published!==true)throw new Error('Unavailable portal');
 const issued=issueBridgeCredential(portalId);
 const expiresAt=now+90*DAY;
 await repository.replaceCredential({...issued.record,issuedAt:now,expiresAt});
 return {token:issued.token,expiresAt};
}
export async function revokeBridgeCredential(portalId,repository){
 if(typeof portalId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(portalId))throw new Error('Invalid portal');
 await repository.revokeCredential(portalId);
}
// These functions are internal only. Callers must authorize staff before invoking.
