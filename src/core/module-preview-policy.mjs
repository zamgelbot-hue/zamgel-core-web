// Module previews are isolated demonstrations, never live licenses.
import {MODULE_REGISTRY} from './module-registry.mjs';
export const PREVIEW_MINUTES=15;
export const PREVIEW_COOLDOWN_HOURS=24;
export const PREVIEW_MAX_ACTIVATIONS=3;
const MIN=60000, HOUR=60*MIN;
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
const time=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000-24*HOUR;
const moduleExists=key=>MODULE_REGISTRY.some(m=>m.key===key);
export function planModulePreview({portalId,userId,moduleKey,now,offerVisible,isTest,published,memberActive,lastPreviewAt,activationCount}){
 if(!uuid(portalId)||!uuid(userId)||!moduleExists(moduleKey)||!time(now))throw Error('Invalid preview context');
 if(offerVisible!==true||isTest!==true||published!==true||memberActive!==true)throw Error('Preview unavailable');
 if(!Number.isInteger(activationCount)||activationCount<0||activationCount>=PREVIEW_MAX_ACTIVATIONS)throw Error('Preview limit');
 if((activationCount===0)!==(lastPreviewAt===null))throw Error('Inconsistent preview history');
 if(lastPreviewAt!==null&&(!time(lastPreviewAt)||now-lastPreviewAt<PREVIEW_COOLDOWN_HOURS*HOUR))throw Error('Preview cooldown');
 return Object.freeze({portalId,userId,moduleKey,startsAt:now,endsAt:now+PREVIEW_MINUTES*MIN,mode:'sandbox',activationCount:activationCount+1,remainingActivations:PREVIEW_MAX_ACTIVATIONS-activationCount-1});
}
export function previewAllowed(session,{portalId,userId,moduleKey,now,memberActive,offerVisible,isTest,published,revoked}){
 return !!session&&session.mode==='sandbox'&&uuid(portalId)&&uuid(userId)&&moduleExists(moduleKey)&&session.portalId===portalId&&session.userId===userId&&session.moduleKey===moduleKey&&time(now)&&time(session.startsAt)&&Number.isSafeInteger(session.endsAt)&&session.endsAt-session.startsAt===PREVIEW_MINUTES*MIN&&now>=session.startsAt&&now<session.endsAt&&memberActive===true&&offerVisible===true&&isTest===true&&published===true&&revoked===false;
}
// Use server-owned fixture data only. Never feed this result to resolvePortalModules.
// Admission and cooldown require an atomic database transaction; clients cannot supply history or membership.
