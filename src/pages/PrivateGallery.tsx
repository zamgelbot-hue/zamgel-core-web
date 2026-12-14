import {useEffect,useRef,useState} from "react";
const base=import.meta.env.VITE_ZC_SUPABASE_URL as string|undefined;
const key=import.meta.env.VITE_ZC_SUPABASE_PUBLISHABLE_KEY as string|undefined;
const bucket="zc-preview-gallery";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const filename=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;
const button="rounded-xl border border-white/15 px-3 py-2 text-sm hover:border-zam-orange disabled:opacity-50";
type Props={token:string;portalId:string;updateId:string;editable?:boolean;en?:boolean};
type Picture={name:string;url:string};
async function storage(token:string,path:string,init:RequestInit={}){
 if(base!=="https://tifjyjbquigksgvlqqak.supabase.co"||!key?.startsWith("sb_publishable_"))throw Error("Storage unavailable");
 const headers=new Headers(init.headers);headers.set("apikey",key);headers.set("Authorization","Bearer "+token);
 const r=await fetch(base+"/storage/v1"+path,{...init,headers,credentials:"omit",cache:"no-store",redirect:"error"});
 if(!r.ok)throw Error("Storage operation failed");return r;
}
async function compress(file:File):Promise<Blob>{
 if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>15*1024*1024)throw Error("Invalid image");
 const bitmap=await createImageBitmap(file);
 try{
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>40000000)throw Error("Invalid dimensions");
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image conversion unavailable");ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  for(const quality of [0.85,0.65,0.45]){const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",quality));if(blob?.type==="image/webp"&&blob.size>0&&blob.size<=2097152)return blob;}
  throw Error("Image too large");
 }finally{bitmap.close();}
}
export function PrivateGallery({token,portalId,updateId,editable=false,en=false}:Props){
 const [open,setOpen]=useState(false),[pictures,setPictures]=useState<Picture[]>([]),[revision,setRevision]=useState(0),[loading,setLoading]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(false),[more,setMore]=useState(false);
 const [expanded,setExpanded]=useState<string|null>(null);
 const lock=useRef(false),input=useRef<HTMLInputElement>(null);
 const t=(es:string,english:string)=>en?english:es;
 const prefix=portalId+"/"+updateId;
 const valid=uuid.test(portalId)&&uuid.test(updateId);
 useEffect(()=>{
  if(!open||!valid)return;
  const controller=new AbortController();let alive=true;const urls:string[]=[];
  setLoading(true);setPictures([]);setError(false);setExpanded(null);
  async function load(){
   const response=await storage(token,"/object/list/"+bucket,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prefix,limit:21,offset:0,sortBy:{column:"name",order:"asc"}}),signal:controller.signal});
   const list=await response.json() as {name?:string}[];
   const names=list.filter(x=>typeof x.name==="string"&&filename.test(x.name)).map(x=>x.name!);
   if(alive)setMore(names.length>20);
   const loaded=await Promise.allSettled(names.slice(0,20).map(async name=>{
    const r=await storage(token,"/object/authenticated/"+bucket+"/"+prefix+"/"+name,{signal:controller.signal});
    const blob=await r.blob();if(blob.type!=="image/webp"||blob.size>2097152)throw Error("Invalid image");
    if(!alive)return null;const url=URL.createObjectURL(blob);urls.push(url);return {name,url};
   }));
   if(alive){setPictures(loaded.flatMap(x=>x.status==="fulfilled"&&x.value?[x.value]:[]));setError(loaded.some(x=>x.status==="rejected"));}
  }
  void load().catch(()=>{if(alive)setError(true);}).finally(()=>{if(alive)setLoading(false);});
  return()=>{alive=false;controller.abort();urls.forEach(url=>URL.revokeObjectURL(url));};
 },[open,token,prefix,valid,revision]);
 async function upload(file:File){
  if(!editable||!valid||lock.current)return;
  lock.current=true;setSaving(true);setError(false);
  try{const blob=await compress(file),name=crypto.randomUUID()+".webp";
   await storage(token,"/object/"+bucket+"/"+prefix+"/"+name,{method:"POST",headers:{"Content-Type":"image/webp","x-upsert":"false"},body:blob});
   setOpen(true);setRevision(x=>x+1);
  }catch{setError(true);}finally{lock.current=false;setSaving(false);if(input.current)input.current.value="";}
 }
 async function remove(name:string){
  if(!editable||!valid||!filename.test(name)||lock.current)return;
  if(!window.confirm(t("¿Eliminar esta imagen del borrador?","Delete this draft image?")))return;
  lock.current=true;setSaving(true);setError(false);
  try{await storage(token,"/object/"+bucket,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({prefixes:[prefix+"/"+name]})});setRevision(x=>x+1);}catch{setError(true);}finally{lock.current=false;setSaving(false);}
 }
 if(!valid)return null;
 return <section className="mt-4 space-y-3 border-t border-white/10 pt-3">
 <div className="flex flex-wrap items-center gap-2"><button type="button" className={button} aria-expanded={open} disabled={saving} onClick={()=>{setOpen(x=>!x);setPictures([]);setExpanded(null);}}>{open?t("Cerrar galería","Close gallery"):t("Ver fotografías","View images")}</button>
 {editable&&<><input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={saving||loading} onChange={e=>{const f=e.currentTarget.files?.[0];if(f)void upload(f);}}/><button type="button" className={button} disabled={saving||loading} onClick={()=>input.current?.click()}>{saving?t("Procesando…","Processing…"):t("Agregar captura","Add screenshot")}</button></>}
 {open&&<button type="button" className={button} disabled={saving||loading} onClick={()=>setRevision(x=>x+1)}>{t("Actualizar","Refresh")}</button>}</div>
 {editable&&<p className="text-xs text-zinc-400">{t("Solo capturas ficticias sin datos sensibles. Se convierten a WebP; máximo 1600 px y 2 MB. Publica el avance para compartirlas.","Fictional screenshots only, no sensitive data. Converted to WebP; max 1600 px and 2 MB. Publish the update to share.")}</p>}
 {error&&<p role="alert" className="text-sm text-red-300">{t("No se pudo completar la operación de galería. Verifica el archivo, permisos o conexión.","Gallery operation failed. Check file, permissions or connection.")}</p>}
 {open&&<>{loading?<p role="status" className="text-xs text-zinc-400">{t("Consultando galería…","Loading gallery…")}</p>:<><div className="grid gap-3 sm:grid-cols-2">{pictures.map((p,i)=><div key={p.name} className="min-w-0 rounded-xl border border-white/10 p-2"><button type="button" className="block w-full" onClick={()=>setExpanded(expanded===p.name?null:p.name)} aria-label={t("Ampliar imagen ","Enlarge image ")+(i+1)}><img src={p.url} alt={t("Captura del avance ","Project screenshot ")+(i+1)} className="max-h-60 w-full rounded-lg object-contain"/></button>{editable&&<button type="button" className={button+" mt-2"} disabled={saving} onClick={()=>void remove(p.name)}>{t("Eliminar del borrador","Remove from draft")}</button>}</div>)}</div>{!pictures.length&&!error&&<p className="text-xs text-zinc-400">{t("Todavía no hay fotografías.","No images yet.")}</p>}{more&&<p className="text-xs text-zinc-400">{t("Se muestran las primeras 20 imágenes.","Showing the first 20 images.")}</p>}{expanded&&pictures.some(p=>p.name===expanded)&&<div className="rounded-xl border border-white/15 bg-black/40 p-3"><button type="button" className={button+" mb-2"} onClick={()=>setExpanded(null)}>{t("Cerrar vista ampliada","Close enlarged view")}</button><img src={pictures.find(p=>p.name===expanded)!.url} alt={t("Vista ampliada","Enlarged screenshot")} className="max-h-[70vh] w-full object-contain"/></div>}</>}</>}
 </section>;
}
