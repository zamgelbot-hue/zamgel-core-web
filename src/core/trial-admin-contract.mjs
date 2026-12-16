// Display contract only. Authorization remains in the database.
const date=x=>typeof x==="string" && Number.isFinite(Date.parse(x));
export function parseTrialAdmin(raw,offer){
 if(!Array.isArray(raw)||raw.length!==1)return null;
 const r=raw[0];
 if(!r||r.offer_id!==offer||!["available","trial","active","suspended"].includes(r.offer_status)||!date(r.updated_at)||!date(r.server_now)||(r.valid_until!==null&&!date(r.valid_until)))return null;
 if(typeof r.can_extend!=="boolean"||typeof r.can_restart!=="boolean"||typeof r.exception_used!=="boolean"||r.can_extend&&r.can_restart||r.exception_used&&(r.can_extend||r.can_restart))return null;
 if((r.can_extend||r.can_restart)&& (r.offer_status!=="trial"||!date(r.valid_until)))return null;
 if(r.can_extend&&Date.parse(r.valid_until)<=Date.parse(r.server_now)||r.can_restart&&Date.parse(r.valid_until)>Date.parse(r.server_now))return null;
 if(!Array.isArray(r.history)||r.history.length!==(r.exception_used?1:0))return null;
 if(!r.history.every(h=>h&&typeof h.id==="string"&&["extend","restart"].includes(h.action)&&[7,15].includes(h.days)&&typeof h.reason==="string"&&h.reason.trim().length>=5&&h.reason.length<=300&&typeof h.actor==="string"&&typeof h.actor_id==="string"&&date(h.created_at)&&date(h.previous_until)&&date(h.new_until)&&Date.parse(h.new_until)>Date.parse(h.previous_until)))return null;
 return r;
}
export function validTrialExceptionUsage(row){
 if(!row||typeof row.trial_exception_used!=="boolean"||typeof row.trial_exception_active!=="boolean")return false;
 return row.trial_exception_used
 ? row.trial_used===true&&["extend","restart"].includes(row.trial_exception_kind)&&[7,15].includes(row.trial_exception_days)
 : row.trial_exception_kind===null&&row.trial_exception_days===null&&row.trial_exception_active===false;
}
