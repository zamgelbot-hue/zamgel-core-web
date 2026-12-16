// V0.5A: pure registry contract. Not a live authorization service.
export const MODULE_REGISTRY = Object.freeze([
 Object.freeze({key:'catalog', dependencies:Object.freeze([])}),
 Object.freeze({key:'inventory', dependencies:Object.freeze(['catalog'])}),
 Object.freeze({key:'inquiryDraft', dependencies:Object.freeze(['catalog'])})
]);
export const TRIAL_DAYS = 30;
export const EXPIRY_WARNING_DAYS = 7;
const DAY = 86400000;
const validId = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(v);
const timestamp = v => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
export function moduleStatus(projectId, key, grants, now) {
 if (!validId(projectId) || !timestamp(now) || !Array.isArray(grants) || !MODULE_REGISTRY.some(m=>m.key===key)) return 'invalid';
 const matches=grants.filter(g=>g?.projectId===projectId && g?.moduleKey===key);
 if(matches.length===0) return 'available';
 if(matches.length!==1) return 'invalid';
 const g=matches[0];
 if(!['trial','active','suspended'].includes(g.state)) return 'invalid';
 if(g.state==='suspended') return 'suspended';
 if(!timestamp(g.startsAt) || (g.endsAt!==null && (!timestamp(g.endsAt)||g.endsAt<=g.startsAt))) return 'invalid';
 if(g.state==='trial' && (g.endsAt===null || g.endsAt-g.startsAt>TRIAL_DAYS*DAY)) return 'invalid';
 if(now<g.startsAt) return 'scheduled';
 if(g.endsAt!==null && now>=g.endsAt) return 'expired';
 if(g.endsAt!==null && g.endsAt-now<=EXPIRY_WARNING_DAYS*DAY) return 'expiring';
 return g.state;
}
export function isAuthorized(projectId,key,grants,now) {
 const module=MODULE_REGISTRY.find(m=>m.key===key);
 return !!module && ['trial','active','expiring'].includes(moduleStatus(projectId,key,grants,now)) &&
 module.dependencies.every(dep=>isAuthorized(projectId,dep,grants,now));
}
