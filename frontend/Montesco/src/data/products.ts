/**
 * @fileoverview Definición de Tipos y Datos de Respaldo (Mock Data) para Productos.
 * Proporciona el inventario por defecto cuando la base de datos no está disponible.
 */

/**
 * @interface Product
 * @property {string} _id - ID único del producto.
 * @property {string} name - Nombre descriptivo.
 * @property {number} price - Precio en moneda local/dólares.
 * @property {string} category - Categoría (Muebles, Decoración, etc.).
 * @property {string} image - URL de la imagen del producto.
 * @property {string} description - Breve descripción del item.
 */
export interface Product {
  _id: string;
  name: string;
  price: number;
  category: string;
  image: string;
  description: string;
  brand?: string;
  countInStock?: number;
  rating?: number;
  reviewCount?: number;
  discount?: number;
  freeShipping?: boolean;
  installments?: number;
  condition?: 'Nuevo' | 'Usado';
  tags?: string[];
  isUserSubmitted?: boolean;
  isFallback?: boolean;
}

/**
 * Generador de inventario ficticio con soporte bilingüe.
 * @param {string} [lang='es'] - Idioma solicitado ('es' o 'en').
 * @returns {Product[]} - Lista de productos traducidos.
 */
export const getFallbackProducts = (lang: string = 'es'): Product[] => [
  { _id: 'p1', name: lang === 'es' ? 'Silla de comedor Velvet' : 'Velvet Dining Chair', price: 225000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?q=80&w=800', description: 'Silla tapizada con patas de madera para comedor o escritorio.', brand: 'Montesco Home', countInStock: 12, condition: 'Nuevo' },
  { _id: 'p2', name: lang === 'es' ? 'Biblioteca estilo industrial' : 'Industrial Bookshelf', price: 425000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1594620302200-9a762244a156?q=80&w=800', description: 'Estructura firme de hierro y estantes símil madera.', brand: 'Montesco Home', countInStock: 6, condition: 'Nuevo' },
  { _id: 'p3', name: lang === 'es' ? 'Mesa ratona de roble' : 'Oak Coffee Table', price: 680000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1530018607912-eff2df114f11?q=80&w=800', description: 'Mesa de centro de madera con acabado natural.', brand: 'Montesco Wood', countInStock: 5, condition: 'Nuevo' },
  { _id: 'p4', name: lang === 'es' ? 'Juego de comedor con 4 sillas' : 'Dining Set with 4 Chairs', price: 1150000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1618220179428-22790b461013?q=80&w=800', description: 'Mesa compacta y cuatro sillas para el comedor diario.', brand: 'Montesco Home', countInStock: 4, condition: 'Nuevo' },
  { _id: 'p5', name: lang === 'es' ? 'Sofá modular Nube 3 cuerpos' : 'Cloud 3-Seater Modular Sofa', price: 1960000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?q=80&w=800', description: 'Sofá amplio con módulos configurables y tapizado resistente.', brand: 'Montesco Comfort', countInStock: 3, condition: 'Nuevo' },
  { _id: 'p6', name: lang === 'es' ? 'Sillón individual tapizado' : 'Upholstered Accent Chair', price: 425000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1581783898377-1c85bf937427?q=80&w=800', description: 'Sillón auxiliar tapizado para living o dormitorio.', brand: 'Montesco Comfort', countInStock: 8, condition: 'Nuevo' },
  { _id: 'p7', name: lang === 'es' ? 'Escritorio de madera y hierro' : 'Wood and Iron Desk', price: 590000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?q=80&w=800', description: 'Superficie de trabajo amplia con estructura metálica.', brand: 'Montesco Wood', countInStock: 5, condition: 'Nuevo' },
  { _id: 'p8', name: lang === 'es' ? 'Mesa de comedor extensible' : 'Extendable Dining Table', price: 990000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?q=80&w=800', description: 'Mesa de madera con extensión para recibir invitados.', brand: 'Montesco Wood', countInStock: 4, condition: 'Nuevo' },
  { _id: 'p9', name: lang === 'es' ? 'Silla de escritorio ergonómica' : 'Ergonomic Office Chair', price: 310000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1?q=80&w=800', description: 'Respaldo cómodo y altura regulable para trabajar.', brand: 'Montesco Work', countInStock: 9, condition: 'Nuevo' },
  { _id: 'p10', name: lang === 'es' ? 'Mesa de luz con cajón' : 'Bedside Table with Drawer', price: 185000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1499933374294-4584851497cc?q=80&w=800', description: 'Mesa auxiliar compacta con espacio de guardado.', brand: 'Montesco Wood', countInStock: 10, condition: 'Nuevo' },
  { _id: 'p11', name: lang === 'es' ? 'Cómoda de seis cajones' : 'Six-Drawer Dresser', price: 720000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?q=80&w=800', description: 'Cómoda espaciosa con terminación símil madera.', brand: 'Montesco Home', countInStock: 3, condition: 'Nuevo' },
  { _id: 'p12', name: lang === 'es' ? 'Banqueta de madera maciza' : 'Solid Wood Bench', price: 350000, category: 'Muebles', image: 'https://images.unsplash.com/photo-1567016432779-094069958ad5?q=80&w=800', description: 'Banqueta versátil para comedor, recibidor o pie de cama.', brand: 'Montesco Wood', countInStock: 7, condition: 'Nuevo' }
].map(product => ({ ...product, isFallback: true as const })) as Product[];
