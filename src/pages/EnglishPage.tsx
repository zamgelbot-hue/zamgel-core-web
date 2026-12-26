import {BusinessTransformation} from "../components/sections/BusinessTransformation";
import {ProjectHighlights} from "../components/sections/ProjectHighlights";
import {CommercialIndustries,CommercialExtras,CommercialProcess,CommercialFAQ,CommercialContact} from "../components/sections/CommercialEngagement";
import { useEffect, useState } from "react";
import { Globe, ShoppingCart, LayoutDashboard, Boxes, Workflow, Database, Nfc, PenTool, Settings, Menu, X } from "lucide-react";
import { NexorEmblem } from "../components/visual/NexorEmblem";
import { PortfolioCatalog, PlanGuide } from "../components/sections/CommercialCatalog";
import { PackageCompare, QuoteBuilder } from "../components/sections/CommercialTools";
import { ConnectWebsiteCompare } from "../components/sections/ConnectWebsiteCompare";

const services = [
  { icon: Globe, title: "Professional websites", text: "Mobile-friendly websites that introduce your business, services and contact options." },
  { icon: ShoppingCart, title: "Online stores & catalogs", text: "Product presentation, ordering and payment integrations scoped to your project." },
  { icon: LayoutDashboard, title: "Business management", text: "Dashboards for customers, orders, products, teams and information." },
  { icon: Boxes, title: "Custom web platforms", text: "Web applications designed around your actual business processes." },
  { icon: Workflow, title: "Automation & integrations", text: "Connect your tools and streamline repetitive tasks." },
  { icon: Database, title: "Inventory & operations", text: "Organize stock, orders and operational activity." },
  { icon: Nfc, title: "NFC & QR connectivity", text: "Connect physical products and contact points with digital profiles and catalogs." },
  { icon: PenTool, title: "Digital identity", text: "Interface design, branding and a consistent digital experience." },
  { icon: Settings, title: "Maintenance & evolution", text: "Updates and support agreed for your platform as it grows." },
];
const links = [["Services","#services"],["Portfolio","#portfolio"],["Packages","#packages"],["FAQ","#faq"],["Contact","#preguntas"]];

export function EnglishPage() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const previous = document.documentElement.lang;
    const title = document.title;
    document.documentElement.lang = "en";
    document.title = "Zamgel Core | Web Development & Business Systems in Houston";
    return () => { document.documentElement.lang = previous; document.title = title; };
  }, []);
  return <div className="min-h-screen bg-zam-bg text-white selection:bg-zam-orange selection:text-black" lang="en">
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <a href="/en" className="flex items-center gap-3 font-heading font-bold tracking-wider"><img src="/branding/zc-logo.png" alt="" className="h-10 w-10 object-contain"/>ZAMGEL <span className="text-zam-orange">CORE</span></a>
        <nav aria-label="Main navigation" className="hidden items-center gap-5 lg:flex">{links.map(([name,href])=><a key={href} href={href} className="text-sm text-zinc-300 hover:text-zam-orange">{name}</a>)}</nav>
        <div className="flex items-center gap-3"><a href="/" lang="es" className="rounded-full border border-white/20 px-4 py-2 text-sm font-bold text-zam-orange">ES</a><button type="button" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} onClick={()=>setOpen(!open)} className="lg:hidden">{open?<X/>:<Menu/>}</button></div>
      </div>
      {open && <nav aria-label="Mobile navigation" className="flex flex-col gap-4 border-t border-white/10 px-6 py-5 lg:hidden">{links.map(([name,href])=><a key={href} href={href} onClick={()=>setOpen(false)}>{name}</a>)}</nav>}
    </header>
    <main>
      <section className="relative overflow-hidden border-b border-white/10 px-6 py-16 md:py-28">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_50%,rgba(255,122,0,0.20),transparent_45%)]"/>
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2">
          <div><p className="mb-5 text-xs font-bold tracking-[0.18em] text-zam-orange">TECHNOLOGY DEVELOPMENT · HOUSTON, TX</p>
          <h1 className="font-heading text-5xl font-bold leading-tight md:text-7xl">Your business deserves <span className="text-zam-orange">to be found.</span></h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-300">We create websites, online stores and custom systems to help you showcase services, connect with customers and organize operations. From your first website to a complete platform.</p>
          <div className="mt-8 flex flex-wrap gap-4"><a href="#soluciones" className="rounded-2xl bg-zam-orange px-6 py-4 font-bold text-black">See how we can help</a><a href="#ejemplos" className="rounded-2xl border border-white/20 px-6 py-4 font-bold">See examples</a></div></div>
          <div className="mx-auto flex w-full min-w-0 max-w-[480px] justify-center"><NexorEmblem/></div>
        </div>
      </section>
      <BusinessTransformation lang="en"/><ProjectHighlights lang="en"/>
      <section id="services" className="scroll-mt-24 px-5 py-9 md:py-16"><div className="mx-auto max-w-7xl">
        <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-semibold">Solutions for your business</h2><p className="mt-4 max-w-3xl text-zinc-300">We define the scope, features and integrations together, whether you need a first website or an operational system.</p>
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">{services.map(s=><article key={s.title} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.025] p-3 sm:p-5"><s.icon aria-hidden="true" className="mb-3 h-5 w-5 text-zam-orange"/><h3 className="font-sans text-sm sm:text-base font-semibold leading-snug">{s.title}</h3><p className="mt-2 text-xs sm:text-sm leading-5 text-zinc-300">{s.text}</p></article>)}</div>
      </div></section>
      <CommercialIndustries lang="en"/><CommercialProcess lang="en"/>
      <ConnectWebsiteCompare lang="en"/>
      <section id="packages" className="scroll-mt-24 px-6 py-20"><PlanGuide lang="en" portfolioHref="/en#portfolio"/><div className="mt-8"><PackageCompare lang="en"/></div></section>
      <section id="portfolio" className="scroll-mt-24 border-y border-white/10 px-6 py-20"><div className="mx-auto max-w-7xl"><h2 className="mb-8 font-heading text-4xl font-bold md:text-5xl">Explore our work</h2><PortfolioCatalog lang="en"/></div></section>
      <CommercialExtras lang="en"/><CommercialFAQ lang="en"/>
      <section id="about" className="scroll-mt-24 px-5 py-10 md:py-16"><div className="mx-auto max-w-7xl"><h2 className="font-heading text-2xl md:text-4xl font-bold">We build technology we use ourselves.</h2><p className="mt-5 max-w-3xl text-lg leading-8 text-zinc-300">Zamgel Core is a technology development studio based in Houston, Texas. Our own Santiel platforms help us apply real experience in digital commerce, order management and connected profiles.</p><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{["Understand your business","Define the solution","Build and test","Launch and improve"].map((s,i)=><div key={s} className="rounded-2xl border border-white/10 p-5"><p className="text-zam-orange">0{i+1}</p><h3 className="mt-3 font-bold">{s}</h3></div>)}</div></div></section>
      <QuoteBuilder lang="en"/><CommercialContact lang="en"/>
    </main>
    <footer className="border-t border-white/10 px-6 py-8 text-sm text-zinc-400"><div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-4"><span>ZAMGEL CORE · Houston, Texas</span><a href="/" lang="es" className="text-zam-orange">Español · sitio y términos</a></div></footer>
  </div>;
}
