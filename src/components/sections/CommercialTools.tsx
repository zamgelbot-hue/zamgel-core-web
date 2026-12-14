import { useState, type FormEvent } from "react";
import { Check, Minus, ArrowUpRight } from "lucide-react";
import { planReferences, portfolio, localize as t, type Language } from "../../data/commercial";
import { quoteHref } from "./CommercialCatalog";

const rows: {label:[string,string]; plans:number[]; conditional?:boolean}[] = [
  {label:["Página y contacto","Website & contact"],plans:[0,1,2,3,4,5]},
  {label:["Más secciones, mapa y SEO básico","Extra sections, map & basic SEO"],plans:[1,2]},
  {label:["Animaciones e interacciones avanzadas","Advanced animations & interactions"],plans:[2]},
  {label:["Menú digital y QR","Digital menu & QR"],plans:[3,4,5]},
  {label:["Panel, pedidos, POS e inventario","Dashboard, orders, POS & inventory"],plans:[4,5]},
  {label:["Roles, pagos, automatización e IA","Roles, payments, automation & AI"],plans:[5],conditional:true},
];
export function PackageCompare({lang="es"}:{lang?:Language}) {
  const en=lang==="en";
  const [left,setLeft]=useState(0);
  const [right,setRight]=useState(2);
  const selected=[left,right];
  return <section lang={lang} className="mx-auto max-w-7xl rounded-3xl border border-white/10 bg-black/35 p-5 sm:p-8">
    <h2 className="font-heading text-3xl font-bold text-white">{en?"Compare two packages":"Compara dos paquetes"}</h2>
    <p className="mt-3 text-sm leading-6 text-zinc-300">{en?"Compare starting scope. A dash means not explicitly included in the standard package; other features and ongoing costs can be quoted.":"Compara el alcance inicial. Un guion indica que no está expresamente incluido en el paquete estándar; otras funciones y costos recurrentes pueden cotizarse."}</p>
    <div className="mt-6 grid grid-cols-2 gap-3">{selected.map((index,side)=><label key={side} className="min-w-0 text-sm text-zinc-300">{en?"Package":"Paquete"} {side+1}<select value={index} onChange={e=>(side===0?setLeft:setRight)(Number(e.target.value))} className="mt-2 w-full rounded-xl border border-white/15 bg-zam-bg p-3 text-white">{planReferences.map((p,i)=><option key={p.name[0]} value={i}>{t(p.name,lang)}</option>)}</select><span className="mt-3 block font-bold text-zam-orange">{en?"From":"Desde"} ${planReferences[index].price} USD</span></label>)}</div>
    <div className="mt-6 overflow-x-auto"><table className="w-full border-collapse text-sm"><caption className="sr-only">{en?"Feature comparison":"Comparación de funciones"}</caption><thead><tr className="border-b border-white/10 text-left"><th scope="col" className="py-3 pr-2 text-zinc-400">{en?"Feature":"Función"}</th>{selected.map((index,i)=><th key={i} scope="col" className="px-2 py-3 text-center text-white">{t(planReferences[index].name,lang)}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.label[0]} className="border-b border-white/10"><th scope="row" className="py-4 pr-2 text-left font-medium text-zinc-300">{t(r.label,lang)}</th>{selected.map((index,i)=><td key={i} className="px-2 text-center">{r.plans.includes(index)?(r.conditional?<span className="text-xs text-zam-orange">{en?"By scope":"Según alcance"}</span>:<><Check aria-hidden="true" className="mx-auto h-5 w-5 text-zam-orange"/><span className="sr-only">{en?"Included":"Incluido"}</span></>):<><Minus aria-hidden="true" className="mx-auto h-5 w-5 text-zinc-500"/><span className="sr-only">{en?"Not explicitly included":"No incluido expresamente"}</span></>}</td>)}</tr>)}</tbody></table></div>
    <div className="mt-6 grid grid-cols-2 gap-3">{selected.map((index,i)=><a key={i} href={quoteHref(lang,planReferences[index].name[0])} className="rounded-xl border border-zam-orange/40 px-3 py-3 text-center text-sm font-bold text-zam-orange hover:bg-zam-orange hover:text-black">{en?"Quote this package":"Cotizar este paquete"}</a>)}</div>
  </section>;
}

const needs:[string,string][] = [["Página web","Website"],["Menú o catálogo","Menu or catalog"],["Tienda y pagos","Store & payments"],["Panel administrativo","Management dashboard"],["POS e inventario","POS & inventory"],["Agenda y citas","Scheduling"],["NFC y QR","NFC & QR"],["Automatización","Automation"],["Identidad visual","Branding"],["Mantenimiento","Maintenance"]];
const intakeEnabled=import.meta.env.VITE_ZC_PREVIEW_INTAKE_ENABLED==="true";
type PreviewPayload={name:string;business:string;contact:string;plan:string;project:string;features:string[];budget:string;details:string;language:Language};
const field="mt-2 w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-zam-orange";
export function QuoteBuilder({lang="es"}:{lang?:Language}) {
  const en=lang==="en";
  const params=new URLSearchParams(window.location.search);
  const initialPlan=planReferences.find(p=>p.name[0]===params.get("plan"))?.name[0]??"";
  const project=portfolio.find(p=>p.id===params.get("project"));
  const [plan,setPlan]=useState(initialPlan);
  const [chosen,setChosen]=useState<string[]>([]);
  const [prepared,setPrepared]=useState("");
  const [feedback,setFeedback]=useState("");
  const [submission,setSubmission]=useState<{requestId:string;payload:PreviewPayload}|null>(null);
  const [sending,setSending]=useState(false);
  const [receipt,setReceipt]=useState("");
  async function sendPreview(){
    if(!submission||sending||receipt)return;
    setSending(true);setFeedback("");
    try{const response=await fetch("/api/preview-inquiry",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(submission),cache:"no-store",signal:AbortSignal.timeout(15000)});const result=await response.json();if(!response.ok||typeof result.receipt!=="string"){setFeedback(response.status===429?(en?"Preview limit reached. Try again later.":"Límite de pruebas alcanzado. Intenta más tarde."):(en?"Request could not be confirmed. Retry the same request.":"No se pudo confirmar el envío. Reintenta la misma solicitud."));return;}setReceipt(result.receipt);setFeedback(en?"Test request received in ZC Inbox. No email or payment was sent.":"Solicitud de prueba recibida en ZC Inbox. No se envió correo ni se realizó ningún cobro.");}catch{setFeedback(en?"Connection interrupted. Retry the same request to avoid duplication.":"Conexión interrumpida. Reintenta la misma solicitud para evitar duplicados.");}finally{setSending(false);}
  }
  function prepare(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();const data=new FormData(e.currentTarget);
    const selected=planReferences.find(p=>p.name[0]===plan);
    const body=[en?"Project inquiry":"Solicitud de cotización",(en?"Name: ":"Nombre: ")+data.get("name"),(en?"Business: ":"Negocio: ")+data.get("business"),(en?"Contact: ":"Contacto: ")+data.get("contact"),(en?"Package: ":"Paquete: ")+(selected?t(selected.name,lang):(en?"Need guidance":"Necesito orientación")),(en?"Features: ":"Funciones: ")+(needs.filter(n=>chosen.includes(n[0])).map(n=>t(n,lang)).join(", ")|| (en?"To be defined":"Por definir")),...(project?[(en?"Project reference: ":"Proyecto de referencia: ")+project.name]:[]),(en?"Budget: ":"Presupuesto: ")+data.get("budget"),(en?"Details: ":"Detalles: ")+data.get("details")].join("\n\n");
    setPrepared(body);setFeedback("");setReceipt("");
    if(intakeEnabled)setSubmission({requestId:crypto.randomUUID(),payload:{name:String(data.get("name")??"").trim(),business:String(data.get("business")??"").trim(),contact:String(data.get("contact")??"").trim(),plan,project:project?.id??"",features:chosen,budget:String(data.get("budget")??""),details:String(data.get("details")??"").trim(),language:lang}});
  }
  return <section id={en?"contact":"cotizar"} lang={lang} className="scroll-mt-28 border-t border-white/10 px-6 py-20">
    <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.8fr_1.2fr]">
      <div><p className="mb-4 text-xs font-bold uppercase tracking-widest text-zam-orange">{en?"Project planner":"Planificador de proyectos"}</p><h2 className="font-heading text-4xl font-bold text-white md:text-5xl">{en?"Build your quote request":"Prepara tu cotización"}</h2><p className="mt-5 leading-8 text-zinc-300">{en?"Tell us what your business needs. No technical knowledge required. We review scope before quoting. This is not an automatic price or order.":"Dinos qué necesita tu negocio, sin conocimientos técnicos. Revisaremos el alcance antes de cotizar. No es un precio automático ni un pedido."}</p><p className="mt-5 text-sm text-zinc-400">{intakeEnabled?(en?"Private preview: use fictional information only. Review and confirm to send a test to ZC Inbox.":"Vista de prueba privada: usa únicamente información ficticia. Revisa y confirma para enviar una prueba a ZC Inbox."):(en?"This form does not send your information automatically.":"Este formulario no envía tu información automáticamente.")}</p><a className="mt-5 inline-block break-all text-zam-orange" href="mailto:contacto@zamgelcore.com">contacto@zamgelcore.com</a>{project&&<p className="mt-5 rounded-xl border border-zam-orange/30 p-4 text-white">{en?"Reference":"Referencia"}: {project.name}</p>}</div>
      <div className="rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:p-7">
        <form onSubmit={prepare} onChange={()=>{setPrepared("");setFeedback("");setSubmission(null);setReceipt("");}} className="space-y-5"><fieldset disabled={sending} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm text-zinc-300">{en?"Your name":"Tu nombre"}<input className={field} name="name" autoComplete="name" required maxLength={120}/></label><label className="block text-sm text-zinc-300">{en?"Business":"Negocio"}<input className={field} name="business" autoComplete="organization" required maxLength={120}/></label></div>
          <label className="block text-sm text-zinc-300">{en?"Email or phone":"Correo o teléfono"}<input className={field} name="contact" required maxLength={160}/></label>
          <label className="block text-sm text-zinc-300">{en?"Preferred package":"Paquete de interés"}<select className={field} value={plan} onChange={e=>setPlan(e.target.value)}><option value="">{en?"Help me choose":"Ayúdenme a elegir"}</option>{planReferences.map(p=><option key={p.name[0]} value={p.name[0]}>{t(p.name,lang)} — {en?"from":"desde"} ${p.price}</option>)}</select></label>
          <fieldset><legend className="mb-3 text-sm font-semibold text-white">{en?"What do you need?":"¿Qué necesitas?"}</legend><div className="grid gap-2 sm:grid-cols-2">{needs.map(n=><label key={n[0]} className={"flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm "+(chosen.includes(n[0])?"border-zam-orange/60 text-white":"border-white/10 text-zinc-300")}><input type="checkbox" className="h-4 w-4 accent-orange-500" checked={chosen.includes(n[0])} onChange={e=>{const checked=e.target.checked;setChosen(prev=>checked?[...prev,n[0]]:prev.filter(x=>x!==n[0]));}}/>{t(n,lang)}</label>)}</div></fieldset>
          <label className="block text-sm text-zinc-300">{en?"Estimated budget (optional)":"Presupuesto estimado (opcional)"}<select name="budget" className={field}><option>{en?"Not sure yet":"Aún no lo sé"}</option>{["$199–$499","$500–$999","$1,000–$1,999","$2,000+"].map(x=><option key={x}>{x}</option>)}</select></label>
          <label className="block text-sm text-zinc-300">{en?"Describe your project":"Describe tu proyecto"}<textarea className={field} name="details" rows={4} maxLength={1200} required/></label>
          <button type="submit" className="w-full rounded-xl bg-zam-orange px-5 py-4 font-bold text-black">{en?"Prepare request":"Preparar solicitud"}</button>
        </fieldset></form>
        {prepared&&<div className="mt-6 rounded-xl border border-zam-orange/30 p-4"><h3 className="font-bold text-white">{en?"Review your request":"Revisa tu solicitud"}</h3><pre className="my-4 whitespace-pre-wrap break-words font-sans text-sm text-zinc-300">{prepared}</pre><div className="flex flex-wrap gap-3">{intakeEnabled?<button type="button" disabled={sending||!!receipt||!submission} onClick={sendPreview} className="rounded-xl bg-zam-orange px-4 py-3 text-sm font-bold text-black disabled:opacity-50">{sending?(en?"Sending…":"Enviando…"):receipt?(en?"Test received":"Prueba recibida"):(en?"Send test request":"Enviar solicitud de prueba")}</button>:<a href={"mailto:contacto@zamgelcore.com?subject="+encodeURIComponent(en?"Zamgel Core inquiry":"Cotización Zamgel Core")+"&body="+encodeURIComponent(prepared)} className="inline-flex items-center gap-2 rounded-xl bg-zam-orange px-4 py-3 text-sm font-bold text-black">{en?"Open email":"Abrir correo"}<ArrowUpRight size={16}/></a>}<button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(prepared);setFeedback(en?"Copied.":"Copiado.");}catch{setFeedback(en?"Copy manually from the preview.":"Copia manualmente desde la vista previa.");}}} className="rounded-xl border border-white/20 px-4 py-3 text-sm text-white">{en?"Copy request":"Copiar solicitud"}</button></div><p role="status" className="mt-3 text-sm text-zinc-300">{feedback}</p><p className="mt-2 text-xs text-zinc-400">{intakeEnabled?(receipt?(en?"Reference: ":"Folio: ")+receipt:(en?"This is a test, not a real order.":"Esta es una prueba, no un pedido real.")):(en?"Not sent yet. Send it from your email app.":"Aún no se ha enviado. Envíala desde tu aplicación de correo.")}</p></div>}
      </div>
    </div>
  </section>;
}
