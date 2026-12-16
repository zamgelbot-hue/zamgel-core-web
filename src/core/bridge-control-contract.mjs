// The REST projection is intentionally narrow. Never coerce invalid responses.
const uuid=x=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const stamp=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(x)&&Number.isFinite(Date.parse(x));
const stateKeys=["portal_id","status","published","issued_at","expires_at","server_now","last_window_at","last_window_reads","history"];
const eventKeys=["id","actor_id","actor","issued_at","reason","created_at"];
const exact=(r,keys)=>r&&typeof r==="object"&&!Array.isArray(r)&&Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k));
export function parseBridgeControl(input,portalId){
 if(!uuid(portalId)||!Array.isArray(input)||input.length!==1)return null;
 const r=input[0];
 if(!exact(r,stateKeys)||r.portal_id!==portalId||!["unissued","active","expired","revoked"].includes(r.status)||typeof r.published!=="boolean"||!stamp(r.server_now))return null;
 if(r.status==="unissued"){
  if(r.issued_at!==null||r.expires_at!==null||r.last_window_at!==null||r.last_window_reads!==null)return null;
 }else{
  if(!stamp(r.issued_at)||!stamp(r.expires_at)||Date.parse(r.expires_at)<Date.parse(r.issued_at))return null;
  if(r.status==="active"&&Date.parse(r.expires_at)<Date.parse(r.server_now))return null;
  if(r.status==="expired"&&Date.parse(r.expires_at)>Date.parse(r.server_now))return null;
 }
 if(r.last_window_at===null){if(r.last_window_reads!==null)return null;}
 else if(!stamp(r.last_window_at)||!Number.isInteger(r.last_window_reads)||r.last_window_reads<1||r.last_window_reads>60)return null;
 if(!Array.isArray(r.history)||r.history.length>20||r.history.some(e=>!exact(e,eventKeys)||!uuid(e.id)||!uuid(e.actor_id)||typeof e.actor!=="string"||typeof e.reason!=="string"||e.reason.trim().length<5||e.reason.length>600||!stamp(e.issued_at)||!stamp(e.created_at))||new Set(r.history.map(e=>e.id)).size!==r.history.length)return null;
 return r;
}
