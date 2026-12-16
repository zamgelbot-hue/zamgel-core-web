// V0.5C: pure policy for existing zc_module_offers, not an authorization endpoint.
import {MODULE_REGISTRY,TRIAL_DAYS} from './module-registry.mjs';
import {resolvePortalModules} from './module-portal-adapter.mjs';
const DAY=86400000;
const keys=Object.freeze({catalog:'catalog',inventory:'inventory',inquiryDraft:'inquiry_draft'});
const validTime=t=>Number.isSafeInteger(t)&&t>=0&&t<=8640000000000000-TRIAL_DAYS*DAY;
export function planLicenseChange({portalId,moduleKey,rows,action,now,trialUsed,days,validUntil}){
 if(typeof portalId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(portalId)||!validTime(now)||!Array.isArray(rows)||!Object.hasOwn(keys,moduleKey))throw Error('Invalid license context');
 const matches=rows.filter(r=>r?.portal_id===portalId&&r.module_key===keys[moduleKey]);
 const r=matches.length===1?matches[0]:null;
 if(!r||r.is_test!==true||r.visible!==true||!['available','trial','active','suspended'].includes(r.status))throw Error('Unavailable offer');
 const deps=MODULE_REGISTRY.find(m=>m.key===moduleKey).dependencies;
 const allowed=resolvePortalModules(portalId,rows,now);
 if(action!=='suspend'&&deps.some(d=>!allowed[d]))throw Error('Missing prerequisite');
 if(action==='trial'){
  if(trialUsed!==false||r.status!=='available'||![7,15,30].includes(days))throw Error('Trial unavailable');
  return Object.freeze({status:'trial',valid_until:new Date(now+days*DAY).toISOString()});
 }
 if(action==='activate'){
  if(!['monthly','annual','one_time','included'].includes(r.billing))throw Error('Invalid billing');
  if(['monthly','annual'].includes(r.billing)){
   if(!validTime(validUntil)||validUntil<=now)throw Error('Invalid expiration');
   return Object.freeze({status:'active',valid_until:new Date(validUntil).toISOString()});
  }
  if(validUntil!==null)throw Error('Unexpected expiration');
  return Object.freeze({status:'active',valid_until:null});
 }
 if(action==='suspend'){
  if(!['trial','active'].includes(r.status))throw Error('Cannot suspend');
  return Object.freeze({status:'suspended',valid_until:r.valid_until});
 }
 throw Error('Unsupported license action');
}
// Persistence must lock the offer and verify prior trial history inside one DB transaction.
// Staff authorization and history are mandatory at the future API boundary.
