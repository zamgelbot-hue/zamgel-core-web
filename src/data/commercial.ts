export type Language = "es" | "en";
type Localized = [string, string];
export type PortfolioProject = { id: string; name: string; kind: Localized; desc: Localized; features: Localized[]; url?: string; image?: string; featured?: boolean; ecosystem?: boolean };
export type PlanReference = { name: Localized; price: string; desc: Localized; examples: string[]; note?: Localized };
export const portfolio: PortfolioProject[] = [
  {
    "id": "santiel-3d",
    "name": "SANTIEL 3D",
    "kind": [
      "Plataforma propia",
      "Our own platform"
    ],
    "desc": [
      "Comercio de impresión 3D con catálogo, cotizaciones, pedidos, producción y administración. Las integraciones en pruebas se excluyen de esta demostración.",
      "3D printing commerce with a catalog, quotes, orders, production and administration. Integrations still in testing are excluded."
    ],
    "features": [
      [
        "Catálogo",
        "Catalog"
      ],
      [
        "Pedidos y producción",
        "Orders & production"
      ],
      [
        "Administración",
        "Administration"
      ],
      [
        "Cotizador personalizado",
        "Custom quote builder"
      ],
      [
        "Juegos y puntos",
        "Games & points"
      ]
    ],
    "url": "https://santiel3d.com",
    "featured": true
  },
  {
    "id": "santiel-connect",
    "name": "SANTIEL CONNECT",
    "kind": [
      "Ecosistema propio",
      "Our own ecosystem"
    ],
    "desc": [
      "Perfiles digitales editables, enlaces, galerías, catálogos y conectividad NFC. Diseñado para conectar negocios y clientes desde un solo enlace.",
      "Editable digital profiles, links, galleries, catalogs and NFC connectivity. Designed to connect businesses and customers through one link."
    ],
    "features": [
      [
        "Editor de perfiles",
        "Profile editor"
      ],
      [
        "NFC y QR",
        "NFC & QR"
      ],
      [
        "Enlaces y galerías",
        "Links & galleries"
      ],
      [
        "Plantillas y diseños",
        "Templates & designs"
      ],
      [
        "Catálogo digital",
        "Digital catalog"
      ]
    ],
    "url": "https://santiel3d.com/connect",
    "ecosystem": true,
    "featured": true
  },
  {
    "id": "santiel-tv",
    "name": "SANTIEL TV",
    "kind": [
      "Landing page",
      "Landing page"
    ],
    "desc": [
      "Ejemplo de presencia comercial sencilla: presentación del servicio, planes, información y contacto. El portal adicional no forma parte de la referencia básica.",
      "A simple commercial presence: service introduction, plans, information and contact. The additional portal is not part of this basic example."
    ],
    "features": [
      [
        "Presentación",
        "Presentation"
      ],
      [
        "Planes",
        "Plans"
      ]
    ],
    "url": "https://www.santieltv.com",
    "image": "/showcase/santiel/santiel_home.png"
  },
  {
    "id": "m-installations",
    "name": "M Installations",
    "kind": [
      "Web interactiva",
      "Interactive website"
    ],
    "desc": [
      "Sitio comercial bilingüe para instalaciones de seguridad y tecnología, con galería filtrable y demostración visual de visión diurna y nocturna.",
      "Bilingual commercial website for security and technology installation, featuring a filterable gallery and day/night vision demonstration."
    ],
    "features": [
      [
        "Simulador visual",
        "Visual simulator"
      ],
      [
        "Galería con filtros",
        "Filterable gallery"
      ],
      [
        "Cotizaciones por WhatsApp",
        "WhatsApp inquiries"
      ],
      [
        "ES/EN",
        "ES/EN"
      ]
    ],
    "url": "https://m-installations.vercel.app/"
  },
  {
    "id": "quintero",
    "name": "Quintero Air Conditioning",
    "kind": [
      "Demostración · en revisión",
      "Demo · under review"
    ],
    "desc": [
      "Concepto de sitio para servicios de climatización. No es un servicio contratado ni un canal de atención de climatización. Enlace en revisión antes de mostrar la demo.",
      "Website concept for HVAC services. Not a commissioned service or HVAC support channel. The demo link is under review."
    ],
    "features": [
      [
        "Diseño bilingüe",
        "Bilingual design"
      ],
      [
        "Galería de servicios",
        "Service gallery"
      ],
      [
        "Formulario de estimados",
        "Estimate form"
      ],
      [
        "Diseño móvil",
        "Mobile design"
      ]
    ]
  },
  {
    "id": "velasquez",
    "name": "Velázquez Food Truck",
    "kind": [
      "Web y operación",
      "Website & operations"
    ],
    "desc": [
      "Proyecto con menú digital, presencia comercial y herramientas para gestionar productos y pedidos.",
      "A project with a digital menu, commercial presence and tools for managing products and orders."
    ],
    "features": [
      [
        "Menú digital",
        "Digital menu"
      ],
      [
        "POS",
        "POS"
      ],
      [
        "Panel",
        "Dashboard"
      ]
    ],
    "url": "https://www.velasquezfoodtruck.com",
    "image": "/showcase/velasquez/vft_home.png"
  },
  {
    "id": "txs",
    "name": "TXS Hub",
    "kind": [
      "Sistema administrativo",
      "Management system"
    ],
    "desc": [
      "Portal de academia y herramientas para organizar alumnos, grupos, membresías y operación.",
      "Academy portal and tools for organizing students, groups, memberships and operations."
    ],
    "features": [
      [
        "Academia",
        "Academy"
      ],
      [
        "Gestión",
        "Management"
      ]
    ],
    "url": "https://txshub.com",
    "image": "/showcase/txs/txs_home.png"
  },
  {
    "id": "lamesa",
    "name": "La Mesa Familiar",
    "kind": [
      "Plataforma interactiva",
      "Interactive platform"
    ],
    "desc": [
      "Proyecto de juegos familiares con salas, perfiles y experiencias multijugador.",
      "Family gaming project with rooms, profiles and multiplayer experiences."
    ],
    "features": [
      [
        "Juegos",
        "Games"
      ],
      [
        "Salas",
        "Rooms"
      ]
    ],
    "url": "https://lamesafamiliar.net",
    "image": "/showcase/lamesa/lamesa_salas.png"
  },
  {
    "id": "snack",
    "name": "Snack Robots",
    "kind": [
      "Sistema comercial",
      "Business system"
    ],
    "desc": [
      "Referencia de sistema POS e inventario con herramientas internas de gestión.",
      "POS and inventory system reference with internal management tools."
    ],
    "features": [
      [
        "POS",
        "POS"
      ],
      [
        "Inventario",
        "Inventory"
      ]
    ],
    "url": "https://snack-robots.vercel.app/",
    "image": "/showcase/snackrobots/sr_home.png"
  },
  {
    "id": "puerto-houston",
    "name": "Puerto Houston HTX",
    "kind": [
      "Propuesta web · demo no oficial",
      "Website proposal · unofficial demo"
    ],
    "desc": [
      "Propuesta visual de una página para un restaurante, con navegación del menú, galería y experiencias interactivas de ejemplo. No representa una aplicación contratada ni un canal oficial.",
      "Visual restaurant website proposal with menu navigation, gallery and sample interactive experiences. Not a commissioned application or official channel."
    ],
    "features": [
      [
        "Menú navegable",
        "Browsable menu"
      ],
      [
        "Galería",
        "Gallery"
      ],
      [
        "Experiencias interactivas",
        "Interactive experiences"
      ]
    ]
  },
  {
    "id": "610-wheels",
    "name": "610 Wheels & Tires",
    "kind": [
      "Propuesta web · demo no oficial",
      "Website proposal · unofficial demo"
    ],
    "desc": [
      "Concepto para un negocio de ruedas y neumáticos, con comparación de estilos, catálogo visual y flujo simulado de cotización. Sin inventario, precios o servicios confirmados.",
      "Website concept for a wheel and tire business, with style comparison, visual catalog and simulated quote flow. Inventory, prices and services are not confirmed."
    ],
    "features": [
      [
        "Comparador visual",
        "Visual comparison"
      ],
      [
        "Catálogo de ejemplo",
        "Sample catalog"
      ],
      [
        "Cotizador simulado",
        "Simulated quote builder"
      ]
    ]
  },
  {
    "id": "casanovas",
    "name": "Casanova’s Nieves de Garrafa",
    "kind": [
      "Propuesta web · demo no oficial",
      "Website proposal · unofficial demo"
    ],
    "desc": [
      "Concepto de sitio comercial con personalizador de nieve, menú filtrable y presentación de mercancía. Sabores, productos y disponibilidad son referencias, no pedidos reales.",
      "Business website concept with an ice cream customizer, filterable menu and merchandise showcase. Flavors, products and availability are illustrative, not real orders."
    ],
    "features": [
      [
        "Personalizador interactivo",
        "Interactive customizer"
      ],
      [
        "Menú filtrable",
        "Filterable menu"
      ],
      [
        "Mercancía de ejemplo",
        "Sample merchandise"
      ]
    ]
  }
];
export const planReferences: PlanReference[] = [
  {
    "name": [
      "Web Inicial",
      "Starter Website"
    ],
    "price": "199",
    "desc": [
      "Para que te encuentren: landing, información, redes y contacto.",
      "Get discovered: landing page, business information, social links and contact."
    ],
    "examples": [
      "santiel-tv"
    ]
  },
  {
    "name": [
      "Web Profesional",
      "Professional Website"
    ],
    "price": "299",
    "desc": [
      "Más secciones, contacto, ubicación, SEO básico y presentación de servicios.",
      "More sections, contact, location, basic SEO and service presentation."
    ],
    "examples": [
      "quintero"
    ]
  },
  {
    "name": [
      "Web Interactiva",
      "Interactive Website"
    ],
    "price": "499",
    "desc": [
      "Experiencia visual personalizada con galerías, animaciones e interacciones.",
      "Custom visual experience with galleries, animation and interactions."
    ],
    "examples": [
      "m-installations",
      "lamesa"
    ],
    "note": [
      "M Installations muestra interactividad comercial; La Mesa Familiar es una referencia de interacción, no de un sistema multijugador incluido.",
      "M Installations demonstrates commercial interactivity; La Mesa Familiar is an interaction reference, not an included multiplayer system."
    ]
  },
  {
    "name": [
      "Impulso Core",
      "Core Launch"
    ],
    "price": "699",
    "desc": [
      "Presencia comercial con menú o catálogo, QR y galería.",
      "Commercial presence with menu or catalog, QR and gallery."
    ],
    "examples": [
      "velasquez"
    ],
    "note": [
      "Referencia del menú público, no del POS.",
      "Public menu reference only, not the POS."
    ]
  },
  {
    "name": [
      "Negocio Core",
      "Core Business"
    ],
    "price": "1,299",
    "desc": [
      "Operación: panel, productos, pedidos, POS e inventario básico.",
      "Operations: dashboard, products, orders, POS and basic inventory."
    ],
    "examples": [
      "velasquez",
      "snack",
      "txs"
    ]
  },
  {
    "name": [
      "Élite Core",
      "Core Elite"
    ],
    "price": "1,799",
    "desc": [
      "Sistema a medida con roles, módulos e integraciones acordadas en la cotización.",
      "Custom system with roles, modules and integrations agreed in the quote."
    ],
    "examples": [
      "santiel-3d",
      "santiel-connect",
      "txs"
    ],
    "note": [
      "Ejemplos de capacidad, no una oferta de clonar plataformas completas por este precio.",
      "Capability examples, not an offer to clone entire platforms at this price."
    ]
  }
];
export function localize(value: Localized, lang: Language) { return value[lang === "en" ? 1 : 0]; }
