import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import Product from './models/Product.js';
import User from './models/User.js';

dotenv.config();

const catalog = [
  { name: 'Silla de comedor Velvet', price: 225000, image: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?q=80&w=800', description: 'Silla tapizada con patas de madera para comedor o escritorio.', brand: 'Montesco Home', countInStock: 12 },
  { name: 'Biblioteca estilo industrial', price: 425000, image: 'https://images.unsplash.com/photo-1594620302200-9a762244a156?q=80&w=800', description: 'Estructura firme de hierro y estantes símil madera.', brand: 'Montesco Home', countInStock: 6 },
  { name: 'Mesa ratona de roble', price: 680000, image: 'https://images.unsplash.com/photo-1530018607912-eff2df114f11?q=80&w=800', description: 'Mesa de centro de madera con acabado natural.', brand: 'Montesco Wood', countInStock: 5 },
  { name: 'Juego de comedor con 4 sillas', price: 1150000, image: 'https://images.unsplash.com/photo-1618220179428-22790b461013?q=80&w=800', description: 'Mesa compacta y cuatro sillas para el comedor diario.', brand: 'Montesco Home', countInStock: 4 },
  { name: 'Sofá modular Nube 3 cuerpos', price: 1960000, image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?q=80&w=800', description: 'Sofá amplio con módulos configurables y tapizado resistente.', brand: 'Montesco Comfort', countInStock: 3 },
  { name: 'Sillón individual tapizado', price: 425000, image: 'https://images.unsplash.com/photo-1581783898377-1c85bf937427?q=80&w=800', description: 'Sillón auxiliar tapizado para living o dormitorio.', brand: 'Montesco Comfort', countInStock: 8 },
  { name: 'Escritorio de madera y hierro', price: 590000, image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?q=80&w=800', description: 'Superficie de trabajo amplia con estructura metálica.', brand: 'Montesco Wood', countInStock: 5 },
  { name: 'Mesa de comedor extensible', price: 990000, image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?q=80&w=800', description: 'Mesa de madera con extensión para recibir invitados.', brand: 'Montesco Wood', countInStock: 4 },
  { name: 'Silla de escritorio ergonómica', price: 310000, image: 'https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1?q=80&w=800', description: 'Respaldo cómodo y altura regulable para trabajar.', brand: 'Montesco Work', countInStock: 9 },
  { name: 'Mesa de luz con cajón', price: 185000, image: 'https://images.unsplash.com/photo-1499933374294-4584851497cc?q=80&w=800', description: 'Mesa auxiliar compacta con espacio de guardado.', brand: 'Montesco Wood', countInStock: 10 },
  { name: 'Cómoda de seis cajones', price: 720000, image: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?q=80&w=800', description: 'Cómoda espaciosa con terminación símil madera.', brand: 'Montesco Home', countInStock: 3 },
  { name: 'Banqueta de madera maciza', price: 350000, image: 'https://images.unsplash.com/photo-1567016432779-094069958ad5?q=80&w=800', description: 'Banqueta versátil para comedor, recibidor o pie de cama.', brand: 'Montesco Wood', countInStock: 7 },
];

try {
  await connectDB();
  const admin = await User.findOne({ isAdmin: true }).sort({ createdAt: 1 });
  if (!admin) throw new Error('No existe una cuenta administradora para asociar los productos.');
  let inserted = 0;
  for (const product of catalog) {
    const result = await Product.updateOne({ name: product.name }, { $setOnInsert: { ...product, user: admin._id, category: 'Muebles' } }, { upsert: true });
    if (result.upsertedCount) inserted += 1;
  }
  console.log(`[CATÁLOGO] ${inserted} productos agregados; los productos existentes se conservaron.`);
} catch (error) {
  console.error('[CATÁLOGO] No se pudieron cargar los productos:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
