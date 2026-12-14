import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, Globe, ShoppingCart, LayoutDashboard, Boxes, Workflow, Database, Nfc, PenTool, Settings, Menu, X } from "lucide-react";
import { KaizenEmblem } from "../components/visual/KaizenEmblem";
import { PortfolioCatalog, PlanGuide } from "../components/sections/CommercialCatalog";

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
const links = [["Services","#services"],["Portfolio","#portfolio"],["Packages","#packages"],["About","#about"],["Contact","#contact"]];
const field = "mt-2 w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-zam-orange";

export function EnglishPage() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const previous = document.documentElement.lang;
    const title = document.title;
    document.documentElement.lang = "en";
    document.title = "Zamgel Core | Web Development & Business Systems in Houston";
    return () => { document.documentElement.lang = previous; document.title = title; };
  }, []);
  function quote(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const body = ["Name: "+data.get("name"),"Business: "+data.get("business"),"Contact: "+data.get("contact"),"Service: "+data.get("service"),"Project: "+data.get("details")].join("\n\n");
    window.location.href = "mailto:contacto@zamgelcore.com?subject="+encodeURIComponent("Zamgel Core project inquiry")+"&body="+encodeURIComponent(body);
  }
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
          <h1 className="font-heading text-5xl font-bold leading-tight md:text-7xl">Technology to help <span className="text-zam-orange">your business grow.</span></h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-300">We create websites, online stores and custom systems to help you showcase services, connect with customers and organize operations. From your first website to a complete platform.</p>
          <div className="mt-8 flex flex-wrap gap-4"><a href="#contact" className="rounded-2xl bg-zam-orange px-6 py-4 font-bold text-black">Request a quote</a><a href="#portfolio" className="rounded-2xl border border-white/20 px-6 py-4 font-bold">Explore projects</a></div></div>
          <div className="flex min-w-0 justify-center overflow-hidden"><KaizenEmblem/></div>
        </div>
      </section>
      <section id="services" className="scroll-mt-24 px-6 py-20"><div className="mx-auto max-w-7xl">
        <h2 className="font-heading text-4xl font-bold md:text-5xl">Solutions for your business</h2><p className="mt-4 max-w-3xl text-zinc-300">We define the scope, features and integrations together, whether you need a first website or an operational system.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{services.map(s=><article key={s.title} className="rounded-3xl border border-white/10 bg-white/[0.025] p-6"><s.icon aria-hidden="true" className="mb-4 h-8 w-8 text-zam-orange"/><h3 className="text-xl font-bold">{s.title}</h3><p className="mt-3 leading-7 text-zinc-300">{s.text}</p></article>)}</div>
      </div></section>
      <section id="portfolio" className="scroll-mt-24 border-y border-white/10 px-6 py-20"><div className="mx-auto max-w-7xl"><h2 className="mb-8 font-heading text-4xl font-bold md:text-5xl">Explore our work</h2><PortfolioCatalog lang="en"/></div></section>
      <section id="packages" className="scroll-mt-24 px-6 py-20"><PlanGuide lang="en" portfolioHref="/en#portfolio"/></section>
      <section className="border-y border-white/10 px-6 py-20"><div className="mx-auto max-w-7xl"><h2 className="font-heading text-4xl font-bold">Built for different industries</h2><div className="mt-6 flex flex-wrap gap-3">{["Auto shops & tire stores","Construction & installation","Restaurants & food trucks","Retail & local businesses","Salons & barbershops","Academies & courses","Hotels & apartments","Appointment-based businesses"].map(x=><span key={x} className="rounded-xl border border-white/15 px-4 py-3 text-zinc-300">{x}</span>)}</div></div></section>
      <section id="about" className="scroll-mt-24 px-6 py-20"><div className="mx-auto max-w-7xl"><h2 className="font-heading text-4xl font-bold">We build technology we use ourselves.</h2><p className="mt-5 max-w-3xl text-lg leading-8 text-zinc-300">Zamgel Core is a technology development studio based in Houston, Texas. Our own Santiel platforms help us apply real experience in digital commerce, order management and connected profiles.</p><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{["Understand your business","Define the solution","Build and test","Launch and improve"].map((s,i)=><div key={s} className="rounded-2xl border border-white/10 p-5"><p className="text-zam-orange">0{i+1}</p><h3 className="mt-3 font-bold">{s}</h3></div>)}</div></div></section>
      <section id="contact" className="scroll-mt-24 border-t border-white/10 px-6 py-20"><div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-2"><div><h2 className="font-heading text-4xl font-bold">Tell us about your project.</h2><p className="mt-4 text-zinc-300 leading-7">We will review your goals and scope before preparing a quote. This form opens your email app; it does not submit your information automatically.</p><a href="mailto:contacto@zamgelcore.com" className="mt-5 inline-block break-all text-zam-orange">contacto@zamgelcore.com</a></div>
      <form onSubmit={quote} className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.025] p-6"><label className="block text-sm">Your name<input className={field} name="name" required maxLength={120}/></label><label className="block text-sm">Business<input className={field} name="business" required maxLength={120}/></label><label className="block text-sm">Email or phone<input className={field} name="contact" required maxLength={160}/></label><label className="block text-sm">Service<select className={field} name="service" required defaultValue=""><option value="" disabled>Select a service</option>{services.map(s=><option key={s.title}>{s.title}</option>)}<option>Other / not sure</option></select></label><label className="block text-sm">Project details<textarea className={field} name="details" rows={4} required maxLength={1200}/></label><button className="flex w-full items-center justify-center gap-2 rounded-xl bg-zam-orange px-5 py-4 font-bold text-black" type="submit">Open email to send inquiry <ArrowUpRight size={18}/></button></form>
      </div></section>
    </main>
    <footer className="border-t border-white/10 px-6 py-8 text-sm text-zinc-400"><div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-4"><span>ZAMGEL CORE · Houston, Texas</span><a href="/" lang="es" className="text-zam-orange">Español · sitio y términos</a></div></footer>
  </div>;
}
