// Preview-only HTTP adapter. No client-side secrets and no CORS.
import {createBridgeRepository} from './bridge-repository.mjs';
import {readBridgePermissions} from './bridge-permissions.mjs';
const reply=(status,body)=>({status,headers:{'Cache-Control':'private, no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'},body});
export async function handleBridgeHttp(req,{env=process.env,repositoryFactory=createBridgeRepository}={}){
 if(env.VERCEL_ENV!=='preview'||env.ZC_BRIDGE_ENABLED!=='true')return reply(404,{error:'not_found'});
 if(req.method!=='GET')return {...reply(405,{error:'method_not_allowed'}),headers:{...reply(405,{}).headers,Allow:'GET'}};
 if(typeof req.headers?.authorization!=='string')return reply(401,{error:'unauthorized'});
 // The deployment must have external rate limiting before activation.
 if(env.ZC_BRIDGE_RATE_LIMIT_READY!=='true')return reply(503,{error:'unavailable'});
 try{
  const repository=repositoryFactory({url:env.ZC_BRIDGE_SUPABASE_URL,serviceKey:env.ZC_BRIDGE_SUPABASE_SERVICE_KEY});
  const result=await readBridgePermissions({method:req.method,authorization:req.headers.authorization},repository);
  return reply(result.status,result.body);
 }catch{return reply(503,{error:'unavailable'})}
}
