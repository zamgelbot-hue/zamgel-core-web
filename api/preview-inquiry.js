const plans=new Set(["","Web Inicial","Web Profesional","Web Interactiva","Impulso Core","Negocio Core","Élite Core"]);
const projects=new Set(["","santiel-tv","m-installations","quintero","velasquez","lamesa","txs","santiel-3d","santiel-connect","snack"]);
const features=new Set(["Página web","Menú o catálogo","Tienda y pagos","Panel administrativo","POS e inventario","Agenda y citas","NFC y QR","Automatización","Identidad visual","Mantenimiento"]);
const budgets=new Set(["Aún no lo sé","Not sure yet","$199–$499","$500–$999","$1,000–$1,999","$2,000+"]);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const validText=(v,min,max)=>typeof v==="string"&&v.trim().length>=min&&v.trim().length<=max;
export function validate(body){
 if(!body||typeof body!=="object"||Array.isArray(body)||!uuid.test(body.requestId??""))return null;
 const p=body.payload;
 if(!p||typeof p!=="object"||Array.isArray(p)||!validText(p.name,1,120)||!validText(p.business,1,120)||!validText(p.contact,1,160)||!validText(p.details,1,1200)||!["es","en"].includes(p.language)||!plans.has(p.plan)||!projects.has(p.project)||!budgets.has(p.budget)||!Array.isArray(p.features)||p.features.length>10||p.features.some(x=>!features.has(x)))return null;
 return {requestId:body.requestId,payload:{name:p.name.trim(),business:p.business.trim(),contact:p.contact.trim(),details:p.details.trim(),language:p.language,plan:p.plan,project:p.project,budget:p.budget,features:[...new Set(p.features)]}};
}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 const reply=(status,body)=>res.status(status).json(body);
 if(req.method!=="POST"){res.setHeader("Allow","POST");return reply(405,{error:"method"});}
 const env=process.env,secret=env.ZC_PREVIEW_INTAKE_CAPABILITY;
 if(env.VERCEL_ENV!=="preview"||env.VERCEL_GIT_COMMIT_REF!=="core-business-center"||!secret||!/^[a-f0-9]{64}$/.test(secret)||env.VITE_ZC_SUPABASE_URL!=="https://tifjyjbquigksgvlqqak.supabase.co"||!env.VITE_ZC_SUPABASE_PUBLISHABLE_KEY?.startsWith("sb_publishable_"))return reply(503,{error:"disabled"});
 const origins=[env.VERCEL_URL,env.VERCEL_BRANCH_URL].filter(Boolean).map(x=>"https://"+x);
 if(!origins.includes(req.headers.origin))return reply(403,{error:"origin"});
 if(!String(req.headers["content-type"]??"").toLowerCase().startsWith("application/json"))return reply(415,{error:"content_type"});
 if(Number(req.headers["content-length"]??0)>12000)return reply(413,{error:"size"});
 let body;
 try{body=typeof req.body==="string"?JSON.parse(req.body):req.body;if(!body||Buffer.byteLength(JSON.stringify(body))>12000)return reply(413,{error:"size"});}catch{return reply(400,{error:"invalid"});}
 const data=validate(body);if(!data)return reply(400,{error:"invalid"});
 try{
  const upstream=await fetch(env.VITE_ZC_SUPABASE_URL+"/rest/v1/rpc/zc_submit_preview_inquiry",{method:"POST",headers:{apikey:env.VITE_ZC_SUPABASE_PUBLISHABLE_KEY,"Content-Type":"application/json"},body:JSON.stringify({capability:secret,request_id:data.requestId,payload:data.payload}),signal:AbortSignal.timeout(8000),redirect:"error",cache:"no-store"});
  const result=await upstream.json();
  if(!upstream.ok){if(result?.code==="P0001")return reply(429,{error:"limit"});if(result?.code==="23505")return reply(409,{error:"conflict"});if(result?.code==="22023")return reply(400,{error:"invalid"});return reply(502,{error:"unavailable"});}
  if(typeof result!=="string"||!uuid.test(result))return reply(502,{error:"unavailable"});
  return reply(200,{receipt:result});
 }catch{return reply(502,{error:"unavailable"});}
}
