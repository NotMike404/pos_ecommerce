import { PrismaClient, Rol } from '../generated/prisma/client';
import * as bcrypt from 'bcryptjs';
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL no está definida');
}
const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Iniciando seed de datos...');

  const passwordHash = await bcrypt.hash('123456', 10);

  // 1. Usuarios
  const admin = await prisma.usuario.upsert({
    where: { email: 'admin@tienda.com' },
    update: {},
    create: {
      nombre: 'Dueño Admin',
      email: 'admin@tienda.com',
      password: passwordHash,
      rol: Rol.ADMIN,
    },
  });

  const cajero = await prisma.usuario.upsert({
    where: { email: 'cajero@tienda.com' },
    update: {},
    create: {
      nombre: 'Carlos Cajero',
      email: 'cajero@tienda.com',
      password: passwordHash,
      rol: Rol.CAJERO,
    },
  });

  const cliente = await prisma.usuario.upsert({
    where: { email: 'cliente@tienda.com' },
    update: {},
    create: {
      nombre: 'Ana Cliente',
      email: 'cliente@tienda.com',
      password: passwordHash,
      rol: Rol.CLIENTE,
    },
  });

  // 2. Dirección
  const tieneDireccion = await prisma.direccion.findFirst({
    where: { usuarioId: cliente.id },
  });
  if (!tieneDireccion) {
    await prisma.direccion.create({
      data: {
        usuarioId: cliente.id,
        etiqueta: 'Casa',
        calle: 'Av. Reforma #123, Col. Centro',
        referencia: 'Portón negro frente al parque',
        telefono: '5512345678',
        esPrincipal: true,
      },
    });
  }

  // 3. Categorías
  const catElectronica = await prisma.categoria.upsert({
    where: { nombre: 'Electrónica' },
    update: {},
    create: {
      nombre: 'Electrónica',
      descripcion: 'Accesorios y gadgets tecnológicos',
    },
  });

  const catRopa = await prisma.categoria.upsert({
    where: { nombre: 'Ropa' },
    update: {},
    create: {
      nombre: 'Ropa',
      descripcion: 'Playeras, gorras y prendas básicas',
    },
  });

  // 4. Productos
  const productos = [
    {
      categoriaId: catElectronica.id,
      codigoSku: 'ELEC-001',
      nombre: 'Audífonos Bluetooth',
      descripcion: 'Audífonos inalámbricos con estuche de carga',
      costoCompra: 180.0,
      precioVenta: 350.0,
      stock: 15,
    },
    {
      categoriaId: catElectronica.id,
      codigoSku: 'ELEC-002',
      nombre: 'Cable USB-C Carga Rápida',
      descripcion: 'Cable reforzado de 1.5 metros',
      costoCompra: 45.0,
      precioVenta: 120.0,
      stock: 30,
    },
    {
      categoriaId: catRopa.id,
      codigoSku: 'ROPA-001',
      nombre: 'Playera Básica Negra',
      descripcion: '100% algodón talla M',
      costoCompra: 90.0,
      precioVenta: 220.0,
      stock: 20,
    },
    {
      categoriaId: catRopa.id,
      codigoSku: 'ROPA-002',
      nombre: 'Gorra Deportiva',
      descripcion: 'Gorra ajustable color azul marino',
      costoCompra: 70.0,
      precioVenta: 180.0,
      stock: 10,
    },
  ];

  for (const prod of productos) {
    await prisma.producto.upsert({
      where: { codigoSku: prod.codigoSku },
      update: {},
      create: prod,
    });
  }

  console.log('Seed completado:', {
    admin: admin.email,
    cajero: cajero.email,
    cliente: cliente.email,
  });
}

main()
  .catch((e) => {
    console.error('Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });