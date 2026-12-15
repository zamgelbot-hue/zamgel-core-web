import { ClientAccessCenter } from "./ClientAccessCenter";
import { NotificationCenter } from "./NotificationCenter";
import { useEffect, useState, type FormEvent } from "react";
import { MessagesCenter } from "./ProjectMessages";
import { ModuleCenter } from "./ModuleCenter";
import { ProjectStudio } from "./ProjectStudio";
import { RenewalRegistry } from "./RenewalRegistry";
import { FinanceCenter } from "./FinanceCenter";
import { CommercialRecords } from "./CommercialRecords";
import { BusinessRecords } from "./BusinessRecords";
import { LayoutDashboard, Inbox, Users, FileText, FolderKanban, History, LogOut, RefreshCw, ShieldCheck, Wallet, Globe, Monitor, Blocks, MessagesSquare, Bell, UserRoundCheck } from "lucide-react";

const url = import.meta.env.VITE_ZC_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_ZC_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const configured = url === "https://tifjyjbquigksgvlqqak.supabase.co" && !!key?.startsWith("sb_publishable_");
type Staff = { display_name: string; role: "owner" | "admin" | "staff"; active: boolean };
type Session = { token: string; expires: number; staff: Staff };
type Row = { id: string; [key: string]: unknown };
type Module = "inquiries" | "contacts" | "quotes" | "projects" | "finance" | "services" | "portal_projects" | "module_offers" | "portal_messages" | "notifications" | "portal_members" | "activity";
const modules = [
  { id:"inquiries", name:"ZC Inbox", icon:Inbox, columns:["name","business","status","created_at"], fields:"contact_id,contact_method,language,source,package_key,project_reference,requested_features,budget_range,details,updated_at" },
  { id:"contacts", name:"ZC CRM", icon:Users, columns:["name","business","stage","created_at"], fields:"email,phone,language,notes,updated_at" },
  { id:"quotes", name:"ZC Quotes", icon:FileText, columns:["title","amount_cents","status","created_at"], fields:"contact_id,inquiry_id,scope,valid_until,updated_at,pricing_detail,recurring_monthly_cents,recurring_annual_cents" },
  { id:"projects", name:"ZC Projects", icon:FolderKanban, columns:["title","status","target_date","created_at"], fields:"contact_id,quote_id,description,updated_at" },
  { id:"finance", name:"ZC Finance", icon:Wallet, columns:["kind","amount_cents","created_at"], fields:"project_id,category,method,occurred_on,note,reverses_id" },
  { id:"services", name:"ZC Domains & Hosting", icon:Globe, columns:["title","kind","status","created_at"], fields:"project_id,provider,reference_url,cost_cents,renewal_cents,cycle,purchased_on,renews_on,auto_renew,notes,updated_at" },
  { id:"portal_projects", name:"ZC Project Studio", icon:Monitor, columns:["title","stage","created_at"], fields:"project_id,summary,progress,published,updated_at" },
  { id:"module_offers", name:"ZC Modules", icon:Blocks, columns:["title","status","created_at"], fields:"portal_id,module_key,description,billing,setup_cents,price_cents,visible,valid_until,updated_at" },
  { id:"portal_messages", name:"ZC Messages", icon:MessagesSquare, columns:["sender_role","created_at"], fields:"portal_id" },
  { id:"notifications", name:"ZC Notifications", icon:Bell, columns:["kind","read_at","created_at"], fields:"portal_id" },
  { id:"portal_members", name:"ZC Client Access", icon:UserRoundCheck, columns:["user_id","active","created_at"], fields:"portal_id" },
  { id:"activity", name:"Actividad", icon:History, columns:["entity","operation","created_at"] },
] as const;
const labels: Record<string,string> = {name:"Nombre",business:"Negocio",status:"Estado",stage:"Etapa",created_at:"Registro",title:"Título",amount_cents:"Importe",target_date:"Fecha objetivo",entity:"Módulo",operation:"Acción"};
const field = "mt-2 w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-zam-orange";
const primary = "rounded-xl bg-zam-orange px-5 py-3 font-bold text-black disabled:opacity-50";
async function request<T>(path:string, token?:string, init:RequestInit={}):Promise<T> {
  if (!configured) throw new Error("Configuración de Preview no disponible.");
  const headers = new Headers(init.headers);
  headers.set("apikey",key!);
  if(token) headers.set("Authorization","Bearer "+token);
  if(init.body) headers.set("Content-Type","application/json");
  const response = await fetch(url+path,{...init,headers,cache:"no-store",credentials:"omit",redirect:"error"});
  if(!response.ok) throw new Error(response.status===401||response.status===403?"Acceso no autorizado o sesión vencida.":"No se pudo completar la operación ("+response.status+").");
  if(response.status===204) return undefined as T;
  return await response.json() as T;
}
async function revoke(token:string) {
  try { await request<void>("/auth/v1/logout?scope=local",token,{method:"POST"}); } catch { /* local session is discarded regardless */ }
}
async function login(email:string,password:string):Promise<Session> {
  const auth=await request<{access_token:string;expires_in:number;user:{id:string}}>("/auth/v1/token?grant_type=password",undefined,{method:"POST",body:JSON.stringify({email,password})});
  if(!auth.access_token||!auth.user?.id||!Number.isFinite(auth.expires_in)||auth.expires_in<=0) throw new Error("Sesión inválida.");
  try {
    const staff=await request<Staff[]>("/rest/v1/zc_staff?select=display_name,role,active&user_id=eq."+encodeURIComponent(auth.user.id),auth.access_token);
    if(staff.length!==1||!staff[0].active||!["owner","admin","staff"].includes(staff[0].role)) throw new Error("Esta cuenta no tiene acceso al Business Center.");
    return {token:auth.access_token,expires:Date.now()+Math.min(auth.expires_in,1200)*1000,staff:staff[0]};
  } catch(e) { await revoke(auth.access_token); throw e; }
}
function fmt(value:unknown,column:string) {
  if(value===null||value===undefined||value==="")return "—";
  if(column==="amount_cents")return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(Number(value)/100);
  if(column==="created_at")return new Date(String(value)).toLocaleString("es-US",{timeZone:"America/Chicago"});
  return String(value);
}
export default function BusinessCenter() {
  const [session,setSession]=useState<Session|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{const previous=document.title;document.title="ZC Business Center | Acceso privado";const meta=document.createElement("meta");meta.name="robots";meta.content="noindex,nofollow";document.head.append(meta);return()=>{document.title=previous;meta.remove();}},[]);
  useEffect(()=>{if(!session)return;const timeout=window.setTimeout(()=>{setSession(null);setError("Sesión finalizada. Vuelve a iniciar sesión.");void revoke(session.token);},Math.max(0,session.expires-Date.now()));return()=>window.clearTimeout(timeout);},[session]);
  async function signIn(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();const form=e.currentTarget;const data=new FormData(form);setBusy(true);setError("");
    try {const s=await login(String(data.get("email")),String(data.get("password")));form.reset();setSession(s);}catch(e){setError(e instanceof Error?e.message:"No se pudo iniciar sesión.");}finally{setBusy(false);}
  }
  if(session)return <Workspace session={session} logout={()=>{setSession(null);void revoke(session.token);}}/>;
  return <main className="min-h-screen bg-[#0a0a0d] px-5 py-16 text-white"><div className="mx-auto max-w-md">
    <a href="/" className="text-sm text-zinc-400 hover:text-white">← Volver a Zamgel Core</a>
    <div className="mt-8 rounded-3xl border border-zam-orange/25 bg-[#141418] p-7 sm:p-9">
      <ShieldCheck className="mb-6 h-10 w-10 text-zam-orange" aria-hidden="true"/>
      <p className="text-xs font-bold tracking-widest text-zam-orange">ZAMGEL CORE · ACCESO PRIVADO</p>
      <h1 className="mt-3 font-heading text-3xl font-bold">Business Center</h1><p className="mt-3 text-sm leading-6 text-zinc-400">Solo personal autorizado. No existe registro administrativo público en esta interfaz.</p>
      {!configured?<p role="status" className="mt-6 rounded-xl border border-white/10 p-4 text-sm text-zinc-300">La conexión no está configurada para este entorno.</p>:<form className="mt-6 space-y-5" onSubmit={signIn}>
      <label className="block text-sm">Correo electrónico<input name="email" type="email" autoComplete="username" required maxLength={254} className={field}/></label>
      <label className="block text-sm">Contraseña<input name="password" type="password" autoComplete="current-password" required className={field}/></label>
      <button className={primary+" w-full"} disabled={busy}>{busy?"Verificando…":"Iniciar sesión"}</button></form>}
      {error&&<p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
      <p className="mt-6 text-xs text-zinc-500">Preview · Sesión temporal · Sin persistencia de credenciales en el navegador.</p>
    </div></div></main>;
}
function Workspace({session,logout}:{session:Session;logout:()=>void}) {
  const available=modules.filter(m=>session.staff.role!=="staff"||m.id==="contacts"||m.id==="inquiries");
  const [tab,setTab]=useState<Module|"home">("home");
  const [data,setData]=useState<Partial<Record<Module,Row[]>>>({});
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [revision,setRevision]=useState(0);
  const [failed,setFailed]=useState<Module[]>([]);
  useEffect(()=>{
    const controller=new AbortController();let alive=true;setBusy(true);setError("");setData({});setFailed([]);
    const target=modules.filter(m=>session.staff.role!=="staff"||m.id==="contacts"||m.id==="inquiries");
    Promise.allSettled(target.map(async m=>[m.id,await request<Row[]>("/rest/v1/zc_"+m.id+"?select=id,"+m.columns.join(",")+("fields" in m?","+m.fields:"")+"&order=created_at.desc&limit=50"+(m.id==="activity"||m.id==="portal_members"?"":"&is_test=eq.true"),session.token,{signal:controller.signal})] as const))
    .then(results=>{if(!alive)return;const next:Partial<Record<Module,Row[]>>={};const unavailable:Module[]=[];results.forEach((result,i)=>{if(result.status==="fulfilled"&&Array.isArray(result.value[1]))next[result.value[0]]=result.value[1];else unavailable.push(target[i].id);});setData(next);setFailed(unavailable);}).catch(e=>{if(alive)setError(e instanceof Error?e.message:"Error de conexión");}).finally(()=>{if(alive)setBusy(false);});
    return()=>{alive=false;controller.abort();};
  },[session,revision]);
  const active=available.find(m=>m.id===tab);
  const required:Partial<Record<Module,Module[]>>={inquiries:["contacts"],quotes:["contacts","inquiries"],projects:["contacts","quotes"],finance:["projects"],services:["projects"],portal_projects:["projects"],module_offers:["portal_projects"],portal_messages:["portal_projects"],portal_members:["portal_projects"],notifications:["portal_projects"]};
  const blocked=tab!=="home"&&[tab,...(required[tab]??[])].some(m=>failed.includes(m));
  return <div className="min-h-screen bg-[#0a0a0d] text-white">
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#111115] px-5 py-3"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><img src="/branding/zc-logo.png" alt="Zamgel Core" className="h-10 w-auto object-contain"/><div><p className="font-heading text-lg font-bold">ZAMGEL <span className="text-zam-orange">CORE</span></p><p className="text-xs text-zinc-400">Business Center</p></div></div><div className="flex flex-wrap items-center gap-3"><span className="text-sm">{session.staff.display_name} · <span className="text-zam-orange uppercase">{session.staff.role}</span></span><button className="rounded-xl border border-white/15 p-3" onClick={logout}><LogOut size={18} aria-hidden="true"/><span className="sr-only">Cerrar sesión</span></button></div></div></header>
    <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 lg:grid-cols-[220px_1fr]">
      <nav aria-label="Módulos administrativos" className="flex flex-wrap content-start gap-2 lg:sticky lg:top-24 lg:self-start lg:flex-col">
        <p className="hidden px-4 text-xs font-bold tracking-widest text-zinc-400 lg:block">OPERACIONES</p><button aria-pressed={tab==="home"} onClick={()=>setTab("home")} className={"flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm "+(tab==="home"?"bg-zam-orange text-black":"bg-[#15151b] text-white")}><LayoutDashboard size={18}/>Inicio</button>
        {available.map(m=><button key={m.id} aria-pressed={tab===m.id} onClick={()=>setTab(m.id)} className={"flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm "+(tab===m.id?"bg-zam-orange text-black":"bg-[#15151b] text-white")}><m.icon size={18}/>{m.name}{m.id==="inquiries"&&!!data.inquiries?.filter(r=>r.status==="new").length&&<span className="ml-auto rounded-full bg-orange-500 px-2 text-xs text-black">{data.inquiries.filter(r=>r.status==="new").length}</span>}</button>)}
      </nav>
      <main className="min-w-0"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold tracking-widest text-zam-orange">ENTORNO DE PRUEBAS · SIN DATOS REALES</p><h1 className="mt-2 font-heading text-3xl font-bold">{active?.name??"Centro de operaciones"}</h1></div><button type="button" className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm" onClick={()=>setRevision(x=>x+1)} disabled={busy}><RefreshCw size={16}/>Actualizar</button></div>
      <p role="status" className="mb-3 text-xs text-zinc-300">{busy?"Consultando conexión…":error?"Consulta no disponible":failed.length?"Consulta parcial · "+failed.length+" módulos no disponibles":"● Supabase · última consulta correcta"}</p><p className="mb-6 text-sm text-zinc-400">Inbox, CRM, Quotes y Projects permiten registrar y editar pruebas manuales. Finance registra movimientos ficticios con historial de correcciones. Actividad permanece en consulta. El cotizador de este Preview puede enviar solicitudes ficticias al buzón. Producción sigue deshabilitada. Se muestran hasta 50 registros recientes por módulo.</p>
      {failed.length>0&&!busy&&<p role="alert" className="mb-4 rounded-xl border border-amber-800 p-3 text-sm text-amber-200">No se pudieron consultar: {available.filter(m=>failed.includes(m.id)).map(m=>m.name).join(", ")}. Los demás módulos siguen disponibles. Actualiza para reintentar.</p>}
      {error?<p role="alert" className="rounded-xl border border-red-900 p-4 text-red-300">{error}</p>:busy?<p role="status">Consultando Supabase…</p>:blocked?<p role="alert" className="rounded-xl border border-amber-800 p-4 text-amber-200">Este módulo necesita datos que no se pudieron consultar. Actualiza antes de registrar o modificar información.</p>:tab==="home"?<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{available.map(m=><button key={m.id} onClick={()=>setTab(m.id)} className="rounded-2xl border border-white/10 bg-[#15151b] p-4 text-left hover:border-zam-orange"><m.icon className="mb-2 text-zam-orange"/><p className="text-sm text-zinc-300">{m.name}</p><p className="mt-2 text-3xl font-bold">{failed.includes(m.id)?"—":data[m.id]?.length??0}</p><p className="mt-2 text-xs text-zinc-500">{failed.includes(m.id)?"No disponible":"Registros recientes"}</p></button>)}</div>:(tab==="inquiries"||tab==="contacts")?<BusinessRecords key={tab} kind={tab} rows={data[tab]??[]} contacts={data.contacts??[]} save={async (id,updated,payload)=>{if(Date.now()>=session.expires)throw new Error("Sesión vencida.");const endpoint="/rest/v1/zc_"+tab+(id?"?id=eq."+encodeURIComponent(id)+"&is_test=eq.true&updated_at=eq."+encodeURIComponent(updated):"");const saved=await request<Row[]>(endpoint,session.token,{method:id?"PATCH":"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({...payload,is_test:true})});if(saved.length!==1)throw new Error("El registro cambió o no está disponible. Actualiza y vuelve a intentar.");setRevision(x=>x+1);}}/>:(tab==="quotes"||tab==="projects")&&session.staff.role!=="staff"?<CommercialRecords key={tab} kind={tab} rows={data[tab]??[]} contacts={data.contacts??[]} inquiries={data.inquiries??[]} quotes={data.quotes??[]} projects={data.projects??[]} save={async (id:string|null,updated:string,payload:Record<string,unknown>)=>{if(Date.now()>=session.expires)throw new Error("Sesión vencida.");const endpoint="/rest/v1/zc_"+tab+(id?"?id=eq."+encodeURIComponent(id)+"&is_test=eq.true&updated_at=eq."+encodeURIComponent(updated):"");const saved=await request<Row[]>(endpoint,session.token,{method:id?"PATCH":"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({...payload,is_test:true})});if(saved.length!==1)throw new Error("El registro cambió o no está disponible. Actualiza y vuelve a intentar.");setRevision(x=>x+1);}}/>:tab==="finance"&&session.staff.role!=="staff"?<FinanceCenter key={revision} projects={data.projects??[]} read={async(path)=>{if(Date.now()>=session.expires)throw new Error("Sesión vencida.");return request(path,session.token);}} save={async(payload)=>{if(Date.now()>=session.expires)throw new Error("Sesión vencida.");return request("/rest/v1/zc_finance",session.token,{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({...payload,is_test:true})});}}/>:tab==="services"&&session.staff.role!=="staff"?<RenewalRegistry rows={data.services??[]} projects={data.projects??[]} read={async path=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token);}} scan={async()=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request("/rest/v1/rpc/zc_scan_renewals",session.token,{method:"POST",body:"{}"});}} save={async(id,updated,payload)=>{if(Date.now()>=session.expires)throw new Error("Sesión vencida.");const path="/rest/v1/zc_services"+(id?"?id=eq."+encodeURIComponent(id)+"&is_test=eq.true&updated_at=eq."+encodeURIComponent(updated):"");const rows=await request<Row[]>(path,session.token,{method:id?"PATCH":"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({...payload,is_test:true})});if(rows.length!==1)throw new Error("No se confirmó el guardado. Actualiza antes de reintentar.");setRevision(x=>x+1);}}/>:tab==="portal_projects"&&session.staff.role!=="staff"?<ProjectStudio token={session.token} rows={data.portal_projects??[]} projects={data.projects??[]} read={async(path)=>request(path,session.token)} write={async(path,payload,method)=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token,{method,headers:{Prefer:"return=representation"},body:JSON.stringify(payload)});}}/>:tab==="module_offers"&&session.staff.role!=="staff"?<ModuleCenter portals={data.portal_projects??[]} read={async path=>request(path,session.token)} write={async(path,payload,method)=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token,{method,headers:{Prefer:"return=representation"},body:JSON.stringify(payload)});}}/>:tab==="portal_messages"&&session.staff.role!=="staff"?<MessagesCenter portals={data.portal_projects??[]} recent={data.portal_messages??[]} read={async path=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token);}} write={async payload=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request("/rest/v1/zc_portal_messages",session.token,{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify(payload)});}}/>:tab==="portal_members"&&session.staff.role!=="staff"?<ClientAccessCenter key={revision} portals={data.portal_projects??[]} read={async path=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token);}} write={async(path,payload,method)=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token,{method,headers:{Prefer:"return=representation"},body:JSON.stringify(payload)});}}/>:tab==="notifications"&&session.staff.role!=="staff"?<NotificationCenter key={revision} projects={data.portal_projects??[]} read={async path=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token);}} mark={async id=>request("/rest/v1/zc_notifications?id=eq."+encodeURIComponent(id),session.token,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({read_at:new Date().toISOString()})})}/>:active&&<div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#15151b]"><table className="w-full text-left text-sm"><thead><tr>{active.columns.map(c=><th key={c} scope="col" className="whitespace-nowrap border-b border-white/10 p-4 text-zinc-400">{labels[c]}</th>)}</tr></thead><tbody>{(data[active.id]??[]).map(row=><tr key={row.id} className="border-b border-white/5">{active.columns.map(c=><td key={c} className="p-4">{fmt(row[c],c)}</td>)}</tr>)}</tbody></table>{!data[active.id]?.length&&<p className="p-6 text-zinc-400">Todavía no hay registros.</p>}</div>}
      </main></div>
  </div>;
}
