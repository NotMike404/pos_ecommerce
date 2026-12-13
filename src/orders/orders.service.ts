import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EstadoOrden, OrigenOrden, Rol } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { randomUUID } from 'node:crypto';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async listarPedidos(origen?: OrigenOrden) {
    return this.prisma.orden.findMany({
      where: origen ? { origen } : undefined,
      orderBy: { creadoEn: 'asc' },
      include: {
        items: {
          include: {
            producto: {
              select: {
                id: true,
                nombre: true,
                codigoSku: true,
              },
            },
          },
        },
      },
    });
  }

  async cambiarEstado(ordenId: string, nuevoEstado: EstadoOrden, rol: Rol) {
    return this.prisma.$transaction(async (tx) => {
      const orden = await tx.orden.findUnique({
        where: { id: ordenId },
        include: { items: true },
      });

      if (!orden) {
        throw new NotFoundException('No se encontró el pedido.');
      }

      if (
        (rol === Rol.CAJERO && orden.origen !== OrigenOrden.WEB) ||
        (rol === Rol.ADMIN && orden.origen !== OrigenOrden.REDES_SOCIALES)
      ) {
        throw new NotFoundException('No se encontrÃ³ un pedido de tu Ã¡rea.');
      }

      const transiciones: Record<EstadoOrden, EstadoOrden[]> = {
        [EstadoOrden.PENDIENTE]: [EstadoOrden.PAGADO, EstadoOrden.CANCELADO],
        [EstadoOrden.PAGADO]: [EstadoOrden.EN_CAMINO, EstadoOrden.CANCELADO],
        [EstadoOrden.EN_CAMINO]: [EstadoOrden.ENTREGADO],
        [EstadoOrden.ENTREGADO]: [],
        [EstadoOrden.CANCELADO]: [],
      };

      if (!transiciones[orden.estado].includes(nuevoEstado)) {
        throw new BadRequestException('Esa transición de estado no está permitida.');
      }

      const actualizacion = await tx.orden.updateMany({
        where: { id: ordenId, estado: orden.estado },
        data: { estado: nuevoEstado },
      });

      if (actualizacion.count !== 1) {
        throw new ConflictException('El estado cambió; vuelve a consultar el pedido.');
      }

      if (nuevoEstado === EstadoOrden.CANCELADO) {
        for (const item of orden.items) {
          await tx.producto.update({
            where: { id: item.productoId },
            data: { stock: { increment: item.cantidad } },
          });
        }
      }

      return tx.orden.findUnique({
        where: { id: ordenId },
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

  async crearPedidoRedes(datos: {
    nombreCliente: string;
    telefonoCliente: string;
    direccionEnvio: string;
    referenciaEnvio?: string;
    items: { productoId: string; cantidad: number }[];
  }) {
    return this.prisma.$transaction(async (tx) => {
      if (datos.items.length === 0) {
        throw new BadRequestException('El pedido debe incluir productos.');
      }

      if (
        datos.items.some(
          (item) => !Number.isInteger(item.cantidad) || item.cantidad <= 0,
        )
      ) {
        throw new BadRequestException('Cada cantidad debe ser un entero mayor que cero.');
      }

      const ids = datos.items.map((item) => item.productoId);

      if (new Set(ids).size !== ids.length) {
        throw new BadRequestException('No repitas productos en el pedido.');
      }

      const productos = await tx.producto.findMany({
        where: { id: { in: ids }, activo: true },
      });

      if (productos.length !== ids.length) {
        throw new NotFoundException('No se encontró uno o más productos activos.');
      }

      for (const item of datos.items) {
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
          numeroOrden: `REDES-${randomUUID()}`,
          nombreCliente: datos.nombreCliente,
          telefonoCliente: datos.telefonoCliente,
          direccionEnvio: datos.direccionEnvio,
          referenciaEnvio: datos.referenciaEnvio,
          origen: 'REDES_SOCIALES',
          estado: 'PENDIENTE',
          total: 0,
        },
      });

      await tx.detalleOrden.createMany({
        data: datos.items.map((item) => {
          const producto = productos.find((p) => p.id === item.productoId);

          if (!producto) {
            throw new NotFoundException('No se encontró un producto del pedido.');
          }

          return {
            ordenId: orden.id,
            productoId: item.productoId,
            cantidad: item.cantidad,
            precioUnitario: producto.precioVenta,
            costoUnitario: producto.costoCompra,
            subtotal: producto.precioVenta.mul(item.cantidad),
          };
        }),
      });

      const suma = await tx.detalleOrden.aggregate({
        where: { ordenId: orden.id },
        _sum: { subtotal: true },
      });

      return tx.orden.update({
        where: { id: orden.id },
        data: { total: suma._sum.subtotal ?? 0 },
        include: { items: true },
      });
    });
  }
}
