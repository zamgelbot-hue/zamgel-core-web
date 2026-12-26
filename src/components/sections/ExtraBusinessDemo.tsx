import {useState} from "react";
import {Check, CalendarDays, Calculator, Gift, Utensils, RotateCcw} from "lucide-react";
import type {Language} from "../../data/commercial";

type DemoProps={scenario:number;lang:Language};
type Copy=readonly [string,string];
const control="min-h-11 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-white hover:border-zam-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-zam-orange";
const primary="min-h-11 rounded-lg bg-zam-orange px-3 py-2 text-sm font-bold text-black disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";
const slots=["10:00 AM","11:00 AM","1:00 PM"];
const addons=[{label:["Visita de diagnóstico","Diagnostic visit"] as Copy,price:25},{label:["Servicio básico","Basic service"] as Copy,price:75},{label:["Material adicional","Additional materials"] as Copy,price:40}];
const dishes=[{label:["Tacos al pastor","Al pastor tacos"] as Copy,price:3.50},{label:["Quesadilla","Quesadilla"] as Copy,price:6.00},{label:["Agua fresca","Fresh fruit drink"] as Copy,price:3.00}];
export function ExtraBusinessDemo({scenario,lang}:DemoProps){
 const en=lang==="en";const t=(x:Copy)=>x[en?1:0],l=(es:string,eng:string)=>en?eng:es;
 const [booked,setBooked]=useState([false,true,false]);
 const [chosen,setChosen]=useState([true,false,false]);
 const [stamps,setStamps]=useState(2),[redeemed,setRedeemed]=useState(false);
 const [available,setAvailable]=useState([true,true,false]);
 const total=addons.reduce((sum,item,i)=>sum+(chosen[i]?item.price:0),0);
 const reset=(fn:()=>void)=><button type="button" onClick={fn} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-zam-orange"><RotateCcw size={16}/>{l("Restablecer demo","Reset demo")}</button>;
 if(scenario===3)return <div className="space-y-3 p-4">
   <div className="flex items-center gap-2"><CalendarDays className="shrink-0 text-zam-orange" size={20}/><strong className="text-white">{l("Agenda de hoy","Today's schedule")}</strong></div>
   <p className="text-sm text-zinc-400">{l("Toca un horario para marcarlo como ocupado o libre.","Tap a time slot to mark it busy or available.")}</p>
   <p className="text-xs font-semibold text-emerald-300" aria-live="polite">{booked.filter(v=>!v).length} {l("horarios libres","available slots")}</p>
   {slots.map((slot,i)=><button key={slot} type="button" aria-pressed={booked[i]} onClick={()=>setBooked(a=>a.map((v,j)=>i===j?!v:v))} className={control+" flex w-full items-center justify-between gap-2 text-left"}><span>{slot}</span><span className={booked[i]?"text-orange-300":"text-emerald-300"}>{booked[i]?l("Ocupado","Busy"):l("Disponible","Available")}</span></button>)}
   {reset(()=>setBooked([false,true,false]))}
 </div>;
 if(scenario===4)return <div className="space-y-3 p-4">
   <div className="flex items-center gap-2"><Calculator className="shrink-0 text-zam-orange" size={20}/><strong className="text-white">{l("Estimado de ejemplo","Sample estimate")}</strong></div>
   <p className="text-sm text-zinc-400">{l("Selecciona los conceptos que quieras incluir.","Choose the items to include.")}</p>
   {addons.map((item,i)=><label key={item.label[0]} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-white/15 p-3 text-sm text-white"><input type="checkbox" checked={chosen[i]} className="h-4 w-4 shrink-0 accent-orange-500" onChange={e=>{const checked=e.target.checked;setChosen(a=>a.map((v,j)=>i===j?checked:v));}}/><span className="flex-1">{t(item.label)}</span><strong className="shrink-0 tabular-nums">${item.price}</strong></label>)}
   <div className="rounded-lg bg-white/5 p-4"><p className="text-xs text-zinc-400">{l("Total ilustrativo (USD)","Illustrative total (USD)")}</p><strong className="text-3xl text-zam-orange" aria-live="polite">${total.toFixed(2)}</strong></div>
   {reset(()=>setChosen([true,false,false]))}
 </div>;
 if(scenario===5)return <div className="space-y-3 p-4">
   <div className="flex items-center gap-2"><Gift className="shrink-0 text-zam-orange" size={20}/><strong className="text-white">{l("Tarjeta digital de puntos","Digital stamp card")}</strong></div>
   <p className="text-sm text-zinc-400">{l("Simula visitas de un cliente y canjea la recompensa al completar 5 sellos.","Simulate customer visits and redeem a reward after collecting 5 stamps.")}</p>
   <div className="grid grid-cols-5 gap-2" aria-label={l("Progreso de sellos","Stamp progress")}>{Array.from({length:5},(_,i)=><span key={i} className={"flex aspect-square items-center justify-center rounded-xl border text-xs "+(i<stamps?"border-zam-orange bg-zam-orange text-black":"border-white/20 text-zinc-500")}>{i<stamps?<Check size={18} aria-hidden="true"/>:i+1}</span>)}</div>
   <p className="text-sm font-semibold text-white" aria-live="polite">{redeemed?l("Recompensa canjeada. ¡Empieza de nuevo!","Reward redeemed. Start again!"):stamps===5?l("¡Recompensa lista para canjear!","Reward ready to redeem!"):stamps+"/5 "+l("sellos registrados","stamps recorded")}</p>
   <div className="flex flex-wrap gap-2"><button type="button" className={primary} disabled={stamps===5} onClick={()=>{setStamps(v=>Math.min(5,v+1));setRedeemed(false);}}>{l("Registrar visita","Record visit")}</button><button type="button" className={control+" disabled:opacity-40"} disabled={stamps!==5} onClick={()=>{setStamps(0);setRedeemed(true);}}>{l("Canjear","Redeem")}</button></div>
   {reset(()=>{setStamps(2);setRedeemed(false);})}
 </div>;
 return <div className="space-y-3 p-4">
   <div className="flex items-center gap-2"><Utensils className="shrink-0 text-zam-orange" size={20}/><strong className="text-white">{l("Administrar el menú","Manage the menu")}</strong></div>
   <p className="text-sm text-zinc-400">{l("Cambia la disponibilidad y mira la vista del cliente.","Change availability and see the customer view.")}</p>
   {dishes.map((item,i)=><button key={item.label[0]} type="button" aria-pressed={available[i]} onClick={()=>setAvailable(a=>a.map((v,j)=>i===j?!v:v))} className={control+" flex w-full items-center justify-between gap-2 text-left"}><span>{t(item.label)}</span><span className={available[i]?"shrink-0 text-xs text-emerald-300":"shrink-0 text-xs text-orange-300"}>{available[i]?l("Disponible","Available"):l("Agotado","Sold out")}</span></button>)}
   <div className="rounded-xl border border-white/10 bg-[#19191e] p-3"><p className="text-xs font-bold uppercase tracking-wider text-zam-orange">{l("Vista del cliente","Customer view")}</p><ul className="mt-2 space-y-2" aria-live="polite">{dishes.map((item,i)=><li key={item.label[0]} className={"flex items-center justify-between gap-2 text-sm "+(available[i]?"text-white":"text-zinc-500")}><span>{t(item.label)}</span><span>{available[i]?"$"+item.price.toFixed(2):l("Agotado","Sold out")}</span></li>)}</ul></div>
   {reset(()=>setAvailable([true,true,false]))}
 </div>;
}
