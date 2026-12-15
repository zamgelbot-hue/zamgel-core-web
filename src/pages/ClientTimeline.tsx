import {useState,useEffect,useRef,type ReactNode} from "react";
import {Timeline} from "./ProjectTimeline";
type Row={id:string;[key:string]:unknown};
const btn="rounded-lg border border-white/15 px-3 py-2 text-sm min-h-11 disabled:opacity-40";
export function ClientTimeline({portalId,en,read,renderExtra}:{portalId:string;en:boolean;read:(p:string)=>Promise<unknown>;renderExtra:(r:Row)=>ReactNode}){
 const [rows,setRows]=useState<Row[]>([]),[busy,setBusy]=useState(true),[error,setError]=useState(false),[more,setMore]=useState(false);
 const alive=useRef(false),seq=useRef(0),reader=useRef(read);reader.current=read;
 const t=(es:string,eng:string)=>en?eng:es;
 async function load(last?:Row){
  const n=++seq.current;setBusy(true);setError(false);
  const date=last?encodeURIComponent(String(last.work_date)):"",created=last?encodeURIComponent(String(last.created_at)):"",id=last?encodeURIComponent(last.id):"";
  const cursor=last?"&or=(work_date.lt."+date+",and(work_date.eq."+date+",created_at.lt."+created+"),and(work_date.eq."+date+",created_at.eq."+created+",id.lt."+id+"))":"";
  try{const r=await reader.current("/rest/v1/zc_portal_updates?select=id,portal_id,title,body,work_date,category,highlights,next_step,created_at&portal_id=eq."+encodeURIComponent(portalId)+"&published=eq.true&order=work_date.desc,created_at.desc,id.desc&limit=31"+cursor);if(!Array.isArray(r))throw Error("Invalid response");if(alive.current&&n===seq.current){setRows(old=>last?[...old,...r.slice(0,30).filter(x=>!old.some(y=>y.id===x.id))]:r.slice(0,30));setMore(r.length>30);}}catch{if(alive.current&&n===seq.current){setRows([]);setMore(false);setError(true);}}finally{if(alive.current&&n===seq.current)setBusy(false);}
 }
 useEffect(()=>{alive.current=true;setRows([]);setMore(false);void load();return()=>{alive.current=false;++seq.current;};},[portalId]);
 return <section className="space-y-3"><div className="flex flex-wrap gap-2"><button className={btn} disabled={busy} onClick={()=>void load()}>{t("Actualizar historial","Refresh timeline")}</button></div>{error?<p role="alert" className="text-red-300 text-sm">{t("No se pudo consultar el historial. Actualiza para reintentar.","Unable to load timeline. Refresh to retry.")}</p>:<>{busy&&<p role="status" className="text-sm">{t("Consultando avances…","Loading updates…")}</p>}{(!busy||rows.length>0)&&<Timeline rows={rows} en={en} renderExtra={renderExtra}/>}</>}{more&&<button disabled={busy} className={btn} onClick={()=>void load(rows[rows.length-1])}>{t("Consultar avances anteriores","Load earlier updates")}</button>}</section>;
}
