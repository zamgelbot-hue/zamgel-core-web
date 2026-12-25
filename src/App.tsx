// 📍 Ruta del archivo: src/App.tsx

import { lazy, Suspense, useEffect } from "react";
import { Navbar } from "./components/layout/Navbar";
import { BusinessTransformation } from "./components/sections/BusinessTransformation";
import { ProjectHighlights } from "./components/sections/ProjectHighlights";
import { Hero } from "./components/sections/Hero";
import { StatsBar } from "./components/sections/StatsBar";
import { TechStack } from "./components/sections/TechStack";
import { Footer } from "./components/layout/Footer";
import Services from "./components/sections/Services";
import { Projects } from "./components/sections/Projects";
import { PlansPreview } from "./components/sections/PlansPreview";
import {CommercialIndustries,CommercialExtras,CommercialProcess,CommercialFAQ,CommercialContact} from "./components/sections/CommercialEngagement";
import { About } from "./components/sections/About";
const Planes = lazy(() => import("./pages/Planes").then(m=>({default:m.Planes})));
const EnglishPage = lazy(() => import("./pages/EnglishPage").then(m=>({default:m.EnglishPage})));
import { QuoteBuilder } from "./components/sections/CommercialTools";
import { ConnectWebsiteCompare } from "./components/sections/ConnectWebsiteCompare";

export default function App() {
  const path = window.location.pathname;
  useEffect(()=>{if(path==="/"){const id=window.location.hash.slice(1);if(id)requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView());}},[path]);

  if (path === "/en" || path === "/en/") return <Suspense fallback={<p className="p-8 text-white">Loading…</p>}><EnglishPage /></Suspense>;

  if (path === "/planes" || path === "/planes/") {
    return <Suspense fallback={<p className="p-8 text-white">Cargando…</p>}><Planes /></Suspense>;
  }

  return (
    <div className="min-h-screen bg-zam-bg selection:bg-zam-orange selection:text-black">
      <Navbar />

      <main>
        <Hero />
        <BusinessTransformation />
        <ProjectHighlights />
        <Services />
        <CommercialIndustries />
        <CommercialProcess />
        <ConnectWebsiteCompare />
        <PlansPreview />
        <Projects />
        <StatsBar />
        <TechStack />
        <CommercialExtras />
        <CommercialFAQ />
        <About />
        <QuoteBuilder />
        <CommercialContact />
      </main>

      <Footer />

      <div className="fixed bottom-0 left-0 w-full h-1 glow-line opacity-50 pointer-events-none z-50" />
    </div>
  );
}
