import {useEffect,useRef,useState,type FormEvent} from "react";
import {parseTrialAdmin} from "../core/trial-admin-contract.mjs";
type Write=(path:string,payload:Record<string,unknown>,method:"POST"|"PATCH")=>Promise<unknown>;
type EventRow={id:string;action:"extend"|"restart";days:number;reason:string;actor:string;actor_id:string;previous_until:string;new_until:string;created_at:string};
type State={offer_id:string;offer_status:string;valid_until:string|null;updated_at:string;server_now:string;can_extend:boolean;can_restart:boolean;exception_used:boolean;history:EventRow[]};
type Cmd={p_offer:string;p_action:"check"|"extend"|"restart";p_operation:string|null;p_days:number|null;p_reason:string|null;p_expected_updated_at:string|null};
const btn="rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold hover:border-zam-orange disabled:opacity-50";
const primary="rounded-xl bg-zam-orange px-4 py-2 text-sm font-bold text-black disabled:opacity-50";
const date=(x:string)=>new Date(x).toLocaleString("es-US");
export function TrialAdministration({offerId,title,write,onChanged,onClose}:{offerId:string;title:string;write:Write;onChanged:()=>void;onClose:()=>void}){
 const [data,setData]=useState<State|null>(null),[busy,setBusy]=useState(false),[reason,setReason]=useState(""),[days,setDays]=useState(7),[message,setMessage]=useState("");
 const [retry,setRetry]=useState<Cmd|null>(null);
 const lock=useRef(false),alive=useRef(true),api=useRef(write),changed=useRef(onChanged);api.current=write;changed.current=onChanged;
 async function execute(cmd:Cmd){
  if(lock.current)return;
  lock.current=true;setBusy(true);setMessage("");
  try{
   const result=parseTrialAdmin(await api.current("/rest/v1/rpc/zc_trial_admin",cmd,"POST"),offerId) as State|null;
   if(!alive.current)return;
   if(!result){setData(null);setRetry(null);setMessage("El servidor no autorizó la operación. Consulta el estado actualizado.");return;}
   setData(result);setRetry(null);
   if(cmd.p_action!=="check"){setReason("");setMessage("Excepción registrada. Consulta la fecha de vencimiento actual; no hubo cobros.");changed.current();}
  }catch{
   if(!alive.current)return;
   setData(null);setRetry(cmd.p_action==="check"?null:cmd);setMessage("No se confirmó la operación. Reintenta la misma solicitud o consulta el estado.");
  }finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 const check=()=>void execute({p_offer:offerId,p_action:"check",p_operation:null,p_days:null,p_reason:null,p_expected_updated_at:null});
 useEffect(()=>{alive.current=true;check();return()=>{alive.current=false;};},[offerId]);
 const action=data?.can_extend?"extend":data?.can_restart?"restart":null;
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!data||!action||busy||retry||![7,15].includes(days)||reason.trim().length<5||reason.trim().length>300)return;
  if(!window.confirm((action==="extend"?"¿Extender":"¿Reactivar")+" la prueba por "+days+" días? Esta es la única excepción de este módulo y no registra cobros."))return;
  void execute({p_offer:offerId,p_action:action,p_operation:crypto.randomUUID(),p_days:days,p_reason:reason.trim(),p_expected_updated_at:data.updated_at});
 }
 return <section aria-label="Gestión de pruebas especiales" className="space-y-4 rounded-2xl border border-zam-orange/40 bg-[#17171e] p-4">
  <div className="flex flex-wrap justify-between gap-2"><div><p className="text-xs font-semibold text-zam-orange">Gestión de pruebas especiales</p><h3 className="text-lg font-bold break-words">{title}</h3><p className="text-xs text-zinc-400">Solo propietario y administrador · Sin cobros</p></div><div className="flex gap-2"><button type="button" disabled={busy} className={btn} onClick={check}>Actualizar</button><button type="button" disabled={busy} className={btn} onClick={onClose}>Cerrar</button></div></div>
  {busy&&<p role="status" className="text-xs text-zinc-400">Consultando servidor…</p>}{message&&<p role="status" className="text-sm break-words">{message}</p>}
  {retry&&<button type="button" disabled={busy} className={btn} onClick={()=>void execute(retry)}>Reintentar misma operación</button>}
  {data&&<>
   <div className="grid grid-cols-2 gap-2"><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">Excepción utilizada</p><p className="text-xl font-bold">{data.exception_used?"1/1":"0/1"}</p></div><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">Vigencia registrada</p><p className="text-sm font-bold">{data.valid_until?date(data.valid_until):"Sin fecha"}</p></div></div>
   {action?<form className="space-y-3 rounded-xl border border-white/10 p-3" onSubmit={submit}>
    <p className="font-semibold">{action==="extend"?"Extender prueba vigente":"Reactivar prueba vencida"}</p>
    <p className="text-xs text-zinc-400">{action==="extend"?"Los días se suman al vencimiento existente.":"Los días se cuentan desde la autorización del servidor."} Una excepción por módulo.</p>
    <label className="block text-sm">Días adicionales<select className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 p-3" value={days} onChange={e=>setDays(Number(e.target.value))} disabled={busy||!!retry}><option value={7}>7 días</option><option value={15}>15 días</option></select></label>
    <label className="block text-sm">Motivo obligatorio<textarea minLength={5} maxLength={300} required rows={2} value={reason} disabled={busy||!!retry} onChange={e=>setReason(e.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 p-3" placeholder="Ej. El cliente necesita finalizar su evaluación"/></label>
    <button className={primary} disabled={busy||!!retry||reason.trim().length<5}>{action==="extend"?"Autorizar extensión":"Autorizar reactivación"}</button>
   </form>:<p className="text-sm text-zinc-400">{data.exception_used?"La excepción ya fue utilizada. No se conceden más mediante este flujo.":"No hay una prueba vigente o vencida elegible para excepción."}</p>}
   <div className="space-y-2"><h4 className="text-sm font-bold">Historial de excepción</h4>{data.history.length===0?<p className="text-xs text-zinc-400">Sin excepciones registradas.</p>:data.history.map(h=><article key={h.id} className="rounded-xl border border-white/10 p-3"><div className="flex flex-wrap justify-between gap-2"><strong className="text-sm">{h.action==="extend"?"Extensión":"Reactivación"} · {h.days} días</strong><span className="text-xs text-zinc-400">{date(h.created_at)}</span></div><p className="text-xs text-zinc-400 break-words">{h.actor} · {h.actor_id}</p><p className="mt-1 text-xs">Anterior: {date(h.previous_until)} · Nueva: {date(h.new_until)}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{h.reason}</p></article>)}</div>
  </>}
 </section>;
}
