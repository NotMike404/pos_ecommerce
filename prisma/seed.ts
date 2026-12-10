import {
  EstadoCaja,
  EstadoOrden,
  MetodoPago,
  OrigenOrden,
  PrismaClient,
  Rol,
} from '../generated/prisma/client';
import * as bcrypt from 'bcryptjs';
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';

function getSeedPassword(): string {
  const seedPassword = process.env.SEED_TEST_PASSWORD;
  if (!seedPassword || seedPassword.length < 12) {
    throw new Error('SEED_TEST_PASSWORD debe tener al menos 12 caracteres');
  }
  return seedPassword;
}

const seedPassword = getSeedPassword();
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL no está definida');
}
const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Iniciando seed de datos...');

  const passwordHash = await bcrypt.hash(seedPassword, 10);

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

  const cajaDemoId = 'c0a00000-0000-4000-8000-000000000001';
  const fechaAperturaDemo = new Date(Date.now() - 48 * 60 * 60 * 1000);
  const fechaCierreDemo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  await prisma.caja.upsert({
    where: { id: cajaDemoId },
    update: {},
    create: {
      id: cajaDemoId,
      abiertaPorId: cajero.id,
      fechaApertura: fechaAperturaDemo,
      montoInicial: 500,
      fechaCierre: fechaCierreDemo,
      efectivoReportado: 620,
      efectivoEsperado: 620,
      diferencia: 0,
      estado: EstadoCaja.CERRADA,
    },
  });

  const numeroVentaDemo = 'POS-DEMO-001';
  const ventaDemoExiste = await prisma.ventaPos.findUnique({
    where: { numeroVenta: numeroVentaDemo },
  });

  if (!ventaDemoExiste) {
    const cable = await prisma.producto.findUnique({
      where: { codigoSku: 'ELEC-002' },
    });

    if (!cable) {
      throw new Error('No se encontró ELEC-002 para la venta demo');
    }

    await prisma.$transaction(async (tx) => {
      const decremento = await tx.producto.updateMany({
        where: { id: cable.id, activo: true, stock: { gte: 1 } },
        data: { stock: { decrement: 1 } },
      });

      if (decremento.count !== 1) {
        throw new Error('Stock insuficiente para crear la venta demo');
      }

      await tx.ventaPos.create({
        data: {
          numeroVenta: numeroVentaDemo,
          cajaId: cajaDemoId,
          cajeroId: cajero.id,
          metodoPago: MetodoPago.EFECTIVO,
          total: cable.precioVenta,
          estado: 'COMPLETADA',
          creadoEn: new Date(Date.now() - 36 * 60 * 60 * 1000),
          items: {
            create: [
              {
                productoId: cable.id,
                cantidad: 1,
                precioUnitario: cable.precioVenta,
                costoUnitario: cable.costoCompra,
                subtotal: cable.precioVenta,
              },
            ],
          },
        },
      });
    });
  }

  const pedidosDemo = [
    {
      numeroOrden: 'WEB-DEMO-PENDIENTE',
      clienteId: cliente.id,
      nombreCliente: cliente.nombre,
      origen: OrigenOrden.WEB,
      estado: EstadoOrden.PENDIENTE,
      codigoSku: 'ROPA-001',
      horasAtras: 6,
    },
    {
      numeroOrden: 'REDES-DEMO-PAGADO',
      clienteId: null,
      nombreCliente: 'Cliente de redes demo',
      origen: OrigenOrden.REDES_SOCIALES,
      estado: EstadoOrden.PAGADO,
      codigoSku: 'ELEC-001',
      horasAtras: 12,
    },
    {
      numeroOrden: 'WEB-DEMO-EN-CAMINO',
      clienteId: cliente.id,
      nombreCliente: cliente.nombre,
      origen: OrigenOrden.WEB,
      estado: EstadoOrden.EN_CAMINO,
      codigoSku: 'ROPA-002',
      horasAtras: 24,
    },
    {
      numeroOrden: 'WEB-DEMO-ENTREGADO',
      clienteId: cliente.id,
      nombreCliente: cliente.nombre,
      origen: OrigenOrden.WEB,
      estado: EstadoOrden.ENTREGADO,
      codigoSku: 'ELEC-002',
      horasAtras: 36,
    },
  ];

  for (const pedido of pedidosDemo) {
    const pedidoExiste = await prisma.orden.findUnique({
      where: { numeroOrden: pedido.numeroOrden },
    });

    if (pedidoExiste) {
      continue;
    }

    const producto = await prisma.producto.findUnique({
      where: { codigoSku: pedido.codigoSku },
    });

    if (!producto) {
      throw new Error(`No se encontró ${pedido.codigoSku} para el pedido demo`);
    }

    await prisma.$transaction(async (tx) => {
      const decremento = await tx.producto.updateMany({
        where: { id: producto.id, activo: true, stock: { gte: 1 } },
        data: { stock: { decrement: 1 } },
      });

      if (decremento.count !== 1) {
        throw new Error(`Stock insuficiente para crear ${pedido.numeroOrden}`);
      }

      await tx.orden.create({
        data: {
          numeroOrden: pedido.numeroOrden,
          clienteId: pedido.clienteId,
          nombreCliente: pedido.nombreCliente,
          telefonoCliente: '5550000000',
          direccionEnvio: 'Dirección de demostración',
          referenciaEnvio: 'Pedido de prueba',
          origen: pedido.origen,
          estado: pedido.estado,
          total: producto.precioVenta,
          creadoEn: new Date(Date.now() - pedido.horasAtras * 60 * 60 * 1000),
          items: {
            create: [
              {
                productoId: producto.id,
                cantidad: 1,
                precioUnitario: producto.precioVenta,
                costoUnitario: producto.costoCompra,
                subtotal: producto.precioVenta,
              },
            ],
          },
        },
      });
    });
  }

  console.log('Seed completado:', {
    admin: admin.email,
    cajero: cajero.email,
    cliente: cliente.email,
  });
}

main().catch((e) => {
  console.error('Error en seed:', e);
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});