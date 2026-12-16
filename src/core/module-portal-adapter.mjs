// Adapter for existing zc_module_status rows. Server use only.
import {MODULE_REGISTRY} from './module-registry.mjs';
const keys=Object.freeze({catalog:'catalog',inventory:'inventory',inquiryDraft:'inquiry_draft'});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function resolvePortalModules(portalId,rows,now=Date.now()){
 const allowed=Object.create(null);
 const valid=typeof portalId==='string'&&uuid.test(portalId)&&Array.isArray(rows)&&Number.isSafeInteger(now)&&now>=0;
 for(const m of MODULE_REGISTRY){
  const matches=valid?rows.filter(r=>r?.portal_id===portalId&&r.module_key===keys[m.key]):[];
  const r=matches.length===1?matches[0]:null;
  const expiry=typeof r?.valid_until==='string'?Date.parse(r.valid_until):NaN;
  const finite=Number.isFinite(expiry)&&expiry>now;
  const perpetual=r?.status==='active'&&r.valid_until===null&&['included','one_time'].includes(r.billing);
  allowed[m.key]=!!r&&r.is_test===true&&r.visible===true&&r.test_entitled===true&&['trial','active'].includes(r.status)&&r.effective_status===r.status&&(finite||perpetual)&&m.dependencies.every(dep=>allowed[dep]===true);
 }
 return Object.freeze(allowed);
}
