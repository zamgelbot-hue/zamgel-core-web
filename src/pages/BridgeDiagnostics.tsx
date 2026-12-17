import {useEffect,useRef,useState} from "react";
import {parseBridgeDiagnostics,hasChangedAuthorization} from "../core/bridge-diagnostics-contract.mjs";
type Write=(path:string,payload:Record<string,unknown>,method:"POST"|"PATCH")=>Promise<unknown>;
type Module={key:"catalog"|"inventory"|"inquiry_draft";entitled:boolean;effective:boolean;reason:string;last_granted:boolean|null};
type State={portal_id:string;server_now:string;published:boolean;credential_state:"unissued"|"revoked"|"expired"|"active";expires_at:string|null;registered:boolean;pending:boolean;observation_state:"blocked"|"unobserved"|"recent"|"stale";last_success_at:string|null;last_lease_until:string|null;window_reads:number;modules:Module[]};
const btn="rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold hover:border-zam-orange disabled:opacity-50";
const cred={unissued:"No emitida",revoked:"Revocada",expired:"Vencida",active:"Vigente"};
const observation={blocked:"Consultas bloqueadas",unobserved:"Sin consultas observadas de esta credencial",recent:"Actividad reciente observada",stale:"Sin actividad reciente"};
const moduleNames={catalog:"Catálogo",inventory:"Inventario",inquiry_draft:"Borrador de solicitud"};
const reasons:Record<string,string>={missing:"Oferta no registrada",hidden:"Oferta oculta",suspended:"Suspendido",expired:"Autorización vencida",not_authorized:"Sin autorización activa",invalid_expiration:"Sin vigencia válida",dependency:"Requiere catálogo activo",unpublished:"Portal no publicado",credential_blocked:"Credencial no habilitada",allowed:"Permiso disponible"};
const fmt=(x:string|null)=>x?new Date(x).toLocaleString("es-US"):"—";
export function BridgeDiagnostics({portalId,write,onClose}:{portalId:string;write:Write;onClose:()=>void}){
 const [state,setState]=useState<State|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const alive=useRef(true),lock=useRef(false),api=useRef(write);api.current=write;
 async function refresh(){if(lock.current)return;lock.current=true;setBusy(true);setError("");
  try{const data=parseBridgeDiagnostics(await api.current("/rest/v1/rpc/zc_bridge_diagnostics",{p_portal:portalId},"POST"),portalId) as State|null;if(!alive.current)return;if(!data){setState(null);setError("Diagnóstico no autorizado o respuesta desconocida.");}else setState(data);}
  catch{if(alive.current){setState(null);setError("No se pudo consultar. No se confirma el estado de la conexión.");}}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 useEffect(()=>{alive.current=true;void refresh();return()=>{alive.current=false;};},[portalId]);
 const expiring=state?.credential_state==="active"&&!!state.expires_at&&Date.parse(state.expires_at)-Date.parse(state.server_now)<=86400000;
 return <section aria-label="Diagnóstico de conexión" className="space-y-4 rounded-2xl border border-zam-orange/35 bg-[#17171e] p-4">
 <div className="flex flex-wrap justify-between gap-2"><div><h3 className="text-lg font-bold">Bridge Diagnostics</h3><p className="text-xs text-zinc-400">Observación pasiva · Solo lectura · Entorno de prueba</p></div><div className="flex gap-2"><button type="button" className={btn} disabled={busy} onClick={()=>void refresh()}>Actualizar</button><button type="button" className={btn} disabled={busy} onClick={onClose}>Cerrar</button></div></div>
 {busy&&<p role="status">Consultando…</p>}{error&&<p role="alert" className="text-sm text-amber-300">{error}</p>}
 {state&&<><div className="grid gap-2 sm:grid-cols-2"><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">Credencial</p><p className="font-bold">{cred[state.credential_state]}</p><p className="text-xs">Vence: {fmt(state.expires_at)}</p>{expiring&&<p className="text-xs text-amber-300">Vence dentro de 24 horas.</p>}</div><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">Conexión observada por Core</p><p className={"font-bold "+(state.observation_state==="recent"?"text-emerald-300":"text-amber-300")}>{observation[state.observation_state]}</p><p className="text-xs">Última respuesta aceptada: {fmt(state.last_success_at)}</p><p className="text-xs">Vigencia de esa respuesta: {fmt(state.last_lease_until)}</p></div><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">Instalación</p><p className="font-semibold">{state.registered?"Registrada":"Sin metadatos de instalación"}</p><p className="text-xs">{state.published?"Portal publicado":"Portal no publicado"} · {state.pending?"Solicitud pendiente":"Sin solicitud pendiente"}</p></div><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-zinc-400">Consultas en el minuto actual</p><p className="font-bold tabular-nums">{state.window_reads}/60</p>{state.window_reads===60&&<p className="text-xs text-amber-300">Cupo del minuto alcanzado.</p>}</div></div>
 <p className="text-xs text-zinc-400">Actividad reciente = respuesta emitida en los últimos 5 minutos. No confirma que la web esté en línea, que recibió la respuesta o que el módulo funciona de extremo a extremo. Consultado: {fmt(state.server_now)}.</p>
 <div className="space-y-2"><h4 className="font-bold">Permisos del conector</h4>{state.modules.map(m=><article key={m.key} className="rounded-xl border border-white/10 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{moduleNames[m.key]}</p><span className={m.effective?"text-emerald-300 text-xs":"text-amber-300 text-xs"}>{reasons[m.reason]}</span></div><p className="text-xs text-zinc-400">Última respuesta: {m.last_granted===null?"No observada":m.last_granted?"Permitido":"Bloqueado"}</p>{hasChangedAuthorization(m)&&<p className="mt-1 text-xs text-amber-300">El permiso actual difiere de la última respuesta emitida.</p>}</article>)}</div>
 </>}
 </section>;
}
