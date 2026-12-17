import {useEffect,useRef,useState,type FormEvent} from "react";
import {isUuid,parseBridgeProvision} from "../core/bridge-provision-contract.mjs";
type Write=(path:string,payload:Record<string,unknown>,method:"POST"|"PATCH")=>Promise<unknown>;
type EventRow={id:string;workspace_id:string;target_name:string;requested_by:string;reason:string;kind:"issue"|"rotate";state:"pending"|"completed"|"cancelled"|"expired";created_at:string;deadline:string;closed_at:string|null;closed_by:string|null;close_reason:string|null;credential_issued_at:string|null;credential_expires_at:string|null};
type State={portal_id:string;published:boolean;server_now:string;issued_at:string|null;revoked:boolean|null;installation:{workspace_id:string;target_name:string;registered_at:string;updated_at:string}|null;history:EventRow[]};
type Cmd={p_portal:string;p_action:"check"|"request"|"cancel";p_request:string|null;p_workspace:string|null;p_target_name:string|null;p_reason:string|null;p_expected_issued_at:string|null;p_expected_revoked:boolean|null};
const btn="rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold hover:border-zam-orange disabled:opacity-50";
const field="mt-1 w-full min-w-0 rounded-xl border border-white/15 bg-black/40 p-3";
const fmt=(s:string|null)=>s?new Date(s).toLocaleString("es-US"):"—";
const labels={pending:"Pendiente de operador",completed:"Credencial registrada",cancelled:"Cancelada",expired:"Solicitud vencida"};
export function BridgeProvisioning({portalId,write,onClose}:{portalId:string;write:Write;onClose:()=>void}){
 const [data,setData]=useState<State|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[retry,setRetry]=useState<Cmd|null>(null);
 const [workspace,setWorkspace]=useState(""),[name,setName]=useState(""),[reason,setReason]=useState(""),[cancelReason,setCancelReason]=useState("");
 const lock=useRef(false),alive=useRef(true),api=useRef(write);api.current=write;
 async function execute(cmd:Cmd){
  if(lock.current)return;
  lock.current=true;setBusy(true);setMessage("");
  try{
   const result=parseBridgeProvision(await api.current("/rest/v1/rpc/zc_bridge_provision_admin",cmd,"POST"),portalId) as State|null;
   if(!alive.current)return;
   if(!result){setData(null);setRetry(null);setMessage("Solicitud no autorizada o estado modificado. Actualiza.");return;}
   setData(result);setRetry(null);
   if(result.installation){setWorkspace(result.installation.workspace_id);setName(result.installation.target_name);}
   if(cmd.p_action!=="check"){
    const item=result.history.find(x=>x.id===cmd.p_request);
    setMessage(item?"Solicitud: "+labels[item.state]+". La conexión externa aún requiere verificación.":"Actualiza para consultar el resultado.");
    setReason("");setCancelReason("");
   }
  }catch{if(alive.current){setData(null);setRetry(cmd.p_action==="check"?null:cmd);setMessage("No se confirmó la operación. Consulta el estado o reintenta la misma solicitud.");}}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 const check=()=>void execute({p_portal:portalId,p_action:"check",p_request:null,p_workspace:null,p_target_name:null,p_reason:null,p_expected_issued_at:null,p_expected_revoked:null});
 useEffect(()=>{alive.current=true;check();return()=>{alive.current=false;};},[portalId]);
 const pending=data?.history.find(r=>r.state==="pending");
 function request(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!data?.published||pending||busy||retry||!isUuid(workspace.trim())||name.trim().length<3||name.trim().length>80||reason.trim().length<5||reason.trim().length>300)return;
  if(!window.confirm(data.issued_at?"¿Preparar renovación? La credencial anterior permanece vigente hasta la activación privada.":"¿Autorizar una nueva credencial de prueba?"))return;
  void execute({p_portal:portalId,p_action:"request",p_request:crypto.randomUUID(),p_workspace:workspace.trim().toLowerCase(),p_target_name:name.trim(),p_reason:reason.trim(),p_expected_issued_at:data.issued_at,p_expected_revoked:data.revoked});
 }
 function cancel(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!pending||busy||retry||cancelReason.trim().length<5||cancelReason.trim().length>300)return;
  if(!window.confirm("¿Cancelar la solicitud? No modifica la credencial actual."))return;
  void execute({p_portal:portalId,p_action:"cancel",p_request:pending.id,p_workspace:null,p_target_name:null,p_reason:cancelReason.trim(),p_expected_issued_at:null,p_expected_revoked:null});
 }
 return <section aria-label="Aprovisionamiento de plantilla" className="space-y-4 rounded-2xl border border-zam-orange/30 bg-[#17171e] p-4">
  <div className="flex flex-wrap justify-between gap-2"><div><h3 className="text-lg font-bold">Aprovisionamiento de plantilla</h3><p className="text-xs text-zinc-400">Laboratorio · Una instalación por proyecto</p></div><div className="flex gap-2"><button type="button" className={btn} disabled={busy} onClick={check}>Actualizar</button><button type="button" className={btn} disabled={busy} onClick={onClose}>Cerrar</button></div></div>
  {busy&&<p role="status">Consultando servidor…</p>}{message&&<p role="status" className="text-sm break-words">{message}</p>}{retry&&<button type="button" className={btn} disabled={busy} onClick={()=>void execute(retry)}>Reintentar misma operación</button>}
  {data&&<>
   <div className="grid gap-2 sm:grid-cols-2"><div className="min-w-0 rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">Instalación registrada en Core</p><p className="font-bold break-words">{data.installation?.target_name??"Sin registro"}</p>{data.installation&&<p className="text-xs break-all">{data.installation.workspace_id}</p>}</div><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">Credencial</p><p className="font-bold">{data.issued_at?(data.revoked?"Revocada":"Emitida (consulta vigencia en Conexión)"):"Sin credencial"}</p><p className="text-xs text-zinc-400">{fmt(data.issued_at)}</p></div></div>
   {!data.published&&<p className="text-sm text-zinc-400">Publica el portal de prueba antes de solicitar una conexión.</p>}
   {pending?<form onSubmit={cancel} className="space-y-3 rounded-xl border border-amber-400/35 p-3"><p className="font-bold text-amber-300">Pendiente de operador · {pending.kind==="issue"?"Emisión":"Renovación"}</p><p className="text-sm break-words">{pending.target_name}</p><p className="text-xs break-all">Workspace: {pending.workspace_id}</p><p className="text-xs break-all">Solicitud: {pending.id}</p><p className="text-sm">Vence: {fmt(pending.deadline)}</p><p className="text-xs text-zinc-400">Esta solicitud no modifica la credencial.</p><label className="block text-sm">Motivo de cancelación<textarea className={field} rows={2} required minLength={5} maxLength={300} value={cancelReason} disabled={busy||!!retry} onChange={e=>setCancelReason(e.target.value)}/></label><button className={btn} disabled={busy||!!retry||cancelReason.trim().length<5}>Cancelar solicitud</button></form>:data.published&&<form onSubmit={request} className="space-y-3 rounded-xl border border-white/10 p-3">
    <h4 className="font-bold">{data.issued_at?"Solicitar renovación":"Solicitar primera conexión"}</h4><p className="text-xs text-zinc-400">Autorización: 24 horas. Vigencia de la credencial: 7 días. No ingreses secretos.</p>
    <label className="block text-sm">Nombre de instalación<input className={field} required minLength={3} maxLength={80} value={name} disabled={busy||!!retry} onChange={e=>setName(e.target.value)}/></label>
    <label className="block text-sm">UUID del workspace de Framework<input className={field} required maxLength={36} value={workspace} readOnly={!!data.installation} disabled={busy||!!retry} onChange={e=>setWorkspace(e.target.value)}/></label>
    <label className="block text-sm">Motivo<textarea className={field} rows={2} required minLength={5} maxLength={300} value={reason} disabled={busy||!!retry} onChange={e=>setReason(e.target.value)}/></label>
    <button className="rounded-xl bg-zam-orange px-3 py-2 text-sm font-bold text-black disabled:opacity-50" disabled={busy||!!retry||!isUuid(workspace.trim())||name.trim().length<3||reason.trim().length<5}>{data.issued_at?"Autorizar renovación":"Autorizar emisión"}</button>
   </form>}
   <div className="space-y-2"><h4 className="font-bold text-sm">Historial de solicitudes (últimas 20)</h4>{!data.history.length?<p className="text-xs text-zinc-400">Sin solicitudes.</p>:data.history.map(h=><article key={h.id} className="rounded-xl border border-white/10 p-3"><p className="font-semibold text-sm break-words">{labels[h.state]} · {h.kind==="issue"?"Emisión":"Renovación"}</p><p className="text-xs text-zinc-400 break-words">{fmt(h.created_at)} · {h.target_name}</p><p className="text-xs break-all">Autorizó: {h.requested_by}</p><p className="text-xs break-all">Workspace: {h.workspace_id}</p><p className="text-sm whitespace-pre-wrap break-words">{h.reason}</p>{h.close_reason&&<p className="text-xs break-words">Cancelación: {h.close_reason} · {h.closed_by}</p>}{h.credential_expires_at&&<p className="text-xs">Credencial vence: {fmt(h.credential_expires_at)}</p>}</article>)}</div>
  </>}
 </section>;
}
