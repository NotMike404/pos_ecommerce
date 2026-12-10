import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomUUID } from 'node:crypto';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async obtenerCarrito(clienteId: string) {
    return this.prisma.carrito.upsert({
      where: { usuarioId: clienteId },
      create: { usuarioId: clienteId },
      update: {},
      include: {
        items: {
          include: {
            producto: {
              select: {
                id: true,
                codigoSku: true,
                nombre: true,
                precioVenta: true,
                stock: true,
              },
            },
          },
        },
      },
    });
  }

  async agregarProducto(clienteId: string, productoId: string, cantidad: number) {
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new BadRequestException('La cantidad debe ser un entero mayor que cero.');
    }

    const producto = await this.prisma.producto.findFirst({
      where: { id: productoId, activo: true },
    });

    if (!producto) {
      throw new NotFoundException('No se encontró el producto activo.');
    }

    const carrito = await this.prisma.carrito.upsert({
      where: { usuarioId: clienteId },
      create: { usuarioId: clienteId },
      update: {},
      select: { id: true },
    });

    const llave = {
      carritoId_productoId: { carritoId: carrito.id, productoId },
    };

    const existente = await this.prisma.detalleCarrito.findUnique({ where: llave });
    const cantidadFinal = (existente?.cantidad ?? 0) + cantidad;

    if (cantidadFinal > producto.stock) {
      throw new BadRequestException('La cantidad solicitada supera el stock disponible.');
    }

    return this.prisma.detalleCarrito.upsert({
      where: llave,
      create: { carritoId: carrito.id, productoId, cantidad },
      update: { cantidad: cantidadFinal },
    });
  }

  async confirmarPedido(
    clienteId: string,
    datos: {
      nombreCliente: string;
      telefonoCliente: string;
      direccionEnvio: string;
      referenciaEnvio?: string;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const carrito = await tx.carrito.findUnique({
        where: { usuarioId: clienteId },
        include: { items: { include: { producto: true } } },
      });

      if (!carrito || carrito.items.length === 0) {
        throw new BadRequestException('No se puede confirmar un carrito vacío.');
      }

      for (const item of carrito.items) {
        const resultado = await tx.producto.updateMany({
          where: {
            id: item.productoId,
            activo: true,
            stock: { gte: item.cantidad },
          },
          data: { stock: { decrement: item.cantidad } },
        });

        if (resultado.count !== 1) {
          throw new BadRequestException(
            `Stock insuficiente para el producto ${item.productoId}.`,
          );
        }
      }

      const orden = await tx.orden.create({
        data: {
          numeroOrden: `WEB-${randomUUID()}`,
          clienteId,
          nombreCliente: datos.nombreCliente,
          telefonoCliente: datos.telefonoCliente,
          direccionEnvio: datos.direccionEnvio,
          referenciaEnvio: datos.referenciaEnvio,
          origen: 'WEB',
          estado: 'PENDIENTE',
          total: 0,
        },
      });

      await tx.detalleOrden.createMany({
        data: carrito.items.map((item) => ({
          ordenId: orden.id,
          productoId: item.productoId,
          cantidad: item.cantidad,
          precioUnitario: item.producto.precioVenta,
          costoUnitario: item.producto.costoCompra,
          subtotal: item.producto.precioVenta.mul(item.cantidad),
        })),
      });

      const suma = await tx.detalleOrden.aggregate({
        where: { ordenId: orden.id },
        _sum: { subtotal: true },
      });

      await tx.detalleCarrito.deleteMany({
        where: { carritoId: carrito.id },
      });

      return tx.orden.update({
        where: { id: orden.id },
        data: { total: suma._sum.subtotal ?? 0 },
        include: {
          items: {
            include: {
              producto: {
                select: { id: true, nombre: true, codigoSku: true },
              },
            },
          },
        },
      });
    });
  }
}
