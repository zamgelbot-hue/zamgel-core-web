// Only safe projections of the private provisioning state.
export const isUuid=x=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
export const isStamp=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(x)&&Number.isFinite(Date.parse(x));
const exact=(x,keys)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const text=(x,min,max)=>typeof x==="string"&&Array.from(x.trim()).length>=min&&Array.from(x).length<=max;
function validRow(r){
 if(!exact(r,["id","workspace_id","target_name","requested_by","reason","kind","state","created_at","deadline","closed_at","closed_by","close_reason","credential_issued_at","credential_expires_at"])||![r.id,r.workspace_id,r.requested_by].every(isUuid)||!text(r.target_name,3,80)||!text(r.reason,5,300)||!["issue","rotate"].includes(r.kind)||!["pending","completed","cancelled","expired"].includes(r.state))return false;
 if(!isStamp(r.created_at)||!isStamp(r.deadline)||Date.parse(r.deadline)<=Date.parse(r.created_at)||(r.closed_at!==null&&!isStamp(r.closed_at)))return false;
 if(r.state==="completed"){if(!isStamp(r.closed_at)||!isStamp(r.credential_issued_at)||!isStamp(r.credential_expires_at)||Date.parse(r.credential_expires_at)<=Date.parse(r.credential_issued_at))return false;}
 else if(r.credential_issued_at!==null||r.credential_expires_at!==null)return false;
 if(r.state==="cancelled"){if(!isStamp(r.closed_at)||!isUuid(r.closed_by)||!text(r.close_reason,5,300))return false;}
 else if(r.closed_by!==null||r.close_reason!==null)return false;
 return r.state!=="pending"||r.closed_at===null;
}
export function parseBridgeProvision(input,portalId){
 if(!isUuid(portalId)||!exact(input,["portal_id","published","server_now","issued_at","revoked","installation","history"])||input.portal_id!==portalId||typeof input.published!=="boolean"||!isStamp(input.server_now))return null;
 if(input.issued_at===null?input.revoked!==null:(!isStamp(input.issued_at)||typeof input.revoked!=="boolean"))return null;
 const i=input.installation;
 if(i!==null&&(!exact(i,["workspace_id","target_name","registered_at","updated_at"])||!isUuid(i.workspace_id)||!text(i.target_name,3,80)||!isStamp(i.registered_at)||!isStamp(i.updated_at)))return null;
 if(!Array.isArray(input.history)||input.history.length>20||!input.history.every(validRow)||new Set(input.history.map(r=>r.id)).size!==input.history.length||input.history.filter(r=>r.state==="pending").length>1)return null;
 return input;
}
export function parseProvisionReceipt(input,ids){
 if(!exact(input,["request_id","portal_id","workspace_id","status","issued_at","expires_at"])||input.status!=="completed"||!ids||![ids.request_id,ids.portal_id,ids.workspace_id].every(isUuid)||input.request_id!==ids.request_id||input.portal_id!==ids.portal_id||input.workspace_id!==ids.workspace_id||!isStamp(input.issued_at)||!isStamp(input.expires_at)||Date.parse(input.expires_at)-Date.parse(input.issued_at)!==7*86400000)return null;
 return input;
}
