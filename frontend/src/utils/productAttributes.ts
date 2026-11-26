export type CategoryTemplateType =
  | 'clothing'
  | 'accessories'
  | 'books'
  | 'stationery'
  | 'tech'
  | 'food'
  | 'drink'
  | 'sports'
  | 'general'

export interface FixedCategoryConfig {
  id: string
  name: string
  description: string
  template: CategoryTemplateType
  optionLabel: string
  optionMetadataKey: string
  modalSelectLabel: string
  options: string[]
  primaryField: { label: string; key: string; placeholder: string }
  secondaryField: { label: string; key: string; placeholder: string }
}

export const FIXED_CATEGORIES: FixedCategoryConfig[] = [
  {
    id: 'cat-ropa',
    name: 'Ropa',
    description: 'Prendas de vestir institucionales y moda universitaria',
    template: 'clothing',
    optionLabel: 'Tallas disponibles (selecciona las que tengas en stock)',
    optionMetadataKey: 'Tallas',
    modalSelectLabel: 'SELECCIONA TALLA:',
    options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    primaryField: {
      label: 'Material / Tela',
      key: 'Material',
      placeholder: 'Ej. Algodón Perchado 100%, Poliéster Deportivo',
    },
    secondaryField: {
      label: 'Color / Corte',
      key: 'Color',
      placeholder: 'Ej. Rojo Institucional · Unisex',
    },
  },
  {
    id: 'cat-accesorios',
    name: 'Accesorios',
    description: 'Cadenas, relojes, bolsos, gorras y complementos',
    template: 'accessories',
    optionLabel: 'Material / Acabado disponible (ej. Oro, Plata, Cobre)',
    optionMetadataKey: 'Materiales',
    modalSelectLabel: 'SELECCIONA MATERIAL / ACABADO:',
    options: [
      'Oro',
      'Plata',
      'Cobre',
      'Acero Inoxidable',
      'Cuero',
      'Tela / Lona',
      'Acrílico',
      'Única',
    ],
    primaryField: {
      label: 'Tipo / Medida',
      key: 'Presentación',
      placeholder: 'Ej. Cadena 50cm, Gorra ajustable, Bolso 15"',
    },
    secondaryField: {
      label: 'Color / Detalle',
      key: 'Detalle',
      placeholder: 'Ej. Oro 18k, Edición 75 Años UV',
    },
  },
  {
    id: 'cat-libros',
    name: 'Libros',
    description: 'Libros académicos, guías y literatura universitaria',
    template: 'books',
    optionLabel: 'Área / Temática del libro (Naturales, Sociales, Matemáticas...)',
    optionMetadataKey: 'Temática',
    modalSelectLabel: 'ÁREA / TEMÁTICA:',
    options: [
      'Matemáticas',
      'Ciencias Naturales',
      'Ciencias Sociales',
      'Ingeniería y Tecnología',
      'Literatura',
      'Salud y Medicina',
      'Idiomas',
      'Derecho y Economía',
    ],
    primaryField: {
      label: 'Autor / Editorial',
      key: 'Autor/Editorial',
      placeholder: 'Ej. Programa Editorial Universidad del Valle',
    },
    secondaryField: {
      label: 'Edición / Estado',
      key: 'Edición/Estado',
      placeholder: 'Ej. 3ra Edición · Nuevo / Usado',
    },
  },
  {
    id: 'cat-papeleria',
    name: 'Papelería',
    description: 'Cuadernos, agendas, útiles escolares y dibujo técnico',
    template: 'stationery',
    optionLabel: 'Tipo de artículo de papelería',
    optionMetadataKey: 'Tipo',
    modalSelectLabel: 'TIPO / PRESENTACIÓN:',
    options: [
      'Cuaderno',
      'Agenda',
      'Lapiceros / Marcadores',
      'Kit Escolar',
      'Carpeta / Archivador',
      'Dibujo Técnico',
    ],
    primaryField: {
      label: 'Marca / Formato',
      key: 'Formato',
      placeholder: 'Ej. 100 hojas cuadriculadas · Carta',
    },
    secondaryField: {
      label: 'Color / Contenido',
      key: 'Contenido',
      placeholder: 'Ej. Set x 6 marcadores pastel',
    },
  },
  {
    id: 'cat-tecnologia',
    name: 'Tecnología',
    description: 'Dispositivos, periféricos, electrónica y accesorios PC',
    template: 'tech',
    optionLabel: 'Características / Conectividad',
    optionMetadataKey: 'Conectividad',
    modalSelectLabel: 'CONECTIVIDAD / TIPO:',
    options: [
      'Inalámbrico / Bluetooth',
      'USB-C',
      'Cableado',
      'Recargable',
      'Accesorios PC',
      'Componentes Electrónicos',
    ],
    primaryField: {
      label: 'Marca / Modelo',
      key: 'Marca/Modelo',
      placeholder: 'Ej. Logitech, Arduino Uno R3',
    },
    secondaryField: {
      label: 'Garantía / Estado',
      key: 'Garantía/Estado',
      placeholder: 'Ej. Nuevo · Garantía 6 meses',
    },
  },
  {
    id: 'cat-comida',
    name: 'Comida',
    description: 'Alimentos, combos, snacks, repostería y opciones saludables',
    template: 'food',
    optionLabel: 'Tipo / Opciones de porción',
    optionMetadataKey: 'Porción',
    modalSelectLabel: 'SELECCIONA PORCIÓN / OPCIÓN:',
    options: [
      'Porción Personal',
      'Para Compartir',
      'Combo',
      'Vegetariano',
      'Vegano',
      'Sin Gluten',
      'Dulce / Postre',
      'Salado',
    ],
    primaryField: {
      label: 'Ingredientes principales',
      key: 'Ingredientes',
      placeholder: 'Ej. Chocolate artesanal, avena y miel',
    },
    secondaryField: {
      label: 'Preparación / Frescura',
      key: 'Preparación',
      placeholder: 'Ej. Recién horneado · Entrega en campus',
    },
  },
  {
    id: 'cat-bebida',
    name: 'Bebida',
    description: 'Bebidas frías, calientes, jugos naturales y café',
    template: 'drink',
    optionLabel: 'Tamaño / Temperatura disponible',
    optionMetadataKey: 'Presentación',
    modalSelectLabel: 'SELECCIONA TAMAÑO / TEMPERATURA:',
    options: [
      'Pequeña (250ml)',
      'Mediana (400ml)',
      'Grande (600ml)',
      'Fría',
      'Caliente',
      'Natural',
      'Sin Azúcar',
    ],
    primaryField: {
      label: 'Sabor / Base',
      key: 'Sabor',
      placeholder: 'Ej. Maracuyá natural, Café de origen',
    },
    secondaryField: {
      label: 'Envase / Presentación',
      key: 'Envase',
      placeholder: 'Ej. Vaso biodegradable con tapa',
    },
  },
  {
    id: 'cat-deportes',
    name: 'Deportes y Bienestar',
    description: 'Implementos deportivos, entrenamiento y salud universitaria',
    template: 'sports',
    optionLabel: 'Características / Tallas',
    optionMetadataKey: 'Características',
    modalSelectLabel: 'SELECCIONA OPCIÓN:',
    options: [
      'Implemento Deportivo',
      'Gimnasio',
      'Aire Libre',
      'Talla Única',
      'S',
      'M',
      'L',
    ],
    primaryField: {
      label: 'Disciplina / Uso',
      key: 'Disciplina',
      placeholder: 'Ej. Fútbol, Yoga, Ciclismo, Entrenamiento',
    },
    secondaryField: {
      label: 'Material / Estado',
      key: 'Material',
      placeholder: 'Ej. Neopreno antideslizante · Nuevo',
    },
  },
  {
    id: 'cat-otros',
    name: 'Otros',
    description: 'Otros artículos y productos de la comunidad universitaria',
    template: 'general',
    optionLabel: 'Presentación / Condición',
    optionMetadataKey: 'Presentación',
    modalSelectLabel: 'PRESENTACIÓN / CONDICIÓN:',
    options: ['Unidad', 'Paquete / Kit', 'Personalizado', 'Nuevo', 'Usado'],
    primaryField: {
      label: 'Especificación principal',
      key: 'Especificación',
      placeholder: 'Ej. Característica destacada',
    },
    secondaryField: {
      label: 'Detalle adicional',
      key: 'Detalle',
      placeholder: 'Ej. Información adicional',
    },
  },
]

export const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']

export interface ParsedProductMetadata {
  cleanDescription: string
  sizes: string[]
  optionLabel: string
  specs: { label: string; value: string }[]
  rawAttributes: Record<string, string>
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function getCategoryConfig(categoryNameOrId: string): FixedCategoryConfig {
  const n = normalize(categoryNameOrId)
  const exact = FIXED_CATEGORIES.find(
    (c) => normalize(c.id) === n || normalize(c.name) === n,
  )
  if (exact) return exact

  if (
    n.includes('ropa') ||
    n.includes('camiseta') ||
    n.includes('sudadera') ||
    n.includes('moda') ||
    n.includes('prenda')
  ) {
    return FIXED_CATEGORIES[0]
  }
  if (
    n.includes('accesorio') ||
    n.includes('bolso') ||
    n.includes('joya') ||
    n.includes('cadena') ||
    n.includes('gorra')
  ) {
    return FIXED_CATEGORIES[1]
  }
  if (n.includes('libro') || n.includes('academico') || n.includes('lectura')) {
    return FIXED_CATEGORIES[2]
  }
  if (n.includes('papeleria') || n.includes('cuaderno') || n.includes('agenda')) {
    return FIXED_CATEGORIES[3]
  }
  if (
    n.includes('tecnologia') ||
    n.includes('electronica') ||
    n.includes('computo')
  ) {
    return FIXED_CATEGORIES[4]
  }
  if (
    n.includes('comida') ||
    n.includes('alimento') ||
    n.includes('snack') ||
    n.includes('postre')
  ) {
    return FIXED_CATEGORIES[5]
  }
  if (
    n.includes('bebida') ||
    n.includes('jugo') ||
    n.includes('cafe') ||
    n.includes('refresco')
  ) {
    return FIXED_CATEGORIES[6]
  }
  if (n.includes('deporte') || n.includes('bienestar') || n.includes('gimnasio')) {
    return FIXED_CATEGORIES[7]
  }
  return FIXED_CATEGORIES[8]
}

export function detectCategoryTemplate(categoryName: string): CategoryTemplateType {
  return getCategoryConfig(categoryName).template
}

const OPTION_KEYS = new Set([
  'tallas',
  'talla',
  'materiales',
  'tematica',
  'tipo',
  'conectividad',
  'porcion',
  'presentacion',
  'caracteristicas',
])

export function buildProductDescription(
  baseDescription: string,
  options: {
    categoryName?: string
    selectedOptions?: string[]
    attributes?: Record<string, string>
  },
): string {
  const cleanBase = stripMetadataBlock(baseDescription).trim()
  const config = getCategoryConfig(options.categoryName ?? '')
  const parts: string[] = []

  if (options.selectedOptions && options.selectedOptions.length > 0) {
    parts.push(
      `${config.optionMetadataKey}: ${options.selectedOptions.join(', ')}`,
    )
  }

  if (options.attributes) {
    for (const [key, val] of Object.entries(options.attributes)) {
      const trimmedVal = val?.trim()
      if (trimmedVal) {
        parts.push(`${key}: ${trimmedVal}`)
      }
    }
  }

  if (parts.length === 0) {
    return cleanBase
  }

  const metaBlock = `[${parts.join(' | ')}]`
  return cleanBase ? `${cleanBase} ${metaBlock}` : metaBlock
}

function stripMetadataBlock(description: string): string {
  return description.replace(/\s*\[[^\]]*:[^\]]*\]\s*$/i, '')
}

export function parseProductMetadata(
  description: string,
  categoryName: string,
): ParsedProductMetadata {
  const raw = description || ''
  const config = getCategoryConfig(categoryName)
  const match = raw.match(/\[([^\]]+)\]\s*$/)
  const rawAttributes: Record<string, string> = {}
  const specs: { label: string; value: string }[] = []
  let sizes: string[] = []

  let cleanDescription = raw.trim()

  if (match) {
    const inside = match[1]
    const segments = inside.split('|').map((s) => s.trim())
    let hasValidPair = false

    for (const seg of segments) {
      const colonIdx = seg.indexOf(':')
      if (colonIdx > 0) {
        hasValidPair = true
        const key = seg.slice(0, colonIdx).trim()
        const val = seg.slice(colonIdx + 1).trim()
        const normKey = normalize(key)
        if (
          normKey === normalize(config.optionMetadataKey) ||
          (OPTION_KEYS.has(normKey) && sizes.length === 0)
        ) {
          sizes = val
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        } else if (val) {
          rawAttributes[key] = val
          specs.push({ label: key, value: val })
        }
      }
    }

    if (hasValidPair) {
      cleanDescription = raw.slice(0, match.index).trim()
    }
  }

  // Keep options strictly consistent with the product's category
  if (config.template === 'clothing') {
    if (sizes.length === 0) {
      sizes = ['S', 'M', 'L', 'XL']
    }
  } else if (config.template === 'accessories') {
    sizes = sizes.filter((s) => !CLOTHING_SIZES.includes(s.toUpperCase()))
  }

  return {
    cleanDescription:
      cleanDescription ||
      'Producto institucional disponible en Tienda Univalle.',
    sizes,
    optionLabel: config.modalSelectLabel,
    specs,
    rawAttributes,
  }
}
