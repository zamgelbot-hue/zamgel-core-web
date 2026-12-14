// 📍 Ruta del archivo: src/App.tsx

import { lazy, Suspense } from "react";
import { Navbar } from "./components/layout/Navbar";
import { Hero } from "./components/sections/Hero";
import { StatsBar } from "./components/sections/StatsBar";
import { TechStack } from "./components/sections/TechStack";
import { Footer } from "./components/layout/Footer";
import Services from "./components/sections/Services";
import { Projects } from "./components/sections/Projects";
import { PlansPreview } from "./components/sections/PlansPreview";
import { HowWeWork } from "./components/sections/HowWeWork";
import { BusinessTypes } from "./components/sections/BusinessTypes";
import { About } from "./components/sections/About";
import { FinalCTA } from "./components/sections/FinalCTA";
import { Planes } from "./pages/Planes";
import { EnglishPage } from "./pages/EnglishPage";
import { QuoteBuilder } from "./components/sections/CommercialTools";

const ClientPortal = lazy(() => import("./pages/ClientPortal"));
const BusinessCenter = lazy(() => import("./pages/BusinessCenter"));

export default function App() {
  const path = window.location.pathname;
  if (path === "/client-portal" || path === "/client-portal/") return <Suspense fallback={<p className="p-6 text-white">Cargando…</p>}><ClientPortal /></Suspense>;
  if (path === "/business-center" || path === "/business-center/") return <Suspense fallback={<p className="p-6 text-white">Cargando…</p>}><BusinessCenter /></Suspense>;

  if (path === "/en" || path === "/en/") return <EnglishPage />;

  if (path === "/planes" || path === "/planes/") {
    return <Planes />;
  }

  return (
    <div className="min-h-screen bg-zam-bg selection:bg-zam-orange selection:text-black">
      <Navbar />

      <main>
        <Hero />
        <StatsBar />
        <TechStack />
        <Services />
        <Projects />
        <PlansPreview />
        <HowWeWork />
        <BusinessTypes />
        <About />
        <QuoteBuilder />
        <FinalCTA />
      </main>

      <Footer />

      <div className="fixed bottom-0 left-0 w-full h-1 glow-line opacity-50 pointer-events-none z-50" />
    </div>
  );
}
