import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomUUID } from 'node:crypto';
import { MetodoPago, Prisma, Rol } from '../../generated/prisma/client';

@Injectable()
export class PosService {
  constructor(private readonly prisma: PrismaService) {}

  async abrirCaja(abiertaPorId: string, montoInicial: number) {
    if (!Number.isFinite(montoInicial) || montoInicial < 0) {
      throw new BadRequestException(
        'El monto inicial debe ser un número válido y no negativo.',
      );
    }

    return this.prisma.caja.create({
      data: {
        abiertaPorId,
        montoInicial,
      },
    });
  }

  async cerrarCaja(
    cajaId: string,
    usuarioId: string,
    rol: Rol,
    efectivoReportado: number,
  ) {
    if (!Number.isFinite(efectivoReportado) || efectivoReportado < 0) {
      throw new BadRequestException(
        'El efectivo reportado debe ser un número válido y no negativo.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const caja = await tx.caja.findFirst({
        where: { id: cajaId, estado: 'ABIERTA' },
      });

      if (!caja) {
        throw new NotFoundException('No se encontró una caja abierta.');
      }

      if (rol === Rol.CAJERO && caja.abiertaPorId !== usuarioId) {
        throw new ForbiddenException('Solo puedes cerrar tu propia caja.');
      }

      const fechaCierre = new Date();
      const ventasEnEfectivo = await tx.ventaPos.aggregate({
        where: {
          cajaId,
          estado: 'COMPLETADA',
          metodoPago: MetodoPago.EFECTIVO,
          creadoEn: {
            gte: caja.fechaApertura,
            lte: fechaCierre,
          },
        },
        _sum: { total: true },
      });

      const efectivoEsperado = caja.montoInicial.add(
        ventasEnEfectivo._sum.total ?? 0,
      );
      const diferencia = new Prisma.Decimal(efectivoReportado).minus(
        efectivoEsperado,
      );
      const resultado = await tx.caja.updateMany({
        where: { id: cajaId, estado: 'ABIERTA' },
        data: {
          estado: 'CERRADA',
          fechaCierre,
          efectivoReportado,
          efectivoEsperado,
          diferencia,
        },
      });

      if (resultado.count !== 1) {
        throw new ConflictException('La caja ya fue cerrada; vuelve a consultarla.');
      }

      return tx.caja.findUnique({ where: { id: cajaId } });
    });
  }

  async crearVenta(cajeroId: string, cajaId: string) {
    const caja = await this.prisma.caja.findFirst({
      where: {
        id: cajaId,
        abiertaPorId: cajeroId,
        estado: 'ABIERTA',
      },
    });

    if (!caja) {
      throw new BadRequestException(
        'La caja no existe, no está abierta o no pertenece al cajero.',
      );
    }

    return this.prisma.ventaPos.create({
      data: {
        numeroVenta: `POS-${randomUUID()}`,
        cajaId,
        cajeroId,
      },
    });
  }

  async agregarProductoAVenta(
    cajeroId: string,
    ventaPosId: string,
    productoId: string,
    cantidad: number,
  ) {
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new BadRequestException('La cantidad debe ser un entero mayor que cero.');
    }

    return this.prisma.$transaction(async (tx) => {
      const venta = await tx.ventaPos.findFirst({
        where: { id: ventaPosId, cajeroId, estado: 'ABIERTA' },
      });

      if (!venta) {
        throw new NotFoundException('No se encontró una venta abierta de este cajero.');
      }

      const producto = await tx.producto.findFirst({
        where: { id: productoId, activo: true },
      });

      if (!producto) {
        throw new NotFoundException('No se encontró el producto activo.');
      }

      const detalleExistente = await tx.detalleVentaPos.findUnique({
        where: { ventaPosId_productoId: { ventaPosId, productoId } },
      });

      const cantidadFinal = (detalleExistente?.cantidad ?? 0) + cantidad;

      if (cantidadFinal > producto.stock) {
        throw new BadRequestException('La cantidad solicitada supera el stock disponible.');
      }

      const precioUnitario = detalleExistente?.precioUnitario ?? producto.precioVenta;
      const costoUnitario = detalleExistente?.costoUnitario ?? producto.costoCompra;
      const subtotal = precioUnitario.mul(cantidadFinal);

      if (detalleExistente) {
        await tx.detalleVentaPos.update({
          where: { id: detalleExistente.id },
          data: { cantidad: cantidadFinal, subtotal },
        });
      } else {
        await tx.detalleVentaPos.create({
          data: {
            ventaPosId,
            productoId,
            cantidad,
            precioUnitario,
            costoUnitario,
            subtotal,
          },
        });
      }

      const suma = await tx.detalleVentaPos.aggregate({
        where: { ventaPosId },
        _sum: { subtotal: true },
      });

      return tx.ventaPos.update({
        where: { id: ventaPosId },
        data: { total: suma._sum.subtotal ?? 0 },
        include: { items: true },
      });
    });
  }

  async procesarPago(
    cajeroId: string,
    ventaPosId: string,
    metodoPago: MetodoPago,
  ) {
    if (!Object.values(MetodoPago).includes(metodoPago)) {
      throw new BadRequestException('El método de pago no es válido.');
    }

    return this.prisma.$transaction(async (tx) => {
      const venta = await tx.ventaPos.findFirst({
        where: {
          id: ventaPosId,
          cajeroId,
          estado: 'ABIERTA',
          caja: { is: { estado: 'ABIERTA' } },
        },
        include: { items: true },
      });

      if (!venta) {
        throw new NotFoundException('No se encontró una venta abierta de este cajero.');
      }

      if (venta.items.length === 0) {
        throw new BadRequestException('No se puede cobrar una venta sin productos.');
      }

      for (const item of venta.items) {
        const resultado = await tx.producto.updateMany({
          where: {
            id: item.productoId,
            activo: true,
            stock: { gte: item.cantidad },
          },
          data: {
            stock: { decrement: item.cantidad },
          },
        });

        if (resultado.count !== 1) {
          throw new BadRequestException(
            `No hay stock suficiente o el producto está inactivo: ${item.productoId}`,
          );
        }
      }

      return tx.ventaPos.update({
        where: { id: ventaPosId },
        data: { metodoPago, estado: 'COMPLETADA' },
        include: { items: true },
      });
    });
  }

  async listarVentasDelDia(fecha: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      throw new BadRequestException('La fecha debe tener formato YYYY-MM-DD.');
    }

    const [anio, mes, dia] = fecha.split('-').map(Number);
    const inicio = new Date(anio, mes - 1, dia);

    if (
      inicio.getFullYear() !== anio ||
      inicio.getMonth() !== mes - 1 ||
      inicio.getDate() !== dia
    ) {
      throw new BadRequestException('La fecha no existe en el calendario.');
    }

    const fin = new Date(anio, mes - 1, dia + 1);

    return this.prisma.ventaPos.findMany({
      where: {
        estado: 'COMPLETADA',
        creadoEn: { gte: inicio, lt: fin },
      },
      orderBy: { creadoEn: 'asc' },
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
  }
}
