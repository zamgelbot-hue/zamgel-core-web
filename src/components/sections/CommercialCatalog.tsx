import { useState } from "react";
import { ArrowUpRight, Boxes, Globe, Nfc } from "lucide-react";
import { portfolio, planReferences, localize as t, type Language, type PortfolioProject } from "../../data/commercial";
import { ProjectGallery } from "./ProjectGallery";
import { portfolioGallery } from "../../data/portfolio-gallery";

const categories = [
  { id: "all", label: ["Todos", "All"] as [string,string], projects: [] as string[] },
  { id: "web", label: ["Páginas web", "Websites"] as [string,string], projects: ["santiel-tv","m-installations","quintero","velasquez","puerto-houston","610-wheels","casanovas"] },
  { id: "commerce", label: ["Comercio", "Commerce"] as [string,string], projects: ["santiel-3d","velasquez","snack"] },
  { id: "management", label: ["Administración", "Management"] as [string,string], projects: ["santiel-3d","txs","velasquez","snack"] },
  { id: "interactive", label: ["Plataformas", "Platforms"] as [string,string], projects: ["lamesa","txs","santiel-3d","santiel-connect","m-installations"] },
  { id: "nfc", label: ["NFC y QR", "NFC & QR"] as [string,string], projects: ["santiel-connect"] },
  { id: "demo", label: ["Demostraciones", "Demos"] as [string,string], projects: ["quintero","puerto-houston","610-wheels","casanovas"] },
];
export function quoteHref(lang: Language, plan = "", project = "") {
  const params = new URLSearchParams();
  if (plan) params.set("plan",plan);
  if (project) params.set("project",project);
  const query = params.toString();
  return (lang === "en" ? "/en" : "/") + (query ? "?" + query : "") + (lang === "en" ? "#contact" : "#cotizar");
}
function ProjectCard({ project: p, lang }: { project: PortfolioProject; lang: Language }) {
  const en = lang === "en";
  const gallery = portfolioGallery[p.id] ?? [];
  const proposal = ["puerto-houston","610-wheels","casanovas"].includes(p.id);
  const Icon = p.id === "santiel-3d" ? Boxes : p.id === "santiel-connect" ? Nfc : Globe;
  return (
    <article id={p.id} className={"flex min-w-0 scroll-mt-32 flex-col overflow-hidden rounded-3xl border bg-black/45 " + (p.featured ? "border-zam-orange/35" : "border-white/10")}>
      {gallery.length > 0 ? <ProjectGallery project={p.name} images={gallery} lang={lang}/> : p.image && <img src={p.image} alt={p.name} loading="lazy" className="aspect-video w-full border-b border-white/10 object-cover object-top" />}
      <div className="flex flex-1 flex-col p-6 md:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Icon aria-hidden="true" className="h-8 w-8 shrink-0 text-zam-orange" />
          <span className="text-right text-xs font-semibold uppercase tracking-wider text-zam-orange">{t(p.kind,lang)}</span>
        </div>
        <h3 className="font-heading text-2xl font-bold text-white">{p.name}</h3>
        <p className="my-4 text-sm leading-7 text-zinc-300">{t(p.desc,lang)}</p>
        <div className="mb-6 flex flex-wrap gap-2">{p.features.map(item => <span key={item[0]} className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-300">{t(item,lang)}</span>)}</div>
        <details className="mb-4 rounded-xl border border-white/10 p-3">
          <summary className="cursor-pointer text-sm font-semibold text-white">{en ? "Project details" : "Detalles del proyecto"}</summary>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-zinc-300">{p.features.map(item=><li key={item[0]}>{t(item,lang)}</li>)}</ul>
          <p className="mt-3 text-xs leading-5 text-zinc-400">{en ? "Features shown are references; final project scope is quoted separately." : "Las funciones mostradas son referencias; el alcance final se cotiza por separado."}</p>

        </details>
        <a href={quoteHref(lang, "", p.id)} className="mb-3 inline-flex min-h-11 items-center justify-center rounded-xl border border-zam-orange/35 px-4 py-2 text-sm font-bold text-zam-orange hover:bg-zam-orange hover:text-black">{en ? "Request something similar" : "Solicitar algo similar"}</a>
        {p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex min-h-11 items-center gap-2 font-semibold text-zam-orange hover:underline">{p.ecosystem ? (en ? "Visit Santiel Connect" : "Visitar Santiel Connect") : (en ? "Visit website" : "Visitar sitio")} <ArrowUpRight aria-hidden="true" size={17}/><span className="sr-only"> ({en ? "new tab" : "nueva pestaña"})</span></a> : <p className="mt-auto text-sm text-zinc-400">{proposal ? (en ? "Portfolio screenshots · some photos hidden for permission review. Demo not linked." : "Capturas de portafolio · algunas fotos ocultas por revisión de permisos. Sin enlace a la demo.") : (en ? "Demo link pending review" : "Enlace de demo pendiente de revisión")}</p>}
      </div>
    </article>
  );
}

export function PortfolioCatalog({ lang = "es" }: { lang?: Language }) {
  const en = lang === "en";
  const [filter, setFilter] = useState("all");
  const selected = categories.find(c=>c.id===filter);
  const visible = portfolio.filter(p=>filter==="all" || selected?.projects.includes(p.id));
  return <div className="mb-12" lang={lang}>
    <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label={en ? "Project categories" : "Categorías de proyectos"}>
      {categories.map(c=><button key={c.id} type="button" aria-pressed={filter===c.id} onClick={()=>setFilter(c.id)} className={"min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition " + (filter===c.id ? "border-zam-orange bg-zam-orange text-black" : "border-white/15 text-zinc-300 hover:border-zam-orange")}>{t(c.label,lang)}</button>)}
    </div>
    <p className="mb-5 text-sm text-zinc-400" aria-live="polite">{visible.length} {en ? "projects" : "proyectos"}</p>
    {visible.some(p=>p.featured) && <><h3 className="mb-2 font-heading text-3xl font-bold text-white">{en ? "Our flagship platforms" : "Nuestros proyectos insignia"}</h3>
    <p className="mb-6 text-zinc-400">{en ? "Real examples of technology for commerce and connectivity." : "Ejemplos de tecnología para comercio y conectividad."}</p>
    <div className="grid items-start gap-5 md:grid-cols-2">{visible.filter(p=>p.featured).map(p=><ProjectCard key={p.id} project={p} lang={lang}/>)}</div></>}
    {visible.some(p=>!p.featured) && <><h3 className="mb-6 mt-12 font-heading text-3xl font-bold text-white">{en ? "Websites, systems & demos" : "Páginas web, sistemas y demostraciones"}</h3>
    <div className="grid items-start gap-5 sm:grid-cols-2 xl:grid-cols-3">{visible.filter(p=>!p.featured).map(p=><ProjectCard key={p.id} project={p} lang={lang}/>)}</div></>}
  </div>;
}

const planDetails = [
 {goal:["Que te encuentren y contacten","Get found and contacted"],ideal:["Emprendedores, servicios locales y negocios que empiezan.","New businesses, entrepreneurs and local services."],features:[["Una página con información y contacto","One-page website with information and contact"],["Diseño adaptado al celular","Mobile-friendly design"],["WhatsApp y redes sociales","WhatsApp and social links"]],cost:["Dominio por separado.","Domain priced separately."]},
 {goal:["Presentar tu negocio con confianza","Present your business professionally"],ideal:["Talleres, salones, contratistas y empresas de servicios.","Shops, salons, contractors and service businesses."],features:[["Más secciones de servicios","More service sections"],["Formulario, WhatsApp y mapa","Contact form, WhatsApp and map"],["SEO básico y animaciones ligeras","Basic SEO and light animation"]],cost:["Dominio y mantenimiento básico mensual por separado.","Domain and basic monthly maintenance quoted separately."]},
 {goal:["Destacar con una experiencia a medida","Stand out with a tailored experience"],ideal:["Marcas que quieren mostrar sus trabajos, productos o servicios de forma atractiva.","Brands that want to showcase work, products or services in a more engaging way."],features:[["Todo lo de Web Profesional","Everything in Professional Website"],["Galerías dinámicas y diseño personalizado","Dynamic galleries and custom design"],["Animaciones, interacciones y video embebido","Animations, interactions and embedded video"]],cost:["Dominio y mantenimiento básico mensual por separado.","Domain and basic monthly maintenance quoted separately."]},
 {goal:["Mostrar lo que vendes","Show what you sell"],ideal:["Restaurantes, food trucks, tiendas y negocios con catálogo.","Restaurants, food trucks, shops and catalog-based businesses."],features:[["Página comercial y menú o catálogo digital","Business website and digital menu or catalog"],["QR, WhatsApp y galería","QR, WhatsApp and gallery"],["Branding básico y hosting en Vercel","Basic branding and Vercel hosting"]],cost:["Dominio personalizado por un año sujeto a disponibilidad; mantenimiento premium mensual adicional.","One-year custom domain subject to availability; additional monthly premium maintenance."]},
 {goal:["Organizar ventas y operación","Organize sales and operations"],ideal:["Negocios con productos, pedidos y ventas frecuentes.","Businesses with products, orders and frequent sales."],features:[["Todo lo de Impulso Core","Everything in Core Launch"],["Panel privado, punto de venta y pedidos","Private dashboard, point of sale and orders"],["Inventario básico, clientes y estadísticas","Basic inventory, customers and statistics"]],cost:["Mantenimiento premium mensual adicional; servicios e integraciones según cotización.","Additional monthly premium maintenance; services and integrations quoted by scope."]},
 {goal:["Construir un sistema a tu medida","Build a system around your business"],ideal:["Negocios con equipos, procesos especiales o planes de crecimiento.","Businesses with teams, custom processes or growth plans."],features:[["Base de Negocio Core","Core Business foundation"],["Usuarios, roles y automatizaciones","Users, roles and automations"],["Recompensas, pagos e IA según alcance y viabilidad","Rewards, payments and AI subject to scope and feasibility"]],cost:["Mantenimiento premium mensual adicional; integraciones y costos de terceros según cotización.","Additional monthly premium maintenance; integrations and third-party costs quoted by scope."]},
] as const;
export function PlanGuide({lang="es",portfolioHref="/#proyectos",compact=false}:{lang?:Language;portfolioHref?:string;compact?:boolean}){
 const en=lang==="en", l=(x:readonly [string,string])=>x[en?1:0];
 const groups=[{start:0,end:3,title:en?"Websites":"Páginas web",subtitle:en?"Attract customers and present your brand.":"Atrae clientes y presenta tu marca."},{start:3,end:6,title:en?"Business systems":"Sistemas para negocios",subtitle:en?"Organize your products, sales and operations.":"Organiza productos, ventas y operaciones."}];
 return <div lang={lang} className="mx-auto max-w-7xl text-white">
 <p className="text-xs font-bold uppercase tracking-widest text-zam-orange">{en?"Choose your starting point":"Elige tu punto de partida"}</p>
 <h2 className="mt-3 font-heading text-3xl font-bold md:text-5xl">{en?"Which package fits your business?":"¿Qué plan necesita tu negocio?"}</h2>
 <p className="mt-4 max-w-3xl leading-7 text-zinc-300">{en?"Start with the right website and add features as you grow. All prices are starting development costs in USD, not monthly subscription prices.":"Empieza con la página adecuada y agrega funciones conforme crezcas. Todos los precios son costos iniciales de desarrollo en USD, no mensualidades."}</p>
 {groups.map(g=><div key={g.start} className="mt-9"><h3 className="font-heading text-2xl font-bold">{g.title}</h3><p className="mb-4 mt-1 text-sm text-zinc-400">{g.subtitle}</p><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{planReferences.slice(g.start,g.end).map((p,j)=>{const i=g.start+j,d=planDetails[i];return <article key={p.name[0]} id={"package-"+i} className={"flex min-w-0 scroll-mt-28 flex-col rounded-2xl border bg-[#141419] p-5 sm:p-6 "+(i===1||i===4?"border-zam-orange/50":"border-white/10")}>
 <p className="text-xs font-semibold uppercase tracking-wider text-zam-orange">{l(d.goal)}</p><h4 className="mt-3 font-heading text-2xl font-bold">{t(p.name,lang)}</h4><div className="mt-4"><span className="text-sm text-zinc-400">{en?"From":"Desde"} </span><strong className="text-4xl font-black">{"$"+p.price}</strong><span className="ml-2 text-sm text-zinc-400">USD</span></div>
 <p className="mt-4 text-sm leading-6 text-zinc-300"><strong className="text-white">{en?"Ideal for: ":"Ideal para: "}</strong>{l(d.ideal)}</p>
 <ul className="my-5 space-y-2 border-t border-white/10 pt-4">{d.features.map(f=><li key={f[0]} className="flex gap-2 text-sm leading-6 text-zinc-300"><span aria-hidden="true" className="shrink-0 text-zam-orange">✓</span>{l(f)}</li>)}</ul>
 <p className="mb-4 text-xs leading-5 text-zinc-400">{l(d.cost)}</p>
 <div className="mt-auto">{!compact&&<><p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">{en?"Project references":"Referencias de proyectos"}</p><div className="mt-2 flex flex-wrap gap-2">{p.examples.map(id=>{const project=portfolio.find(x=>x.id===id);return project?<a key={id} href={portfolioHref.replace(/#.*$/,"")+"#"+id} className="rounded-lg border border-white/15 px-3 py-2 text-xs hover:border-zam-orange">{project.name}</a>:null;})}</div>{p.note&&<p className="mt-2 text-xs leading-5 text-zinc-400">{t(p.note,lang)}</p>}</>}
 <a href={quoteHref(lang,p.name[0])} className={"mt-4 flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-3 text-center text-sm font-bold "+(i===1||i===4?"bg-zam-orange text-black":"border border-zam-orange/40 text-zam-orange hover:bg-zam-orange hover:text-black")}>{en?"Request a quote":"Cotizar este plan"}<ArrowUpRight size={16} aria-hidden="true"/></a></div></article>})}</div></div>)}
 <div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.025] p-5"><h3 className="font-bold">{en?"Need only one extra feature?":"¿Solo necesitas una función adicional?"}</h3><p className="mt-2 text-sm leading-6 text-zinc-300">{en?"Ask for a custom quote for inventory, scheduling, catalogs or other integrations without purchasing a complete system. Availability, setup and ongoing costs depend on your project.":"Podemos cotizar inventario, citas, catálogos u otras integraciones sin obligarte a contratar un sistema completo. La disponibilidad, implementación y costos recurrentes dependen de tu proyecto."}</p><a href={quoteHref(lang)} className="mt-3 inline-block font-bold text-zam-orange">{en?"Help me choose":"Ayúdame a elegir"} →</a></div>
 <p className="mt-5 text-xs leading-5 text-zinc-400">{en?"Final scope, delivery schedule, domain, hosting, support, third-party fees and recurring charges are confirmed in writing before starting. Examples illustrate capabilities, not an offer to reproduce an entire platform.":"El alcance final, entrega, dominio, hosting, soporte, costos de terceros y cargos recurrentes se confirman por escrito antes de comenzar. Los ejemplos ilustran capacidades, no son una oferta para reproducir plataformas completas."}</p>
 </div>;
}
