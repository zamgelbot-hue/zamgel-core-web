import {useEffect,useRef,useState,type FormEvent} from "react";
import {memberName} from "./previewPresentation.js";
type Row={id:string;[key:string]:unknown};
type Api={read:(path:string)=>Promise<unknown>;write:(payload:Record<string,unknown>)=>Promise<unknown>};
const button="rounded-xl border border-white/15 px-3 py-2 text-sm hover:border-zam-orange disabled:opacity-50";
const field="mt-2 w-full rounded-xl border border-white/15 bg-black/40 p-3 text-white";
const str=(r:Row,k:string)=>String(r[k]??"");
const select="id,portal_id,sender_id,sender_role,body,created_at";
const limit=50;
export function ProjectMessages({portalId,admin=false,canSend=true,en=false,viewerId,read,write}:Api&{portalId:string;admin?:boolean;canSend?:boolean;en?:boolean;viewerId?:string}){
 const [messages,setMessages]=useState<Row[]>([]),[draft,setDraft]=useState(""),[loading,setLoading]=useState(false),[saving,setSaving]=useState(false),[more,setMore]=useState(false),[error,setError]=useState(""),[ready,setReady]=useState(false);
 const [identities,setIdentities]=useState<Row[]>([]);
 const reader=useRef(read);reader.current=read;
 const mounted=useRef(false),lock=useRef(false),retry=useRef<{id:string;body:string}|null>(null),sequence=useRef(0);
 const t=(es:string,english:string)=>en?english:es;
 async function load(older?:Row){
  const seq=++sequence.current;setLoading(true);setError("");
  try{
   const cursor=older?"&or=(created_at.lt."+encodeURIComponent(str(older,"created_at"))+",and(created_at.eq."+encodeURIComponent(str(older,"created_at"))+",id.lt."+encodeURIComponent(older.id)+"))":"";
   const r=await reader.current("/rest/v1/zc_portal_messages?select="+select+"&portal_id=eq."+encodeURIComponent(portalId)+"&order=created_at.desc,id.desc&limit="+(limit+1)+cursor) as Row[];
   if(!Array.isArray(r))throw Error("Invalid response");
   if(!mounted.current||seq!==sequence.current)return;
   const next=r.slice(0,limit).reverse();
   if(admin){try{const people=await reader.current("/rest/v1/rpc/zc_portal_member_directory?p_portal="+encodeURIComponent(portalId));if(mounted.current&&seq===sequence.current)setIdentities(Array.isArray(people)?people:[]);}catch{if(mounted.current&&seq===sequence.current)setIdentities([]);}}
   if(!mounted.current||seq!==sequence.current)return;
   setMessages(old=>older?[...next.filter(x=>!old.some(y=>y.id===x.id)),...old]:next);setMore(r.length>limit);setReady(true);
  }catch{if(mounted.current&&seq===sequence.current){setError("read");setReady(false);setMessages([]);setMore(false);}}
  finally{if(mounted.current&&seq===sequence.current)setLoading(false);}
 }
 useEffect(()=>{mounted.current=true;void load();return()=>{mounted.current=false;sequence.current++;};},[portalId]);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const body=draft.trim();if(lock.current||!ready||!canSend||loading||!body||body.length>3000)return;
  const pending=retry.current&&retry.current.body===body?retry.current:{id:crypto.randomUUID(),body};retry.current=pending;
  lock.current=true;setSaving(true);setError("");
  try{
   let confirmed=false;
   try{const result=await write({id:pending.id,portal_id:portalId,body});confirmed=Array.isArray(result)&&result.length===1&&result[0].id===pending.id;}
   catch{/* Check a retry or an ambiguous network response by its stable identifier. */}
   if(!confirmed){const result=await reader.current("/rest/v1/zc_portal_messages?select="+select+"&portal_id=eq."+encodeURIComponent(portalId)+"&id=eq."+pending.id+"&limit=1") as Row[];confirmed=Array.isArray(result)&&result.some(r=>r.id===pending.id&&r.body===body&&r.sender_role===(admin?"team":"client"));}
   if(!confirmed)throw Error("Unconfirmed");
   if(!mounted.current)return;retry.current=null;setDraft("");await load();
  }catch{if(mounted.current)setError("send");}
  finally{lock.current=false;if(mounted.current)setSaving(false);}
 }
 return <section className="rounded-2xl border border-white/10 bg-[#15151b] p-4 space-y-4">
 <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-bold">{t("Mensajes del proyecto","Project messages")}</h2><p className="text-xs text-zinc-400">{t("Conversación privada de prueba · actualización manual","Private test conversation · manual refresh")}</p></div><button type="button" disabled={loading||saving} onClick={()=>void load()} className={button}>{t("Actualizar","Refresh")}</button></div>
 {error&&<p role="alert" className="text-sm text-red-300">{error==="send"?t("No se confirmó el envío. Puedes reintentar el mismo texto sin duplicarlo.","Send not confirmed. You can retry the same text without duplicating it."):t("No se pudo consultar la conversación.","Could not load the conversation.")}</p>}
 {loading&&<p role="status" className="text-xs text-zinc-400">{t("Consultando…","Loading…")}</p>}
 {more&&<button type="button" disabled={loading||saving} className={button} onClick={()=>void load(messages[0])}>{t("Ver mensajes anteriores","Load older messages")}</button>}
 <div role="log" aria-label={t("Historial de mensajes","Message history")} className="max-h-[55vh] overflow-y-auto space-y-3">
 {messages.map(m=>{const own=admin?m.sender_role==="team":!!viewerId&&m.sender_id===viewerId;return <article key={m.id} className={"max-w-[92%] rounded-xl border p-3 "+(own?"ml-auto bg-orange-950/30 border-zam-orange/30":"mr-auto bg-black/30 border-white/10")}><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-xs text-zam-orange">{m.sender_role==="team"?"Zamgel Core":admin?(memberName(identities,String(m.sender_id))||t("Cliente","Client")):own?t("Tú","You"):t("Otro participante","Other participant")}</strong><time className="text-xs text-zinc-400" dateTime={str(m,"created_at")}>{new Date(str(m,"created_at")).toLocaleString(en?"en-US":"es-US")}</time></div><p className="mt-2 whitespace-pre-wrap break-words text-sm">{str(m,"body")}</p></article>;})}
 {!messages.length&&ready&&!loading&&<p className="py-4 text-center text-sm text-zinc-400">{t("Todavía no hay mensajes.","No messages yet.")}</p>}</div>
 {canSend?<form onSubmit={submit} className="space-y-2"><label className="block text-sm">{t("Escribir mensaje","Write a message")}<textarea value={draft} onChange={e=>setDraft(e.target.value)} disabled={saving} required maxLength={3000} rows={3} className={field}/></label><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-zinc-400">{draft.length}/3000 · {t("No compartas contraseñas.","Do not share passwords.")}</p><button disabled={!ready||loading||saving||!draft.trim()} className="rounded-xl bg-zam-orange px-4 py-3 text-sm font-bold text-black disabled:opacity-50">{saving?t("Enviando…","Sending…"):t("Enviar mensaje de prueba","Send test message")}</button></div></form>:<p className="text-sm text-zinc-400">{t("Publica el proyecto para habilitar los mensajes.","Publish the project to enable messages.")}</p>}
 </section>;
}
export function MessagesCenter({portals,recent,read,write,initialPortal=""}:Api&{portals:Row[];recent:Row[];initialPortal?:string}){
 const [selected,setSelected]=useState(initialPortal),[search,setSearch]=useState("");
 const current=portals.find(p=>p.id===selected);
 const visible=portals.filter(p=>str(p,"title").toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>{const at=recent.find(r=>r.portal_id===a.id)?.created_at,bt=recent.find(r=>r.portal_id===b.id)?.created_at;return String(bt??"").localeCompare(String(at??""))||str(a,"title").localeCompare(str(b,"title"));});
 return <section className="space-y-4"><div><h2 className="text-xl font-bold">Bandeja privada por proyecto</h2><p className="text-sm text-zinc-400">Hasta 50 proyectos recientes. Los mensajes quedan registrados; no se envían correos ni SMS.</p></div><div className="grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)]"><div className="space-y-2"><label className="block text-sm">Buscar proyecto<input className={field} value={search} onChange={e=>setSearch(e.target.value)}/></label>{visible.map(p=><button key={p.id} type="button" aria-pressed={selected===p.id} className={"w-full rounded-xl border p-3 text-left "+(selected===p.id?"border-zam-orange bg-orange-950/20":"border-white/10 bg-[#15151b]")} onClick={()=>setSelected(p.id)}><strong className="block break-words text-sm">{str(p,"title")}</strong><span className="text-xs text-zinc-400">{p.published===true?"Publicado":"Borrador"}</span></button>)}{!visible.length&&<p className="text-sm text-zinc-400">No hay proyectos disponibles.</p>}</div><div className="min-w-0">{current?<ProjectMessages key={current.id} portalId={current.id} admin canSend={current.published===true} read={read} write={write}/>:<p className="rounded-xl border border-white/10 p-6 text-sm text-zinc-400">Selecciona una conversación.</p>}</div></div></section>;
}
