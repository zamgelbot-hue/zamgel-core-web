import {
  Globe,
  LayoutDashboard,
  Boxes,
  Workflow,
  Database,
  PenTool,
  ShoppingCart,
  Nfc,
  Settings,
} from "lucide-react";

const services = [
  { icon: Globe, title: "Páginas web profesionales", description: "Presenta tus servicios y facilita que tus clientes te encuentren." },
  { icon: ShoppingCart, title: "Tiendas y catálogos digitales", description: "Muestra productos y recibe pedidos. Pagos según el alcance." },
  { icon: LayoutDashboard, title: "Sistemas administrativos", description: "Organiza clientes, pedidos y productos en un solo lugar." },
  { icon: Boxes, title: "Plataformas personalizadas", description: "Herramientas adaptadas a tu forma de trabajar." },
  { icon: Workflow, title: "Automatización e integraciones", description: "Conecta tus herramientas y reduce tareas repetitivas." },
  { icon: Database, title: "Inventarios y gestión", description: "Consulta existencias y movimientos de productos." },
  { icon: Nfc, title: "Conectividad NFC y QR", description: "Conecta productos físicos con perfiles y catálogos." },
  { icon: PenTool, title: "Diseño e identidad digital", description: "Una imagen digital coherente con tu negocio." },
  { icon: Settings, title: "Mantenimiento y evolución", description: "Actualizaciones y soporte según lo acordado." },
];

export default function Services() {
  return (
    <section
      id="servicios"
      className="relative scroll-mt-24 py-9 md:py-16 px-5 border-t border-white/10"
    >
      <div className="max-w-[90rem] mx-auto">
        {/* Header */}
        <div className="mb-5 md:mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-zam-orange/20 bg-zam-orange/5 mb-3">
            <div className="w-2 h-2 rounded-full bg-zam-orange" />
            <span className="text-xs tracking-wider text-zam-orange uppercase">
              Servicios
            </span>
          </div>

          <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-semibold text-white max-w-4xl leading-tight">
            Soluciones digitales para tu negocio.
          </h2>
          <p className="mt-3 max-w-3xl text-sm md:text-base leading-6 text-zinc-300">
            Desde tu primera página hasta un sistema completo, adaptado a tu forma de trabajar.
          </p>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
          {services.map((service) => {
            const Icon = service.icon;

            return (
              <article key={service.title} className="group relative min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white/[0.025] p-3 sm:p-5 hover:border-zam-orange/30 transition-colors">
                {/* Glow */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-[radial-gradient(circle_at_top,rgba(255,122,0,0.12),transparent_70%)]" />

                {/* Icon */}
                <div className="relative z-10 w-9 h-9 sm:w-11 sm:h-11 rounded-lg border border-zam-orange/20 bg-zam-orange/10 flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5 text-zam-orange" />
                </div>

                {/* Content */}
                <div className="relative z-10">
                  <h3 className="font-sans text-sm sm:text-base font-semibold leading-snug text-white mb-2 break-words">
                    {service.title}
                  </h3>

                  <p className="text-zinc-300 text-xs sm:text-sm leading-5">
                    {service.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
