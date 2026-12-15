import {useState,useEffect,useRef} from "react";
import {Bell,Check,RefreshCw} from "lucide-react";
type Row={id:string;[key:string]:unknown};
const kinds:Record<string,[string,string]>={inquiry_new:["Nueva cotización","New inquiry"],message_new:["Nuevo mensaje","New message"],update_published:["Avance publicado","Published update"],review_requested:["Solicitud de aprobación","Review requested"],review_approved:["Diseño aprobado","Review approved"],review_changes:["Cambios solicitados","Changes requested"],module_requested:["Módulo solicitado","Module requested"],module_approved:["Solicitud de módulo aprobada","Module request approved"],module_declined:["Solicitud de módulo rechazada","Module request declined"]};
const btn="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm disabled:opacity-40";
export function NotificationCenter({en=false,projects,read,mark,onProject}:{en?:boolean;projects:Row[];read:(path:string)=>Promise<unknown>;mark:(id:string)=>Promise<unknown>;onProject?:(id:string)=>void}){
 const [rows,setRows]=useState<Row[]>([]),[unread,setUnread]=useState(false),[busy,setBusy]=useState(true),[saving,setSaving]=useState(""),[error,setError]=useState(false),[more,setMore]=useState(false);
 const reader=useRef(read);reader.current=read;const mounted=useRef(false),seq=useRef(0),lock=useRef(false);
 const t=(es:string,eng:string)=>en?eng:es;
 async function load(filter:boolean,older?:Row){
  const n=++seq.current;setBusy(true);setError(false);
  try{
   const cursor=older?"&or=(created_at.lt."+encodeURIComponent(String(older.created_at))+",and(created_at.eq."+encodeURIComponent(String(older.created_at))+",id.lt."+older.id+"))":"";
   const r=await reader.current("/rest/v1/zc_notifications?select=id,kind,portal_id,created_at,read_at&order=created_at.desc,id.desc&limit=51"+(filter?"&read_at=is.null":"")+cursor);
   if(!Array.isArray(r))throw Error("Invalid response");
   if(mounted.current&&n===seq.current){setRows(old=>older?[...old,...r.slice(0,50).filter(x=>!old.some(y=>x.id===y.id))]:r.slice(0,50));setMore(r.length>50);}
  }catch{if(mounted.current&&n===seq.current){setRows([]);setMore(false);setError(true);}}finally{if(mounted.current&&n===seq.current)setBusy(false);}
 }
 useEffect(()=>{mounted.current=true;void load(unread);return()=>{mounted.current=false;seq.current++;};},[unread]);
 async function markRead(id:string){if(lock.current)return;lock.current=true;setSaving(id);setError(false);try{const r=await mark(id);if(!Array.isArray(r)||r.length!==1||r[0].id!==id||!r[0].read_at)throw Error("Unconfirmed");if(mounted.current)setRows(old=>unread?old.filter(x=>x.id!==id):old.map(x=>x.id===id?{...x,read_at:r[0].read_at}:x));}catch{if(mounted.current)setError(true);}finally{lock.current=false;if(mounted.current)setSaving("");}}
 return <section className="rounded-2xl border border-white/10 bg-[#15151b] p-4 space-y-3">
 <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-bold text-lg"><Bell size={20} className="text-zam-orange"/>{t("Notificaciones","Notifications")}</h2><button className={btn} disabled={busy||!!saving} onClick={()=>void load(unread)}><RefreshCw size={16}/>{t("Actualizar","Refresh")}</button></div>
 <p className="text-xs text-zinc-400">{t("Avisos internos de prueba. Actualización manual.","Internal test notifications. Manual refresh.")}</p>
 <div className="flex flex-wrap items-center gap-2"><button className={btn+(!unread?" bg-zam-orange text-black":"")} aria-pressed={!unread} disabled={!!saving} onClick={()=>setUnread(false)}>{t("Todas","All")}</button><button className={btn+(unread?" bg-zam-orange text-black":"")} aria-pressed={unread} disabled={!!saving} onClick={()=>setUnread(true)}>{t("Sin leer","Unread")}</button><span className="text-xs text-zinc-400" aria-live="polite">{rows.filter(x=>!x.read_at).length} {t("sin leer en esta lista","unread in this list")}</span></div>
 {error&&<p role="alert" className="text-sm text-red-300">{t("No se confirmó la operación. Actualiza para verificar.","Operation not confirmed. Refresh to check.")}</p>}
 {busy?<p role="status" className="text-sm text-zinc-400">{t("Consultando…","Loading…")}</p>:!rows.length?<p className="text-sm text-zinc-400">{t("No hay avisos disponibles.","No notifications available.")}</p>:<div className="max-h-[60vh] space-y-2 overflow-y-auto">{rows.map(r=>{const project=projects.find(p=>p.id===r.portal_id);return <article key={r.id} className={"rounded-xl border p-3 "+(r.read_at?"border-white/10":"border-zam-orange/35 bg-orange-950/20")}><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h3 className="text-sm font-semibold">{kinds[String(r.kind)]?.[en?1:0]??t("Aviso","Notification")}</h3><p className="mt-1 break-words text-xs text-zinc-300">{project?String(project.title):r.portal_id?t("Proyecto asociado","Associated project"):t("Buzón comercial","Commercial inbox")}</p><time className="text-xs text-zinc-400">{new Date(String(r.created_at)).toLocaleString(en?"en-US":"es-US")}</time></div><span className="text-xs text-zinc-400">{r.read_at?t("Leído","Read"):t("Nuevo","New")}</span></div><div className="mt-2 flex flex-wrap gap-2">{!r.read_at&&<button className={btn} disabled={!!saving} onClick={()=>void markRead(r.id)}><Check size={15}/>{t("Marcar como leído","Mark as read")}</button>}{onProject&&project&&<button className={btn} onClick={()=>onProject(project.id)}>{t("Ver proyecto","View project")}</button>}</div></article>})}</div>}
 {more&&rows.length>0&&<button className={btn} disabled={busy||!!saving} onClick={()=>void load(unread,rows[rows.length-1])}>{t("Cargar anteriores","Load older")}</button>}
 </section>;
}
