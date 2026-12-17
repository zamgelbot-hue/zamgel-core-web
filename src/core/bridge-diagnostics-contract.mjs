import {isUuid,isStamp} from "./bridge-provision-contract.mjs";
const exact=(x,keys)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const reasons=["missing","hidden","suspended","expired","not_authorized","invalid_expiration","dependency","unpublished","credential_blocked","allowed"];
export function parseBridgeDiagnostics(r,portalId){
 if(!isUuid(portalId)||!exact(r,["portal_id","server_now","published","credential_state","expires_at","registered","pending","observation_state","last_success_at","last_lease_until","window_reads","modules"])||r.portal_id!==portalId||!isStamp(r.server_now)||![r.published,r.registered,r.pending].every(x=>typeof x==="boolean")||!["unissued","revoked","expired","active"].includes(r.credential_state)||!["blocked","unobserved","recent","stale"].includes(r.observation_state))return null;
 if(r.credential_state==="unissued"?r.expires_at!==null:!isStamp(r.expires_at))return null;
 const active=r.published&&r.credential_state==="active",observed=r.last_success_at!==null;
 if(observed?(!isStamp(r.last_success_at)||!isStamp(r.last_lease_until)||Date.parse(r.last_lease_until)<Date.parse(r.last_success_at)):r.last_lease_until!==null)return null;
 if(!active&&r.observation_state!=="blocked"||active&&r.observation_state==="blocked"||active&&!observed&&r.observation_state!=="unobserved"||active&&observed&&!["recent","stale"].includes(r.observation_state))return null;
 if(!Number.isInteger(r.window_reads)||r.window_reads<0||r.window_reads>60||!Array.isArray(r.modules)||r.modules.length!==3)return null;
 for(let i=0;i<3;i++){const m=r.modules[i];if(!exact(m,["key","entitled","effective","reason","last_granted"])||m.key!==["catalog","inventory","inquiry_draft"][i]||typeof m.entitled!=="boolean"||m.effective!==(m.entitled&&active)||!reasons.includes(m.reason)||(m.reason==="allowed")!==m.effective||(observed?typeof m.last_granted!=="boolean":m.last_granted!==null))return null;}
 if(!r.modules[0].entitled&&(r.modules[1].entitled||r.modules[2].entitled))return null;
 return r;
}
export function hasChangedAuthorization(m){return typeof m?.last_granted==="boolean"&&m.last_granted!==m.effective;}
