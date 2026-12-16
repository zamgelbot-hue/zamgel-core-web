import {useEffect,useRef,useState,type FormEvent} from "react";
import {parseBridgeControl} from "../core/bridge-control-contract.mjs";
type Write=(path:string,payload:Record<string,unknown>,method:"POST"|"PATCH")=>Promise<unknown>;
type History={id:string;actor_id:string;actor:string;issued_at:string;reason:string;created_at:string};
type State={portal_id:string;status:"unissued"|"active"|"expired"|"revoked";published:boolean;issued_at:string|null;expires_at:string|null;server_now:string;last_window_at:string|null;last_window_reads:number|null;history:History[]};
type Cmd={p_portal:string;p_action:"check"|"revoke";p_operation:string|null;p_reason:string|null;p_expected_issued_at:string|null};
const button="rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold hover:border-zam-orange disabled:opacity-50";
const names={unissued:"Sin credencial",active:"Credencial vigente",expired:"Credencial vencida",revoked:"Credencial revocada"};
const format=(s:string|null)=>s?new Date(s).toLocaleString("es-US"):"—";
export function BridgeControl({portalId,write,onClose}:{portalId:string;write:Write;onClose:()=>void}){
 const [data,setData]=useState<State|null>(null),[busy,setBusy]=useState(false),[reason,setReason]=useState(""),[message,setMessage]=useState("");
 const [retry,setRetry]=useState<Cmd|null>(null);
 const lock=useRef(false),alive=useRef(true),api=useRef(write);api.current=write;
 async function execute(cmd:Cmd){
  if(lock.current)return;
  lock.current=true;setBusy(true);setMessage("");
  try{
   const result=parseBridgeControl(await api.current("/rest/v1/rpc/zc_bridge_admin",cmd,"POST"),portalId) as State|null;
   if(!alive.current)return;
   if(!result){setData(null);setRetry(null);setMessage("No autorizado o estado modificado. Actualiza para comprobar.");return;}
   setData(result);setRetry(null);
   if(cmd.p_action==="revoke"){
    if(result.status==="revoked"){setReason("");setMessage("Revocación registrada. Las nuevas consultas de autorización quedan bloqueadas.");}
    else setMessage("El servidor devolvió un estado distinto; vuelve a consultar antes de actuar.");
   }
  }catch{
   if(!alive.current)return;
   setData(null);setRetry(cmd.p_action==="check"?null:cmd);setMessage("No se confirmó la respuesta. Consulta el estado o reintenta la misma operación.");
  }finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 const check=()=>void execute({p_portal:portalId,p_action:"check",p_operation:null,p_reason:null,p_expected_issued_at:null});
 useEffect(()=>{alive.current=true;check();return()=>{alive.current=false;};},[portalId]);
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy||retry||data?.status!=="active"||!data.issued_at||reason.trim().length<5||reason.trim().length>300)return;
  if(!window.confirm("¿Revocar la credencial de esta plantilla de prueba? Bloqueará nuevas autorizaciones; reconectar requiere una credencial nueva."))return;
  void execute({p_portal:portalId,p_action:"revoke",p_operation:crypto.randomUUID(),p_reason:reason.trim(),p_expected_issued_at:data.issued_at});
 }
 return <section aria-label="Conexión de plantilla" className="space-y-4 rounded-2xl border border-zam-orange/35 bg-[#17171e] p-4">
  <div className="flex flex-wrap justify-between gap-2"><div><h3 className="text-lg font-bold">Conexión de plantilla</h3><p className="text-xs text-zinc-400">Laboratorio · Solo propietario y administrador</p></div><div className="flex gap-2"><button type="button" className={button} disabled={busy} onClick={check}>Actualizar</button><button type="button" className={button} disabled={busy} onClick={onClose}>Cerrar</button></div></div>
  {busy&&<p role="status" className="text-xs text-zinc-400">Consultando servidor…</p>}{message&&<p role="status" className="text-sm break-words">{message}</p>}
  {retry&&<button type="button" className={button} disabled={busy} onClick={()=>void execute(retry)}>Reintentar misma operación</button>}
  {data&&<>
   <div className="grid gap-2 sm:grid-cols-2"><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">Estado de credencial</p><p className={"font-bold "+(data.status==="active"?"text-emerald-300":"text-zinc-200")}>{names[data.status]}</p><p className="text-xs text-zinc-400">{data.published?"Portal publicado":"Portal no publicado"} · No confirma disponibilidad de la web</p></div><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">Vencimiento</p><p className="text-sm font-bold">{format(data.expires_at)}</p><p className="text-xs text-zinc-400">Emitida: {format(data.issued_at)}</p></div><div className="rounded-xl border border-white/10 p-3 sm:col-span-2"><p className="text-xs text-zinc-400">Última ventana de consultas (1 minuto)</p><p className="font-semibold">{data.last_window_at?format(data.last_window_at)+" · "+data.last_window_reads+"/60":"Sin consultas registradas"}</p><p className="text-xs text-zinc-400">Es una ventana de actividad, no un monitor en tiempo real. Consultado: {format(data.server_now)}</p></div></div>
   {data.status==="active"&&<form className="space-y-2 rounded-xl border border-red-500/30 p-3" onSubmit={submit}>
    <h4 className="font-semibold text-red-300">Revocar conexión de prueba</h4><p className="text-xs text-zinc-400">Bloquea nuevas autorizaciones; las ya emitidas pueden terminar su vigencia breve. No elimina datos ni modifica módulos o pagos. Para reconectar se necesita aprovisionar otra credencial.</p>
    <label className="block text-sm">Motivo obligatorio<textarea required minLength={5} maxLength={300} rows={2} value={reason} disabled={busy||!!retry} onChange={e=>setReason(e.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 p-3" placeholder="Ej. Rotación preventiva de credenciales"/></label>
    <button className="rounded-xl border border-red-500/50 px-4 py-2 text-sm font-bold text-red-300 disabled:opacity-50" disabled={busy||!!retry||reason.trim().length<5}>Revocar credencial</button>
   </form>}
   <div className="space-y-2"><h4 className="font-bold text-sm">Historial de revocaciones (últimas 20)</h4>{data.history.length===0?<p className="text-xs text-zinc-400">Sin revocaciones registradas.</p>:data.history.map(h=><article key={h.id} className="rounded-xl border border-white/10 p-3"><p className="font-semibold text-sm">{h.actor} · {format(h.created_at)}</p><p className="text-xs text-zinc-400 break-words">Credencial emitida: {format(h.issued_at)} · {h.actor_id}</p><p className="mt-1 text-sm whitespace-pre-wrap break-words">{h.reason}</p></article>)}</div>
  </>}
 </section>;
}
