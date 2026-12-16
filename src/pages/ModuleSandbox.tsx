import {useCallback,useEffect,useRef,useState} from "react";
import {parseSandboxResponse,sandboxSeconds} from "../core/sandbox-session.mjs";

type Write=(path:string,payload:Record<string,unknown>,method:"POST"|"PATCH")=>Promise<unknown>;
type Snapshot=ReturnType<typeof parseSandboxResponse>;
const button="rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold hover:border-zam-orange disabled:opacity-50";
const main="rounded-xl bg-zam-orange px-4 py-3 text-sm font-bold text-black disabled:opacity-50";
const field="w-full rounded-xl border border-white/15 bg-black/40 p-3 text-sm text-white";
const fixtures=[
 {id:"DEMO-01",es:"Taza cerámica",en:"Ceramic mug",price:14,stock:12,visible:true,color:"bg-amber-400/15"},
 {id:"DEMO-02",es:"Bolsa de lona",en:"Canvas tote",price:18,stock:3,visible:true,color:"bg-sky-400/15"},
 {id:"DEMO-03",es:"Libreta premium",en:"Premium notebook",price:9,stock:0,visible:false,color:"bg-violet-400/15"},
];
const usd=(v:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(v);

function Workspace({moduleKey,en}:{moduleKey:string;en:boolean}){
 const t=(es:string,eng:string)=>en?eng:es;
 const [items,setItems]=useState(()=>fixtures.map(x=>({...x}))),[search,setSearch]=useState(""),[low,setLow]=useState(false);
 const [selected,setSelected]=useState(fixtures[0].id),[qty,setQty]=useState(1),[draft,setDraft]=useState(false);
 const reset=()=>{setItems(fixtures.map(x=>({...x})));setSearch("");setLow(false);setSelected(fixtures[0].id);setQty(1);setDraft(false);};
 const name=(p:typeof fixtures[number])=>en?p.en:p.es;
 const product=fixtures.find(p=>p.id===selected)??fixtures[0];
 const update=(id:string,fn:(p:typeof fixtures[number])=>typeof fixtures[number])=>setItems(old=>old.map(p=>p.id===id?fn(p):p));
 return <div className="space-y-4 rounded-2xl border border-white/10 bg-[#101117] p-4 sm:p-5">
  <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-semibold text-emerald-300">{t("Espacio de demostración","Demo workspace")}</p><h4 className="text-lg font-bold">{moduleKey==="catalog"?t("Gestionar catálogo","Manage catalog"):moduleKey==="inventory"?t("Control de inventario","Inventory control"):t("Borrador de cotización","Quote draft")}</h4></div><button type="button" className={button} onClick={reset}>{t("Restablecer datos","Reset data")}</button></div>
  {moduleKey==="catalog"&&<>
   <div className="grid grid-cols-2 gap-3"><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">{t("Productos","Products")}</p><p className="text-2xl font-bold">{items.length}</p></div><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">{t("Visibles","Visible")}</p><p className="text-2xl font-bold text-emerald-300">{items.filter(p=>p.visible).length}</p></div></div>
   <input aria-label={t("Buscar producto ficticio","Find demo product")} className={field} value={search} onChange={e=>setSearch(e.target.value)} placeholder={t("Buscar producto…","Search products…")}/>
   <div className="grid gap-3 sm:grid-cols-3">{items.filter(p=>name(p).toLowerCase().includes(search.toLowerCase())).map(p=><article key={p.id} className="rounded-xl border border-white/10 p-3"><div className={"mb-3 flex h-16 items-center justify-center rounded-lg text-sm font-bold text-zinc-300 "+p.color}>{p.id}</div><p className="font-semibold">{name(p)}</p><p className="text-sm text-zinc-400">{usd(p.price)}</p><p className="my-2 text-xs">{p.visible?t("Publicado","Published"):t("Oculto","Hidden")}</p><button type="button" className={button+" w-full"} onClick={()=>update(p.id,x=>({...x,visible:!x.visible}))}>{p.visible?t("Ocultar","Hide"):t("Publicar","Publish")}</button></article>)}</div>
   {!items.some(p=>name(p).toLowerCase().includes(search.toLowerCase()))&&<p className="text-sm text-zinc-400">{t("Sin coincidencias.","No matches.")}</p>}
  </>}
  {moduleKey==="inventory"&&<>
   <div className="grid grid-cols-2 gap-3"><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">{t("Unidades","Units")}</p><p className="text-2xl font-bold">{items.reduce((n,p)=>n+p.stock,0)}</p></div><div className="rounded-xl border border-amber-400/20 p-3"><p className="text-xs text-zinc-400">{t("Stock bajo (≤ 3)","Low stock (≤ 3)")}</p><p className="text-2xl font-bold text-amber-300">{items.filter(p=>p.stock<=3).length}</p></div></div>
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={low} onChange={e=>setLow(e.target.checked)}/>{t("Solo stock bajo","Low stock only")}</label>
   {items.filter(p=>!low||p.stock<=3).map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3"><div><p className="font-semibold">{name(p)}</p><p className="text-xs text-zinc-400">{p.id}</p></div><div className="flex items-center gap-2"><button type="button" aria-label={t("Restar una unidad de ","Remove one unit of ")+name(p)} disabled={!p.stock} className={button} onClick={()=>update(p.id,x=>({...x,stock:Math.max(0,x.stock-1)}))}>−</button><span className={"min-w-8 text-center font-bold tabular-nums "+(p.stock<=3?"text-amber-300":"text-emerald-300")}>{p.stock}</span><button type="button" aria-label={t("Agregar una unidad de ","Add one unit of ")+name(p)} disabled={p.stock>=999} className={button} onClick={()=>update(p.id,x=>({...x,stock:Math.min(999,x.stock+1)}))}>+</button></div></div>)}
  </>}
  {moduleKey==="inquiry_draft"&&<>
   <p className="text-sm text-zinc-400">{t("Cliente de ejemplo: Negocio Demo","Example customer: Demo Business")}</p>
   <label className="block space-y-1 text-sm">{t("Producto ficticio","Demo product")}<select className={field} value={selected} onChange={e=>{setSelected(e.target.value);setDraft(false);}}>{fixtures.map(p=><option key={p.id} value={p.id}>{name(p)} · {usd(p.price)}</option>)}</select></label>
   <label className="block space-y-1 text-sm">{t("Cantidad","Quantity")}<input className={field} type="number" min="1" max="99" value={qty} onChange={e=>{setQty(Math.min(99,Math.max(1,Math.trunc(Number(e.target.value)||1))));setDraft(false);}}/></label>
   <div className="flex justify-between rounded-xl border border-white/10 p-3"><span>{t("Total de ejemplo","Example total")}</span><strong>{usd(product.price*qty)}</strong></div>
   <button type="button" className={main} onClick={()=>setDraft(true)}>{t("Generar borrador","Generate draft")}</button>
   {draft&&<div role="status" className="rounded-xl border border-emerald-500/30 p-3"><p className="font-bold text-emerald-300">{t("Borrador DEMO-001 creado","Draft DEMO-001 created")}</p><p className="text-sm">{qty} × {name(product)} · {usd(product.price*qty)}</p><p className="text-xs text-zinc-400">{t("No se envió ninguna cotización real.","No real quote was sent.")}</p></div>}
  </>}
  <p className="text-xs text-zinc-400">{t("Estos cambios solo existen en esta vista previa y se descartan al salir.","Changes exist only in this preview and are discarded on exit.")}</p>
 </div>;
}

export function ModuleSandbox({portalId,moduleKey,title,en,write,onClose}:{portalId:string;moduleKey:string;title:string;en:boolean;write:Write;onClose:()=>void}){
 const t=(es:string,eng:string)=>en?eng:es;
 const [snapshot,setSnapshot]=useState<Snapshot>(null),[busy,setBusy]=useState(true),[failed,setFailed]=useState(false),[tick,setTick]=useState(()=>performance.now());
 const client=useRef(write),generation=useRef(0),pending=useRef(false);client.current=write;
 const call=useCallback(async(action:"check"|"start")=>{
  if(pending.current||document.hidden)return;
  pending.current=true;const id=++generation.current;const sent=performance.now();setBusy(true);
  let timeout:ReturnType<typeof setTimeout>|undefined;
  try{
   const value=await Promise.race([client.current("/rest/v1/rpc/zc_client_module_preview_v2",{p_portal:portalId,p_module:moduleKey,p_action:action},"POST"),new Promise<never>((_,reject)=>{timeout=setTimeout(()=>reject(Error("Timeout")),8000);})]);
   if(id!==generation.current||document.hidden)return;
   const now=performance.now(),answer=parseSandboxResponse(value,sent,now);
   setSnapshot(answer);setTick(now);setFailed(!answer);
  }catch{if(id===generation.current){setSnapshot(null);setFailed(true);}}
  finally{if(timeout)clearTimeout(timeout);if(id===generation.current){pending.current=false;setBusy(false);}}
 },[portalId,moduleKey]);
 useEffect(()=>{
  const invalidate=()=>{generation.current++;pending.current=false;setSnapshot(null);setBusy(false);};
  const visibility=()=>{invalidate();if(!document.hidden)void call("check");};
  void call("check");
  const heartbeat=setInterval(()=>{if(!document.hidden)void call("check");},10000);
  const clock=setInterval(()=>setTick(performance.now()),250);
  document.addEventListener("visibilitychange",visibility);
  return()=>{generation.current++;pending.current=false;clearInterval(heartbeat);clearInterval(clock);document.removeEventListener("visibilitychange",visibility);};
 },[call]);
 const seconds=sandboxSeconds(snapshot,tick),active=seconds>0;
 const fresh=snapshot&&tick<snapshot.lease;
 const time=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
 return <section aria-label={t("Vista previa del módulo","Module preview")} className="space-y-4 rounded-2xl border border-zam-orange/40 bg-[#17171e] p-4 sm:p-5">
  <header className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-zam-orange">{t("Vista previa · datos ficticios","Preview · fictitious data")}</p><h3 className="mt-1 text-xl font-bold break-words">{title}</h3><p className="mt-1 text-sm text-zinc-400">{t("Sin modificar tu página, inventario ni registros reales.","Does not modify your website, inventory or real records.")}</p></div><button type="button" className={button} onClick={onClose}>{t("Cerrar","Close")}</button></header>
  {fresh&&<p className="text-sm">{t("Intentos utilizados:","Attempts used:")} <strong>{snapshot.used}/3</strong>{(snapshot.courtesyAvailable>0||snapshot.courtesyUsed>0)&&<span className="ml-2 text-amber-300">{t("Cortesías disponibles: ","Courtesy available: ")}{snapshot.courtesyAvailable} · {t("Usadas: ","Used: ")}{snapshot.courtesyUsed}</span>}</p>}
  {active?<><div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/5 p-3"><div><p className="text-xs text-emerald-300">{t("Sesión autorizada","Authorized session")}</p><p className="text-xs text-zinc-400">{t("Se cierra automáticamente al finalizar.","Closes automatically when time runs out.")}</p></div><p aria-label={t("Tiempo restante","Time remaining")} className="text-3xl font-bold tabular-nums text-emerald-300">{time}</p></div><Workspace key={snapshot?.startsAt} moduleKey={moduleKey} en={en}/></>:
   <div className="space-y-3 rounded-xl border border-white/10 p-4">
    {busy&&!fresh?<p role="status">{t("Verificando acceso…","Checking access…")}</p>:null}
    {fresh&&snapshot.state==="ready"&&<><p className="font-bold">{snapshot.used===3?t("Vista previa de cortesía · 15 minutos","Courtesy preview · 15 minutes"):t("Explora el módulo durante 15 minutos","Explore the module for 15 minutes")}</p><p className="text-sm text-zinc-400">{t("Iniciar consume un intento. El contador no se detiene al salir; podrás regresar mientras quede tiempo. Deben pasar 24 horas entre activaciones.","Starting uses one attempt. The timer keeps running if you leave; you can return while time remains. Activations must be 24 hours apart.")}</p><button type="button" className={main} disabled={busy} onClick={()=>void call("start")}>{snapshot.used===3?t("Utilizar cortesía","Use courtesy"):t("Iniciar vista previa","Start preview")}</button></>}
    {fresh&&snapshot.state==="cooldown"&&<p>{t("Siguiente vista previa disponible a partir de: ","Next preview eligible from: ")}{new Date(snapshot.nextAt??"").toLocaleString(en?"en-US":"es-US")}</p>}
    {fresh&&snapshot.state==="exhausted"&&<p>{t("Agotaste las 3 vistas previas. Puedes solicitar una prueba gratuita (si está disponible) o contratar el módulo.","All 3 previews used. You may request a free trial (if available) or purchase the module.")}</p>}
    {snapshot?.state==="active"&&seconds===0&&<p role="status">{t("Sesión finalizada o pendiente de revalidación. El espacio de demostración está bloqueado.","Session ended or awaiting validation. The demo workspace is locked.")}</p>}
    {failed&&<p role="alert" className="text-amber-300">{t("No se confirmó el acceso. Verifica tu conexión o la disponibilidad del módulo.","Access could not be confirmed. Check your connection or module availability.")}</p>}
    {!busy&&(!fresh||failed)&&<button type="button" className={button} onClick={()=>void call("check")}>{t("Verificar de nuevo","Check again")}</button>}
   </div>}
 </section>;
}
