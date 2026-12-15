import {useState} from "react";
import {planReferences} from "../data/commercial";
type Cadence="one_time"|"monthly"|"annual";
type Item={label:string;cadence:Cadence;amount:string};
export type PricingDraft={items:Item[];discount:string;terms:string};
type Detail={items:{label:string;cadence:Cadence;amount_cents:number}[];discount_cents:number;terms:string};
type Row={id:string;[key:string]:unknown};
const cadenceLabels:Record<Cadence,string>={one_time:"Pago único",monthly:"Mensual",annual:"Anual"};
const field="w-full rounded-lg border border-white/15 bg-[#0d0d12] p-3 text-sm text-white";
const btn="rounded-lg border border-white/15 px-3 py-2 text-sm min-h-11 disabled:opacity-40";
const money=(c:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(c/100);
const dollars=(n:number)=>(n/100).toFixed(2);
export const emptyPricing=():PricingDraft=>({items:[{label:"",cadence:"one_time",amount:"0.00"}],discount:"0.00",terms:""});
export function readPricing(raw:unknown):PricingDraft|null{if(!raw||typeof raw!=="object")return null;const d=raw as Detail;if(!Array.isArray(d.items))return null;return {items:d.items.map(i=>({label:i.label,cadence:i.cadence,amount:dollars(i.amount_cents)})),discount:dollars(d.discount_cents),terms:d.terms};}
function cents(value:string){if(!/^\d+(\.\d{1,2})?$/.test(value.trim()))throw Error("Importes en USD con máximo dos decimales.");const n=Math.round(Number(value)*100);if(!Number.isSafeInteger(n)||n<0||n>100000000)throw Error("Importe fuera de rango.");return n;}
export function validatePricing(d:PricingDraft){
 if(d.items.length<1||d.items.length>30)throw Error("Agrega de 1 a 30 partidas.");
 const items=d.items.map(i=>{if(!i.label.trim()||i.label.trim().length>200||!Object.prototype.hasOwnProperty.call(cadenceLabels,i.cadence))throw Error("Completa el nombre y la modalidad de cada partida.");return {label:i.label.trim(),cadence:i.cadence,amount_cents:cents(i.amount)};});
 const discount_cents=cents(d.discount),total=(cadence:Cadence)=>items.filter(i=>i.cadence===cadence).reduce((s,i)=>s+i.amount_cents,0),initial=total("one_time")-discount_cents,monthly=total("monthly"),annual=total("annual");
 if(initial<0)throw Error("El descuento supera el importe inicial.");if([initial,monthly,annual].some(x=>x>100000000))throw Error("Total fuera de rango.");
 if(d.terms.length>4000)throw Error("Condiciones demasiado extensas.");
 return {detail:{items,discount_cents,terms:d.terms.trim()},initial,monthly,annual};
}
export function QuotePricingEditor({value,onChange,disabled}:{value:PricingDraft;onChange:(p:PricingDraft)=>void;disabled:boolean}){
 const [plan,setPlan]=useState("");let totals:ReturnType<typeof validatePricing>|null=null;try{totals=validatePricing(value);}catch{}
 const change=(i:number,part:Partial<Item>)=>onChange({...value,items:value.items.map((x,j)=>i===j?{...x,...part}:x)});
 function addPlan(){const p=planReferences[Number(plan)];if(!p||plan==="")return;const item:Item={label:p.name[0],cadence:"one_time",amount:Number(p.price.replace(/,/g,"")).toFixed(2)};const first=value.items.length===1&&!value.items[0].label.trim();onChange({...value,items:first?[item]:[...value.items,item]});setPlan("");}
 return <section className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-3"><h4 className="font-bold">ZC Quote Builder</h4><p className="text-xs text-zinc-400">Precios de referencia de los seis planes. Agrega las partidas y condiciones acordadas; no genera cargos ni impuestos automáticamente.</p>
 {!disabled&&<div className="flex flex-wrap gap-2"><select className={field+" flex-1"} aria-label="Plan comercial" value={plan} onChange={e=>setPlan(e.target.value)}><option value="">Añadir plan comercial…</option>{planReferences.map((p,i)=><option key={i} value={i}>{p.name[0]} · {p.price} USD</option>)}</select><button type="button" disabled={!plan||value.items.length>=30} className={btn} onClick={addPlan}>Añadir plan</button></div>}
 {value.items.map((i,n)=><div key={n} className="grid gap-2 rounded-lg border border-white/10 p-3 sm:grid-cols-[minmax(0,1fr)_120px_110px_auto]"><label className="text-xs text-zinc-300">Partida {n+1}<input className={field} required maxLength={200} disabled={disabled} value={i.label} onChange={e=>change(n,{label:e.target.value})}/></label><label className="text-xs text-zinc-300">Modalidad<select className={field} disabled={disabled} value={i.cadence} onChange={e=>change(n,{cadence:e.target.value as Cadence})}>{Object.entries(cadenceLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label className="text-xs text-zinc-300">USD<input className={field} type="number" min="0" max="1000000" step=".01" required disabled={disabled} value={i.amount} onChange={e=>change(n,{amount:e.target.value})}/></label><button type="button" className={btn+" self-end"} disabled={disabled||value.items.length===1} onClick={()=>onChange({...value,items:value.items.filter((_,j)=>n!==j)})}>Quitar</button></div>)}
 {!disabled&&<button type="button" className={btn} disabled={value.items.length>=30} onClick={()=>onChange({...value,items:[...value.items,{label:"",cadence:"one_time",amount:"0.00"}]})}>+ Partida personalizada</button>}
 <label className="block text-sm">Descuento sobre pago inicial (USD)<input className={field} disabled={disabled} type="number" min="0" max="1000000" step=".01" required value={value.discount} onChange={e=>onChange({...value,discount:e.target.value})}/></label>
 <label className="block text-sm">Condiciones comerciales<textarea className={field} disabled={disabled} rows={4} maxLength={4000} value={value.terms} onChange={e=>onChange({...value,terms:e.target.value})} placeholder="Alcance del mantenimiento, dominio, vigencia, condiciones de entrega y conceptos no incluidos."/></label>
 <div className="grid gap-2 sm:grid-cols-3">{[["Pago inicial",totals?.initial],["Mensualidad",totals?.monthly],["Anualidad",totals?.annual]].map(([l,v])=><div className="rounded-lg bg-[#15151b] p-3" key={String(l)}><p className="text-xs text-zinc-400">{l}</p><p className="font-bold text-zam-orange">{v===undefined?"—":money(Number(v))}</p></div>)}</div>{!totals&&<p className="text-xs text-zinc-400">Completa las partidas para calcular los totales.</p>}
 </section>;
}
export function QuotePricingSummary({row,contact}:{row:Row;contact:string}){
 const [open,setOpen]=useState(false),[notice,setNotice]=useState(""),[copy,setCopy]=useState(false);
 const draft=readPricing(row.pricing_detail);if(!draft)return null;let t:ReturnType<typeof validatePricing>;try{t=validatePricing(draft);}catch{return <p role="alert">No se pudo verificar el detalle de la cotización.</p>;}
 const text=["ZAMGEL CORE — PROPUESTA DE PRUEBA",String(row.title),contact,"Vigencia: "+String(row.valid_until??"Por definir"),"",...t.detail.items.map(i=>i.label+" — "+money(i.amount_cents)+" ("+cadenceLabels[i.cadence]+")"),"Descuento inicial: "+money(t.detail.discount_cents),"Pago inicial: "+money(t.initial),"Mensualidad: "+money(t.monthly),"Anualidad: "+money(t.annual),"","Alcance:",String(row.scope??""),"","Condiciones:",t.detail.terms,"","Simulación · Sin cargos ni envío automático."].join("\n");
 async function copyText(){try{await navigator.clipboard.writeText(text);setNotice("Propuesta copiada.");}catch{setCopy(true);setNotice("Copia el texto manualmente.");}}
 return <div className="mt-3 space-y-2"><p className="text-sm">Mensualidad: {money(t.monthly)} · Anualidad: {money(t.annual)}</p><button type="button" className={btn} aria-expanded={open} onClick={()=>setOpen(v=>!v)}> {open?"Ocultar propuesta":"Ver propuesta detallada"}</button>{open&&<div className="space-y-3 rounded-lg border border-white/10 p-3"><pre className="whitespace-pre-wrap break-words text-sm font-sans">{text}</pre><button type="button" className={btn} onClick={()=>void copyText()}>Copiar propuesta de prueba</button>{notice&&<p role="status" className="text-xs">{notice}</p>}{copy&&<textarea readOnly value={text} rows={12} className={field}/>}</div>}</div>;
}
