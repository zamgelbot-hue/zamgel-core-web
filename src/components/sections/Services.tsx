import { motion } from "motion/react";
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
  { icon: Globe, title: "Páginas web profesionales", description: "Sitios adaptados a móviles para presentar servicios, generar contactos y facilitar que tus clientes encuentren tu negocio." },
  { icon: ShoppingCart, title: "Tiendas y catálogos digitales", description: "Muestra productos, precios y opciones de pedido. Integramos comercio electrónico y pagos según el alcance de tu proyecto." },
  { icon: LayoutDashboard, title: "Sistemas administrativos", description: "Paneles para gestionar clientes, pedidos, productos, equipos e información desde un mismo lugar." },
  { icon: Boxes, title: "Plataformas personalizadas", description: "Aplicaciones web diseñadas alrededor de los procesos y necesidades de tu negocio." },
  { icon: Workflow, title: "Automatización e integraciones", description: "Conecta herramientas y simplifica tareas repetitivas con flujos de trabajo adaptados a tu operación." },
  { icon: Database, title: "Inventarios y gestión", description: "Organiza existencias, movimientos, pedidos y operaciones con herramientas de control a medida." },
  { icon: Nfc, title: "Conectividad NFC y QR", description: "Conecta productos físicos, tarjetas y puntos de atención con perfiles, catálogos y enlaces digitales." },
  { icon: PenTool, title: "Diseño e identidad digital", description: "Diseño de interfaces, imagen de marca y experiencias digitales coherentes con tu negocio." },
  { icon: Settings, title: "Mantenimiento y evolución", description: "Mejoras, actualizaciones y soporte acordados para acompañar el crecimiento de tu plataforma." },
];

export default function Services() {
  return (
    <section
      id="servicios"
      className="relative py-32 px-6 border-t border-white/5"
    >
      <div className="max-w-[90rem] mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="mb-20"
        >
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-zam-orange/20 bg-zam-orange/5 mb-6">
            <div className="w-2 h-2 rounded-full bg-zam-orange" />
            <span className="text-sm tracking-[0.2em] text-zam-orange uppercase">
              Servicios
            </span>
          </div>

          <h2 className="font-heading text-5xl lg:text-6xl text-white max-w-4xl leading-[1.05]">
            Desde tu primera página hasta un sistema para tu negocio.
          </h2>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-zinc-400">
            Elige el punto de partida que necesitas. Definimos las funcionalidades,
            integraciones y alcance de cada proyecto contigo.
          </p>
        </motion.div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {services.map((service, index) => {
            const Icon = service.icon;

            return (
              <motion.div
                key={service.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.08,
                }}
                viewport={{ once: true }}
                className="group relative overflow-hidden rounded-3xl border border-white/5 bg-white/[0.02] p-8 hover:border-zam-orange/30 transition-all duration-500"
              >
                {/* Glow */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-[radial-gradient(circle_at_top,rgba(255,122,0,0.12),transparent_70%)]" />

                {/* Icon */}
                <div className="relative z-10 w-16 h-16 rounded-2xl border border-zam-orange/20 bg-zam-orange/10 flex items-center justify-center mb-8">
                  <Icon className="w-8 h-8 text-zam-orange" />
                </div>

                {/* Content */}
                <div className="relative z-10">
                  <h3 className="text-2xl font-heading text-white mb-4">
                    {service.title}
                  </h3>

                  <p className="text-zinc-400 leading-relaxed">
                    {service.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
