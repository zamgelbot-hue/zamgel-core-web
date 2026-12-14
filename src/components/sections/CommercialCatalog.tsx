import { ArrowUpRight, Boxes, Globe, Nfc } from "lucide-react";
import { portfolio, planReferences, localize as t, type Language, type PortfolioProject } from "../../data/commercial";

function ProjectCard({ project: p, lang }: { project: PortfolioProject; lang: Language }) {
  const en = lang === "en";
  const Icon = p.id === "santiel-3d" ? Boxes : p.id === "santiel-connect" ? Nfc : Globe;
  return (
    <article id={p.id} className={"flex min-w-0 scroll-mt-32 flex-col overflow-hidden rounded-3xl border bg-black/45 " + (p.featured ? "border-zam-orange/35" : "border-white/10")}>
      {p.image && <img src={p.image} alt={p.name} loading="lazy" className="aspect-video w-full border-b border-white/10 object-cover object-top" />}
      <div className="flex flex-1 flex-col p-6 md:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Icon aria-hidden="true" className="h-8 w-8 shrink-0 text-zam-orange" />
          <span className="text-right text-xs font-semibold uppercase tracking-wider text-zam-orange">{t(p.kind,lang)}</span>
        </div>
        <h3 className="font-heading text-2xl font-bold text-white">{p.name}</h3>
        <p className="my-4 text-sm leading-7 text-zinc-300">{t(p.desc,lang)}</p>
        <div className="mb-6 flex flex-wrap gap-2">{p.features.map(item => <span key={item[0]} className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-300">{t(item,lang)}</span>)}</div>
        {p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex min-h-11 items-center gap-2 font-semibold text-zam-orange hover:underline">{p.ecosystem ? (en ? "Visit Santiel ecosystem" : "Visitar ecosistema Santiel") : (en ? "Visit website" : "Visitar sitio")} <ArrowUpRight aria-hidden="true" size={17}/><span className="sr-only"> ({en ? "new tab" : "nueva pestaña"})</span></a> : <p className="mt-auto text-sm text-zinc-400">{en ? "Demo link pending review" : "Enlace de demo pendiente de revisión"}</p>}
      </div>
    </article>
  );
}

export function PortfolioCatalog({ lang = "es" }: { lang?: Language }) {
  const en = lang === "en";
  return <div className="mb-12" lang={lang}>
    <h3 className="mb-2 font-heading text-3xl font-bold text-white">{en ? "Our flagship platforms" : "Nuestros proyectos insignia"}</h3>
    <p className="mb-6 text-zinc-400">{en ? "Real examples of how we build technology for commerce and connectivity." : "Ejemplos de cómo construimos tecnología para comercio y conectividad."}</p>
    <div className="grid gap-5 md:grid-cols-2">{portfolio.filter(p=>p.featured).map(p=><ProjectCard key={p.id} project={p} lang={lang}/>)}</div>
    <h3 className="mb-6 mt-12 font-heading text-3xl font-bold text-white">{en ? "Websites, systems & demos" : "Páginas web, sistemas y demostraciones"}</h3>
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{portfolio.filter(p=>!p.featured).map(p=><ProjectCard key={p.id} project={p} lang={lang}/>)}</div>
  </div>;
}

export function PlanGuide({ lang = "es", portfolioHref = "/#proyectos" }: { lang?: Language; portfolioHref?: string }) {
  const en = lang === "en";
  return <div lang={lang} className="mx-auto max-w-7xl rounded-3xl border border-zam-orange/25 bg-white/[0.025] p-5 sm:p-8">
    <h2 className="font-heading text-3xl font-bold text-white md:text-4xl">{en ? "Which package fits your business?" : "¿Qué paquete necesita tu negocio?"}</h2>
    <p className="mb-7 mt-3 max-w-3xl leading-7 text-zinc-300">{en ? "Compare the starting scope and explore real references. Projects may contain extra features not included in the package." : "Compara el alcance inicial y conoce referencias reales. Los proyectos pueden tener funciones adicionales que no están incluidas en el paquete."}</p>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{planReferences.map(plan=><article key={plan.name[0]} className="flex flex-col rounded-2xl border border-white/10 bg-black/40 p-5">
      <h3 className="text-xl font-bold text-white">{t(plan.name,lang)}</h3>
      <p className="mt-2 text-sm text-zam-orange">{en ? "From" : "Desde"} ${plan.price} USD</p>
      <p className="my-4 text-sm leading-6 text-zinc-300">{t(plan.desc,lang)}</p>
      <div className="mt-auto text-xs text-zinc-400">{en ? "Reference projects" : "Proyectos de referencia"}</div>
      <div className="mt-2 flex flex-wrap gap-2">{plan.examples.map(id=>{const p=portfolio.find(p=>p.id===id);return p ? <a key={id} href={portfolioHref.replace(/#.*$/, "")+"#"+id} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white hover:border-zam-orange hover:text-zam-orange">{p.name}</a>:null;})}</div>
      {plan.note && <p className="mt-3 text-xs leading-5 text-zinc-400">{t(plan.note,lang)}</p>}
    </article>)}</div>
    <p className="mt-6 text-sm leading-6 text-zinc-400">{en ? "Starting development prices in USD. Domain, maintenance, paid integrations and ongoing services depend on the package and agreed quote." : "Precios iniciales de desarrollo en USD. Dominio, mantenimiento, integraciones de pago y servicios continuos dependen del paquete y la cotización acordada."}</p>
  </div>;
}
