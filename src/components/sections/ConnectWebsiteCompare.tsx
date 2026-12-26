import { useState } from "react";
import { ArrowRight, Check, Globe2, Link2 } from "lucide-react";
import { planReferences, type Language } from "../../data/commercial";

type Goal = "contact" | "catalog" | "website" | "operations";
type Budget = "small" | "medium" | "flexible";
const goals: { id: Goal; label: [string, string]; detail: [string, string] }[] = [
  { id: "contact", label: ["Compartir mi negocio", "Share my business"], detail: ["Contacto, redes y QR/NFC", "Contact, social links and QR/NFC"] },
  { id: "catalog", label: ["Mostrar productos o servicios", "Show products or services"], detail: ["Catálogo editable y consultas", "Editable catalog and inquiries"] },
  { id: "website", label: ["Crear mi propia web", "Build my own website"], detail: ["Identidad propia, dominio y SEO", "Brand identity, domain and SEO"] },
  { id: "operations", label: ["Organizar mi negocio", "Run my business"], detail: ["Panel, pedidos o inventario", "Dashboard, orders or inventory"] },
];
const budgets: { id: Budget; label: [string, string] }[] = [
  { id: "small", label: ["Menos de $199", "Under $199"] },
  { id: "medium", label: ["$199–$298", "$199–$298"] },
  { id: "flexible", label: ["$299 o más / por definir", "$299+ / not sure"] },
];
const featureRows: { label: [string, string]; connect: [string, string]; website: [string, string] }[] = [
  { label: ["Identidad", "Identity"], connect: ["Perfil en Santiel Connect", "Profile on Santiel Connect"], website: ["Diseño y dominio propios", "Custom design and domain"] },
  { label: ["Contenido", "Content"], connect: ["Editor, enlaces, galería y catálogo según plan", "Editor, links, gallery and catalog by plan"], website: ["Secciones personalizadas según alcance", "Custom sections by scope"] },
  { label: ["Compartir", "Sharing"], connect: ["Enlace, QR y NFC", "Link, QR and NFC"], website: ["Enlace propio; QR/NFC si se solicita", "Own link; QR/NFC by request"] },
  { label: ["Búsqueda y crecimiento", "Search and growth"], connect: ["Presencia digital compacta", "Compact digital presence"], website: ["SEO básico y módulos según cotización", "Basic SEO and modules by quote"] },
];
const websitePlan = planReferences.find(p => p.name[0] === "Web Profesional");
const quoteLink = (en: boolean, plan?: string) => (en ? "/en" : "/") + (plan ? "?plan=" + encodeURIComponent(plan) : "") + (en ? "#contact" : "#cotizar");

export function ConnectWebsiteCompare({ lang = "es" }: { lang?: Language }) {
  const en = lang === "en";
  const tr = (v: [string, string]) => v[en ? 1 : 0];
  const [goal, setGoal] = useState<Goal>("contact");
  const [budget, setBudget] = useState<Budget>("small");
  const recommendConnect = goal === "contact" || goal === "catalog";
  const lowBudget = budget !== "flexible";
  const resultTitle = recommendConnect
    ? (goal === "catalog" ? ["Santiel Connect · perfil de negocio", "Santiel Connect · business profile"] : ["Empieza con Santiel Connect", "Start with Santiel Connect"])
    : goal === "operations" ? ["Cotiza un sistema a medida", "Request a custom system quote"] : ["Una web profesional es mejor opción", "A professional website is a better fit"];
  const rationale = recommendConnect
    ? goal === "catalog"
      ? ["Presenta tus servicios o productos y actualízalos desde tu perfil. Revisa los límites del plan antes de elegir.", "Show your services or products and update them from your profile. Check plan limits before choosing."]
      : ["Una presencia editable, fácil de compartir con un enlace, QR o NFC, sin encargar una web completa.", "An editable presence that is easy to share by link, QR or NFC, without commissioning an entire website."]
    : goal === "operations"
      ? ["Un perfil no reemplaza un sistema de pedidos o inventario. Definimos tus procesos y cotizamos los módulos necesarios.", "A profile does not replace an order or inventory system. We define your processes and quote the modules you need."]
      : ["Tu marca merece una experiencia propia: dominio, diseño, estructura y presencia en buscadores, según alcance.", "Your brand needs its own experience: domain, design, structure and search presence, depending on scope."];
  const budgetNote = !recommendConnect && lowBudget
    ? ["El presupuesto seleccionado puede no cubrir este alcance. Revisemos una primera etapa sin prometer funciones fuera del presupuesto.", "Your selected budget may not cover this scope. Let's discuss an initial phase without promising features beyond the budget."]
    : recommendConnect
      ? ["Consulta planes vigentes y alcance en Santiel Connect; no necesitas contratar una web completa para comenzar.", "Check current plans and scope on Santiel Connect; you do not need to commission a complete website to start."]
      : ["La inversión final depende de las funciones, alojamiento, dominio y mantenimiento acordados.", "Final investment depends on the agreed features, hosting, domain and maintenance."];

  return <section id="connect-vs-web" lang={lang} aria-labelledby="connect-vs-web-title" className="scroll-mt-28 border-t border-white/10 px-5 py-10 md:py-16">
    <div className="mx-auto max-w-7xl">
      <p className="text-xs font-bold uppercase tracking-widest text-zam-orange">{en ? "Your first digital step" : "Tu primer paso digital"}</p>
      <h2 id="connect-vs-web-title" className="mt-3 font-heading text-2xl font-bold text-white md:text-4xl">{en ? "Digital profile or professional website?" : "¿Perfil digital o página web profesional?"}</h2>
      <p className="mt-3 max-w-3xl text-zinc-300">{en ? "Not every business needs a full website on day one. Choose the solution that matches your goals, and grow when you're ready." : "No todos los negocios necesitan una página completa desde el primer día. Elige la solución adecuada a tus objetivos y crece cuando estés listo."}</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-cyan-400/30 bg-cyan-950/20 p-5">
          <Link2 size={24} className="text-cyan-300" aria-hidden="true" />
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-cyan-300">{en ? "Quick start" : "Inicio ágil"}</p>
          <h3 className="mt-1 font-heading text-2xl font-bold text-white">Santiel Connect</h3>
          <p className="mt-3 text-sm text-zinc-300">{en ? "A mini digital website within our ecosystem, ideal for sharing your business with customers." : "Una mini página digital dentro de nuestro ecosistema, ideal para compartir tu negocio con clientes."}</p>
          <p className="mt-4 text-lg font-bold text-white">{en ? "Basic free · Advanced from $6.99/mo" : "Básico gratis · Avanzado desde $6.99/mes"}</p>
          <p className="mt-1 text-xs text-zinc-400">{en ? "Launch price for eligible customers; regular $9.99/mo after 90 days. Paid plans not yet available. NFC products sold separately." : "Precio de lanzamiento para clientes elegibles; regular $9.99/mes después de 90 días. Planes de pago aún no disponibles. Productos NFC por separado."}</p>
          <ul className="mt-4 space-y-2 text-sm text-zinc-300">{(en ? ["Editable profile", "Direct link, QR and NFC", "Catalog and features depending on plan"] : ["Perfil editable", "Enlace directo, QR y NFC", "Catálogo y funciones según el plan"]).map(item => <li key={item} className="flex gap-2"><Check size={17} className="shrink-0 text-cyan-300" aria-hidden="true"/>{item}</li>)}</ul>
          <a href="https://www.santiel3d.com/connect" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-400/50 px-4 py-3 font-bold text-cyan-200 hover:bg-cyan-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">{en ? "Explore Connect" : "Conocer Connect"}<ArrowRight size={16} aria-hidden="true"/></a>
        </article>
        <article className="rounded-2xl border border-zam-orange/30 bg-zam-orange/[0.04] p-5">
          <Globe2 size={24} className="text-zam-orange" aria-hidden="true" />
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-zam-orange">{en ? "Custom experience" : "Experiencia a medida"}</p>
          <h3 className="mt-1 font-heading text-2xl font-bold text-white">{en ? "Professional website" : "Página web profesional"}</h3>
          <p className="mt-3 text-sm text-zinc-300">{en ? "A dedicated website designed around your brand and business, with room to expand." : "Tu propio sitio, diseñado alrededor de tu marca y negocio, con espacio para crecer."}</p>
          <p className="mt-4 text-lg font-bold text-white">{websitePlan ? (en ? "From $" : "Desde $") + websitePlan.price + " USD" : en ? "Custom quote" : "Cotización a medida"}</p>
          <p className="mt-1 text-xs text-zinc-400">{en ? "Reference build price; scope and ongoing costs quoted separately." : "Precio de desarrollo de referencia; alcance y costos recurrentes se cotizan."}</p>
          <ul className="mt-4 space-y-2 text-sm text-zinc-300">{(en ? ["Custom brand and structure", "Own domain and basic SEO", "Additional modules by quote"] : ["Marca y estructura personalizadas", "Dominio propio y SEO básico", "Módulos adicionales bajo cotización"]).map(item => <li key={item} className="flex gap-2"><Check size={17} className="shrink-0 text-zam-orange" aria-hidden="true"/>{item}</li>)}</ul>
          <a href={quoteLink(en, websitePlan?.name[0])} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-zam-orange px-4 py-3 font-bold text-black hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{en ? "Request a website quote" : "Cotizar mi página"}<ArrowRight size={16} aria-hidden="true"/></a>
        </article>
      </div>
      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]">
        <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 border-b border-white/10 p-3 text-xs font-semibold text-zinc-300 sm:p-4 sm:text-sm">
          <span>{en ? "Feature" : "Función"}</span><span className="text-cyan-300">Connect</span><span className="text-zam-orange">{en ? "Website" : "Web propia"}</span>
        </div>
        {featureRows.map(row => <div key={row.label[0]} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 border-b border-white/10 p-3 text-xs leading-5 last:border-0 sm:p-4 sm:text-sm"><span className="font-semibold text-white">{tr(row.label)}</span><span className="text-zinc-300">{tr(row.connect)}</span><span className="text-zinc-300">{tr(row.website)}</span></div>)}
      </div>
      <div className="mt-6 rounded-2xl border border-white/10 bg-[#141419] p-5 md:p-7">
        <h3 className="font-heading text-xl font-bold text-white">{en ? "Find your best starting point" : "Encuentra tu mejor punto de partida"}</h3>
        <div className="mt-5 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-5">
            <fieldset><legend className="mb-3 text-sm font-semibold text-white">{en ? "1. What do you need?" : "1. ¿Qué necesitas?"}</legend><div className="grid gap-2 sm:grid-cols-2">{goals.map(item => <label key={item.id} className={"flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm "+ (goal === item.id ? "border-zam-orange bg-zam-orange/10" : "border-white/15")}><input type="radio" name="compare-goal" checked={goal === item.id} onChange={() => setGoal(item.id)} className="mt-1 h-4 w-4 shrink-0 accent-orange-500"/><span><span className="block font-semibold text-white">{tr(item.label)}</span><span className="mt-1 block text-xs text-zinc-400">{tr(item.detail)}</span></span></label>)}</div></fieldset>
            <fieldset><legend className="mb-3 text-sm font-semibold text-white">{en ? "2. Initial budget (USD)" : "2. Presupuesto inicial (USD)"}</legend><div className="grid gap-2 sm:grid-cols-3">{budgets.map(item => <label key={item.id} className={"flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs text-white "+ (budget === item.id ? "border-zam-orange bg-zam-orange/10" : "border-white/15")}><input type="radio" name="compare-budget" checked={budget === item.id} onChange={() => setBudget(item.id)} className="h-4 w-4 shrink-0 accent-orange-500"/>{tr(item.label)}</label>)}</div></fieldset>
          </div>
          <div aria-live="polite" className="rounded-xl border border-zam-orange/40 bg-black/40 p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-zam-orange">{en ? "Our recommendation" : "Nuestra recomendación"}</p>
            <h4 className="mt-3 text-xl font-bold text-white">{tr(resultTitle as [string,string])}</h4>
            <p className="mt-3 text-sm leading-6 text-zinc-300">{tr(rationale as [string,string])}</p>
            <p className="mt-4 rounded-lg bg-white/5 p-3 text-sm text-zinc-300">{tr(budgetNote as [string,string])}</p>
            <a href={recommendConnect ? "https://www.santiel3d.com/connect" : quoteLink(en, goal === "website" ? websitePlan?.name[0] : undefined)} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-zam-orange px-4 py-3 font-bold text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{recommendConnect ? (en ? "See Connect plans" : "Ver planes Connect") : (en ? "Prepare my quote" : "Preparar mi cotización")}<ArrowRight size={16} aria-hidden="true"/></a>
          </div>
        </div>
      </div>
    </div>
  </section>;
}
