import {useEffect,useRef,useState,type FormEvent} from "react";
type Write=(path:string,payload:Record<string,unknown>,method:"POST"|"PATCH")=>Promise<unknown>;
type EventRow={id:string;event:"grant"|"consume"|"revoke";reason:string;actor:string;actor_id:string;created_at:string;session_start:string|null};
type State={base_used:number;courtesy_granted:number;courtesy_used:number;courtesy_available:number;active_session_start:string|null;history:EventRow[]};
type Command={p_offer:string;p_action:"check"|"grant"|"revoke";p_operation:string|null;p_reason:string|null;p_expected_start:string|null};
const button="rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold hover:border-zam-orange disabled:opacity-50";
const primary="rounded-xl bg-zam-orange px-4 py-2 text-sm font-bold text-black disabled:opacity-50";
const eventName={grant:"Cortesía concedida",consume:"Cortesía utilizada",revoke:"Sesión revocada"};
function parse(raw:unknown):State|null{
 if(!Array.isArray(raw)||raw.length!==1)return null;const r=raw[0];
 const int=(x:unknown,max:number)=>Number.isInteger(x)&&Number(x)>=0&&Number(x)<=max;
 if(!r||!int(r.base_used,3)||!int(r.courtesy_granted,2)||!int(r.courtesy_used,2)||!int(r.courtesy_available,1)||r.courtesy_granted-r.courtesy_used!==r.courtesy_available||!Array.isArray(r.history)||r.history.length>20)return null;
 if(r.active_session_start!==null&&(typeof r.active_session_start!=="string"||!Number.isFinite(Date.parse(r.active_session_start))))return null;
 if(!r.history.every((h:EventRow)=>h&&typeof h.id==="string"&&Object.hasOwn(eventName,h.event)&&typeof h.reason==="string"&&typeof h.actor==="string"&&typeof h.actor_id==="string"&&Number.isFinite(Date.parse(h.created_at))))return null;
 return r as State;
}
export function PreviewAdministration({offerId,title,write,onChanged,onClose}:{offerId:string;title:string;write:Write;onChanged:()=>void;onClose:()=>void}){
 const [data,setData]=useState<State|null>(null),[busy,setBusy]=useState(false),[reason,setReason]=useState(""),[action,setAction]=useState<"grant"|"revoke">("grant"),[message,setMessage]=useState("");
 const [retry,setRetry]=useState<Command|null>(null);
 const lock=useRef(false),alive=useRef(true),api=useRef(write),changed=useRef(onChanged);api.current=write;changed.current=onChanged;
 async function execute(cmd:Command){
  if(lock.current)return;
  lock.current=true;setBusy(true);setMessage("");
  try{
   const result=parse(await api.current("/rest/v1/rpc/zc_preview_admin",cmd,"POST"));
   if(!alive.current)return;
   if(!result){setData(null);setRetry(null);setMessage("Operación no autorizada o estado modificado. Actualiza antes de continuar.");return;}
   setData(result);setRetry(null);
   if(cmd.p_action!=="check"){setReason("");setMessage(cmd.p_action==="grant"?"Cortesía registrada.":"Sesión revocada. El intento permanece utilizado.");changed.current();}
  }catch{
   if(!alive.current)return;
   setData(null);setRetry(cmd.p_action==="check"?null:cmd);setMessage("No se confirmó la operación. Puedes reintentar la misma solicitud o consultar el estado.");
  }finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 const check=()=>void execute({p_offer:offerId,p_action:"check",p_operation:null,p_reason:null,p_expected_start:null});
 useEffect(()=>{alive.current=true;check();return()=>{alive.current=false;};},[offerId]);
 const canGrant=!!data&&data.base_used===3&&data.courtesy_granted<2&&data.courtesy_available===0;
 const canRevoke=!!data?.active_session_start;
 const chosen=action==="grant"?canGrant:canRevoke;
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!chosen||busy||retry||reason.trim().length<5||reason.trim().length>300)return;
  if(!window.confirm(action==="grant"?"¿Conceder una vista previa de cortesía? No reinicia los 3 intentos.":"¿Revocar esta sesión? No devuelve ningún intento."))return;
  void execute({p_offer:offerId,p_action:action,p_operation:crypto.randomUUID(),p_reason:reason.trim(),p_expected_start:action==="revoke"?data?.active_session_start??null:null});
 }
 return <section aria-label="Administración de vistas previas" className="space-y-4 rounded-2xl border border-zam-orange/40 bg-[#17171e] p-4">
  <div className="flex flex-wrap justify-between gap-2"><div><p className="text-xs font-semibold text-zam-orange">Administración de vistas previas</p><h3 className="text-lg font-bold break-words">{title}</h3><p className="text-xs text-zinc-400">Solo propietario y administrador · Entorno de prueba</p></div><div className="flex gap-2"><button type="button" disabled={busy} className={button} onClick={check}>Actualizar</button><button type="button" disabled={busy} className={button} onClick={onClose}>Cerrar</button></div></div>
  {message&&<p role="status" className="text-sm break-words">{message}</p>}
  {busy&&<p role="status" className="text-xs text-zinc-400">Consultando servidor…</p>}
  {retry&&<button type="button" disabled={busy} className={button} onClick={()=>void execute(retry)}>Reintentar misma operación</button>}
  {data&&<>
   <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Intentos normales",data.base_used+"/3"],["Cortesías concedidas",data.courtesy_granted+"/2"],["Cortesías utilizadas",data.courtesy_used],["Cortesía disponible",data.courtesy_available]].map(([label,value])=><div key={label} className="rounded-xl border border-white/10 bg-black/25 p-3"><p className="text-xs text-zinc-400">{label}</p><p className="mt-1 text-xl font-bold tabular-nums">{value}</p></div>)}</div>
   <p className="text-sm">{data.active_session_start?"Sesión vigente desde "+new Date(data.active_session_start).toLocaleString():"Sin sesión vigente al consultar."}</p>
   <form onSubmit={submit} className="space-y-3 rounded-xl border border-white/10 p-3">
    <label className="block text-sm">Acción<select className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 p-3" value={action} onChange={e=>setAction(e.target.value as "grant"|"revoke")} disabled={busy||!!retry}><option value="grant">Conceder una vista previa</option><option value="revoke">Revocar sesión vigente</option></select></label>
    <p className="text-xs text-zinc-400">{action==="grant"?"Hasta 2 cortesías por módulo, una pendiente a la vez, después de los 3 intentos normales. Se conserva la espera de 24 horas.":"Cierra la sesión durante su próxima revalidación. El intento no se devuelve."}</p>
    <label className="block text-sm">Motivo obligatorio<textarea minLength={5} maxLength={300} required rows={2} value={reason} disabled={busy||!chosen||!!retry} onChange={e=>setReason(e.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 p-3" placeholder="Ej. Demostración solicitada por el negocio"/></label>
    <button className={primary} disabled={busy||!chosen||!!retry||reason.trim().length<5}>{action==="grant"?"Conceder cortesía":"Revocar sesión"}</button>
    {!chosen&&<p className="text-xs text-zinc-400">Esta acción no está disponible en el estado consultado.</p>}
   </form>
   <div className="space-y-2"><h4 className="text-sm font-bold">Historial de excepciones</h4>{data.history.length===0?<p className="text-xs text-zinc-400">No hay excepciones registradas.</p>:data.history.map(h=><article key={h.id} className="rounded-xl border border-white/10 p-3"><div className="flex flex-wrap justify-between gap-2"><strong className="text-sm">{eventName[h.event]}</strong><span className="text-xs text-zinc-400">{new Date(h.created_at).toLocaleString()}</span></div><p className="text-xs text-zinc-400 break-words">{h.actor} · {h.actor_id}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{h.reason}</p></article>)}</div>
  </>}
 </section>;
}
