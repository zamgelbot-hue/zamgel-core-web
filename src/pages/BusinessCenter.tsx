import {ADMIN_SESSION_KEY,expiryFromAuth,readSession,writeSession,clearSession,tabStorage} from "./previewSession.js";
import { ClientAccessCenter } from "./ClientAccessCenter";
import { NotificationCenter } from "./NotificationCenter";
import { useEffect, useState, useRef, type FormEvent } from "react";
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
  { id:"inquiries", name:"Solicitudes", icon:Inbox, columns:["name","business","status","created_at"], fields:"contact_id,contact_method,language,source,package_key,project_reference,requested_features,budget_range,details,updated_at" },
  { id:"contacts", name:"Contactos", icon:Users, columns:["name","business","stage","created_at"], fields:"email,phone,language,notes,updated_at" },
  { id:"quotes", name:"Cotizaciones", icon:FileText, columns:["title","amount_cents","status","created_at"], fields:"contact_id,inquiry_id,scope,valid_until,updated_at,pricing_detail,recurring_monthly_cents,recurring_annual_cents" },
  { id:"projects", name:"Proyectos", icon:FolderKanban, columns:["title","status","target_date","created_at"], fields:"contact_id,quote_id,description,updated_at" },
  { id:"finance", name:"Finanzas", icon:Wallet, columns:["kind","amount_cents","created_at"], fields:"project_id,category,method,occurred_on,note,reverses_id" },
  { id:"services", name:"Dominios y hosting", icon:Globe, columns:["title","kind","status","created_at"], fields:"project_id,provider,reference_url,cost_cents,renewal_cents,cycle,purchased_on,renews_on,auto_renew,notes,updated_at" },
  { id:"portal_projects", name:"Portal y avances", icon:Monitor, columns:["title","stage","created_at"], fields:"project_id,summary,progress,published,updated_at" },
  { id:"module_offers", name:"Módulos y servicios", icon:Blocks, columns:["title","status","created_at"], fields:"portal_id,module_key,description,billing,setup_cents,price_cents,visible,valid_until,updated_at" },
  { id:"portal_messages", name:"Mensajes", icon:MessagesSquare, columns:["sender_role","created_at"], fields:"portal_id" },
  { id:"notifications", name:"Notificaciones", icon:Bell, columns:["kind","read_at","created_at"], fields:"portal_id" },
  { id:"portal_members", name:"Acceso de clientes", icon:UserRoundCheck, columns:["user_id","active","created_at"], fields:"portal_id" },
  { id:"activity", name:"Actividad", icon:History, columns:["entity","operation","created_at"] },
] as const;
const groups: {title:string;description:string;ids:Module[]}[]=[
  {title:"Comercial",description:"De la primera conversación a la propuesta.",ids:["inquiries","contacts","quotes"]},
  {title:"Proyectos",description:"Desarrollo, avances y funcionalidades contratadas.",ids:["projects","portal_projects","module_offers"]},
  {title:"Clientes y comunicación",description:"Accesos, conversaciones y avisos.",ids:["portal_members","portal_messages","notifications"]},
  {title:"Finanzas y operación",description:"Movimientos, renovaciones y registro de actividad.",ids:["finance","services","activity"]},
];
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
async function verifyStaff(token:string,expires:number):Promise<Session>{
  const user=await request<{id:string;email_confirmed_at?:string;is_anonymous?:boolean}>("/auth/v1/user",token);
  if(!user?.id||!user.email_confirmed_at||user.is_anonymous===true||Date.now()>=expires)throw Error("Sesión inválida.");
  const staff=await request<Staff[]>("/rest/v1/zc_staff?select=display_name,role,active&user_id=eq."+encodeURIComponent(user.id),token);
  if(staff.length!==1||!staff[0].active||!["owner","admin","staff"].includes(staff[0].role)||Date.now()>=expires)throw Error("Esta cuenta no tiene acceso al Business Center.");
  return {token,expires,staff:staff[0]};
}
async function login(email:string,password:string):Promise<Session>{
  const auth=await request<{access_token:string;expires_in:number}>("/auth/v1/token?grant_type=password",undefined,{method:"POST",body:JSON.stringify({email,password})});
  if(!auth.access_token)throw Error("Sesión inválida.");
  try{return await verifyStaff(auth.access_token,expiryFromAuth(auth.expires_in));}catch(e){await revoke(auth.access_token);throw e;}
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
  const [restoring,setRestoring]=useState(true);const loginLock=useRef(false);
  const [error,setError]=useState("");
  useEffect(()=>{const previous=document.title;document.title="ZC Business Center | Acceso privado";const meta=document.createElement("meta");meta.name="robots";meta.content="noindex,nofollow";document.head.append(meta);return()=>{document.title=previous;meta.remove();}},[]);
  useEffect(()=>{let alive=true;const cached=configured?readSession(tabStorage(),ADMIN_SESSION_KEY):null;
    if(!cached){setRestoring(false);return;}
    void verifyStaff(cached.token,cached.expires).then(s=>{if(alive)setSession(s);}).catch(()=>{if(alive){clearSession(tabStorage(),ADMIN_SESSION_KEY);setError("No se pudo restaurar la sesión. Vuelve a iniciar sesión.");}}).finally(()=>{if(alive)setRestoring(false);});return()=>{alive=false;};
  },[]);
  useEffect(()=>{if(!session)return;const timeout=window.setTimeout(()=>{clearSession(tabStorage(),ADMIN_SESSION_KEY);setSession(null);setError("Sesión finalizada. Vuelve a iniciar sesión.");void revoke(session.token);},Math.max(0,session.expires-Date.now()));return()=>window.clearTimeout(timeout);},[session]);
  async function signIn(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();if(loginLock.current||restoring)return;loginLock.current=true;const form=e.currentTarget;const data=new FormData(form);setBusy(true);setError("");
    try {const s=await login(String(data.get("email")),String(data.get("password")));form.reset();writeSession(tabStorage(),ADMIN_SESSION_KEY,s);setSession(s);}catch(e){setError(e instanceof Error?e.message:"No se pudo iniciar sesión.");}finally{loginLock.current=false;setBusy(false);}
  }
  if(restoring)return <main className="min-h-screen bg-[#0a0a0d] p-8 text-white"><p role="status">Verificando sesión…</p></main>;
  if(session)return <Workspace session={session} logout={()=>{clearSession(tabStorage(),ADMIN_SESSION_KEY);setSession(null);void revoke(session.token);}}/>;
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
      <p className="mt-6 text-xs text-zinc-500">Preview · Sesión temporal en esta pestaña · No se guarda tu contraseña.</p>
    </div></div></main>;
}
function Workspace({session,logout}:{session:Session;logout:()=>void}) {
  const available=modules.filter(m=>session.staff.role!=="staff"||m.id==="contacts"||m.id==="inquiries");
  const [tab,setTab]=useState<Module|"home">("home");
  const [messagePortal,setMessagePortal]=useState("");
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
  const sections=groups.map(g=>({...g,items:g.ids.flatMap(id=>available.filter(m=>m.id===id))})).filter(g=>g.items.length);
  const section=sections.find(g=>g.items.some(m=>m.id===tab));
  const newInquiries=data.inquiries?.filter(r=>r.status==="new").length??0;
  const unreadNotifications=data.notifications?.filter(r=>!r.read_at).length??0;
  function navigate(next:Module|"home"){if(next==="home"||available.some(m=>m.id===next)){setMessagePortal("");setTab(next);window.scrollTo({top:0});}}
  const required:Partial<Record<Module,Module[]>>={inquiries:["contacts"],quotes:["contacts","inquiries"],projects:["contacts","quotes"],finance:["projects"],services:["projects"],portal_projects:["projects"],module_offers:["portal_projects"],portal_messages:["portal_projects"],portal_members:["portal_projects"],notifications:["portal_projects"]};
  const blocked=tab!=="home"&&[tab,...(required[tab]??[])].some(m=>failed.includes(m));
  return <div className="min-h-screen bg-[#0a0a0d] text-white">
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#111115] px-5 py-3"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><img src="/branding/zc-logo.png" alt="Zamgel Core" className="h-10 w-auto object-contain"/><div><p className="font-heading text-lg font-bold">ZAMGEL <span className="text-zam-orange">CORE</span></p><p className="text-xs text-zinc-400">Business Center</p></div></div><div className="flex flex-wrap items-center gap-3"><span className="text-sm">{session.staff.display_name} · <span className="text-zam-orange uppercase">{session.staff.role}</span></span><button className="rounded-xl border border-white/15 p-3" onClick={logout}><LogOut size={18} aria-hidden="true"/><span className="sr-only">Cerrar sesión</span></button></div></div></header>
    <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 lg:grid-cols-[240px_minmax(0,1fr)]">
      <nav aria-label="Módulos administrativos" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <label className="block text-xs text-zinc-400 lg:hidden">Ir a una sección
          <select value={tab} onChange={e=>navigate(e.target.value as Module|"home")} className={field+" text-sm"}>
            <option value="home">Inicio</option>
            {sections.map(g=><optgroup key={g.title} label={g.title}>{g.items.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</optgroup>)}
          </select>
        </label>
        <div className="hidden lg:block lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:pr-2">
          <button aria-current={tab==="home"?"page":undefined} onClick={()=>navigate("home")} className={"flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold "+(tab==="home"?"bg-zam-orange text-black":"text-zinc-200 hover:bg-white/5")}><LayoutDashboard size={18}/>Inicio</button>
          {sections.map(g=><section key={g.title} className="mt-5 border-t border-white/10 pt-3">
            <h2 className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">{g.title}</h2>
            {g.items.map(m=><button key={m.id} aria-current={tab===m.id?"page":undefined} onClick={()=>navigate(m.id)} className={"flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm "+(tab===m.id?"bg-zam-orange font-semibold text-black":"text-zinc-200 hover:bg-white/5")}><m.icon size={17} className="shrink-0"/><span className="min-w-0 flex-1">{m.name}</span>{m.id==="inquiries"&&newInquiries>0&&<span className="text-xs tabular-nums">{newInquiries}</span>}{m.id==="notifications"&&unreadNotifications>0&&<span className="text-xs tabular-nums">{unreadNotifications}</span>}</button>)}
          </section>)}
        </div>
      </nav>
      <main className="min-w-0"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold tracking-widest text-zam-orange">ENTORNO DE PRUEBAS · SIN DATOS REALES</p>{section&&<p className="mt-2 text-xs text-zinc-400">{section.title}</p>}<h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{active?.name??"Centro de operaciones"}</h1></div><button type="button" className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm" onClick={()=>setRevision(x=>x+1)} disabled={busy}><RefreshCw size={16}/>Actualizar</button></div>
      <p role="status" className="mb-3 text-xs text-zinc-300">{busy?"Consultando conexión…":error?"Consulta no disponible":failed.length?"Consulta parcial · "+failed.length+" módulos no disponibles":"● Supabase · última consulta correcta"}</p><p className="mb-6 text-sm text-zinc-400">Datos ficticios · hasta 50 registros recientes por módulo. Sin cobros ni envíos externos.</p>
      {failed.length>0&&!busy&&<p role="alert" className="mb-4 rounded-xl border border-amber-800 p-3 text-sm text-amber-200">No se pudieron consultar: {available.filter(m=>failed.includes(m.id)).map(m=>m.name).join(", ")}. Los demás módulos siguen disponibles. Actualiza para reintentar.</p>}
      {error?<p role="alert" className="rounded-xl border border-red-900 p-4 text-red-300">{error}</p>:busy?<p role="status">Consultando Supabase…</p>:blocked?<p role="alert" className="rounded-xl border border-amber-800 p-4 text-amber-200">Este módulo necesita datos que no se pudieron consultar. Actualiza antes de registrar o modificar información.</p>:tab==="home"?<section className="space-y-5">
        <div className="border-b border-white/10 pb-4"><h2 className="text-lg font-semibold">Operaciones del negocio</h2><p className="mt-1 text-sm text-zinc-400">Selecciona el área en la que deseas trabajar.</p></div>
        <div className="grid gap-x-7 gap-y-6 xl:grid-cols-2">{sections.map(g=><section key={g.title} className="min-w-0">
          <h3 className="text-base font-semibold">{g.title}</h3><p className="mt-1 mb-3 text-xs text-zinc-400">{g.description}</p>
          <div className="divide-y divide-white/10 border-y border-white/10">{g.items.map(m=><button type="button" key={m.id} onClick={()=>navigate(m.id)} className="group flex min-h-14 w-full items-center gap-3 px-2 py-3 text-left hover:bg-white/5"><m.icon size={19} className="shrink-0 text-zam-orange"/><span className="min-w-0 flex-1 text-sm font-medium">{m.name}</span><span className="shrink-0 text-xs text-zinc-400 tabular-nums">{failed.includes(m.id)?"No disponible":(data[m.id]?.length??0)+" recientes"}</span><span aria-hidden="true" className="text-zinc-500 group-hover:text-zam-orange">›</span></button>)}</div>
        </section>)}</div>
      </section>:(tab==="inquiries"||tab==="contacts")?<BusinessRecords key={tab} kind={tab} rows={data[tab]??[]} contacts={data.contacts??[]} save={async (id,updated,payload)=>{if(Date.now()>=session.expires)throw new Error("Sesión vencida.");const endpoint="/rest/v1/zc_"+tab+(id?"?id=eq."+encodeURIComponent(id)+"&is_test=eq.true&updated_at=eq."+encodeURIComponent(updated):"");const saved=await request<Row[]>(endpoint,session.token,{method:id?"PATCH":"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({...payload,is_test:true})});if(saved.length!==1)throw new Error("El registro cambió o no está disponible. Actualiza y vuelve a intentar.");setRevision(x=>x+1);}}/>:(tab==="quotes"||tab==="projects")&&session.staff.role!=="staff"?<CommercialRecords key={tab} kind={tab} rows={data[tab]??[]} contacts={data.contacts??[]} inquiries={data.inquiries??[]} quotes={data.quotes??[]} projects={data.projects??[]} save={async (id:string|null,updated:string,payload:Record<string,unknown>)=>{if(Date.now()>=session.expires)throw new Error("Sesión vencida.");const endpoint="/rest/v1/zc_"+tab+(id?"?id=eq."+encodeURIComponent(id)+"&is_test=eq.true&updated_at=eq."+encodeURIComponent(updated):"");const saved=await request<Row[]>(endpoint,session.token,{method:id?"PATCH":"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({...payload,is_test:true})});if(saved.length!==1)throw new Error("El registro cambió o no está disponible. Actualiza y vuelve a intentar.");setRevision(x=>x+1);}}/>:tab==="finance"&&session.staff.role!=="staff"?<FinanceCenter key={revision} projects={data.projects??[]} read={async(path)=>{if(Date.now()>=session.expires)throw new Error("Sesión vencida.");return request(path,session.token);}} save={async(payload)=>{if(Date.now()>=session.expires)throw new Error("Sesión vencida.");return request("/rest/v1/zc_finance",session.token,{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({...payload,is_test:true})});}}/>:tab==="services"&&session.staff.role!=="staff"?<RenewalRegistry rows={data.services??[]} projects={data.projects??[]} read={async path=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token);}} scan={async()=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request("/rest/v1/rpc/zc_scan_renewals",session.token,{method:"POST",body:"{}"});}} save={async(id,updated,payload)=>{if(Date.now()>=session.expires)throw new Error("Sesión vencida.");const path="/rest/v1/zc_services"+(id?"?id=eq."+encodeURIComponent(id)+"&is_test=eq.true&updated_at=eq."+encodeURIComponent(updated):"");const rows=await request<Row[]>(path,session.token,{method:id?"PATCH":"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({...payload,is_test:true})});if(rows.length!==1)throw new Error("No se confirmó el guardado. Actualiza antes de reintentar.");setRevision(x=>x+1);}}/>:tab==="portal_projects"&&session.staff.role!=="staff"?<ProjectStudio initialPortal={messagePortal} token={session.token} rows={data.portal_projects??[]} projects={data.projects??[]} read={async(path)=>request(path,session.token)} write={async(path,payload,method)=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token,{method,headers:{Prefer:"return=representation"},body:JSON.stringify(payload)});}}/>:tab==="module_offers"&&session.staff.role!=="staff"?<ModuleCenter initialPortal={messagePortal} portals={data.portal_projects??[]} read={async path=>request(path,session.token)} write={async(path,payload,method)=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token,{method,headers:{Prefer:"return=representation"},body:JSON.stringify(payload)});}}/>:tab==="portal_messages"&&session.staff.role!=="staff"?<MessagesCenter initialPortal={messagePortal} portals={data.portal_projects??[]} recent={data.portal_messages??[]} read={async path=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token);}} write={async payload=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request("/rest/v1/zc_portal_messages",session.token,{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify(payload)});}}/>:tab==="portal_members"&&session.staff.role!=="staff"?<ClientAccessCenter key={revision} portals={data.portal_projects??[]} read={async path=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token);}} write={async(path,payload,method)=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token,{method,headers:{Prefer:"return=representation"},body:JSON.stringify(payload)});}}/>:tab==="notifications"&&session.staff.role!=="staff"?<NotificationCenter key={revision} admin projects={data.portal_projects??[]} onNavigate={(dest,id)=>{const next=dest as Module;if(!available.some(m=>m.id===next))return;if(id&&!data.portal_projects?.some(p=>p.id===id))return;setMessagePortal(id??"");setTab(next);window.scrollTo({top:0});}} onMessage={id=>{if(available.some(m=>m.id==="portal_messages")&&data.portal_projects?.some(p=>p.id===id)){setMessagePortal(id);setTab("portal_messages");window.scrollTo({top:0});}}} read={async path=>{if(Date.now()>=session.expires)throw Error("Sesión vencida.");return request(path,session.token);}} mark={async id=>request("/rest/v1/zc_notifications?id=eq."+encodeURIComponent(id),session.token,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({read_at:new Date().toISOString()})})}/>:active&&<div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#15151b]"><table className="w-full text-left text-sm"><thead><tr>{active.columns.map(c=><th key={c} scope="col" className="whitespace-nowrap border-b border-white/10 p-4 text-zinc-400">{labels[c]}</th>)}</tr></thead><tbody>{(data[active.id]??[]).map(row=><tr key={row.id} className="border-b border-white/5">{active.columns.map(c=><td key={c} className="p-4">{fmt(row[c],c)}</td>)}</tr>)}</tbody></table>{!data[active.id]?.length&&<p className="p-6 text-zinc-400">Todavía no hay registros.</p>}</div>}
      </main></div>
  </div>;
}
