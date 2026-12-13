import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

 export type NuevoProducto = {
  categoriaId: string;
  codigoSku: string;
  nombre: string;
  descripcion?: string;
  costoCompra: number;
  precioVenta: number;
  stock: number;
 };

 export type DatosActualizacionProducto = NuevoProducto & {
  activo?: boolean;
};

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  listarCategorias() {
    return this.prisma.categoria.findMany({
      select: {
        id: true,
        nombre: true,
        descripcion: true,
      },
      orderBy: { nombre: 'asc' },
    });
  }

  async listarProductos(categoriaId?: string) {
    const filtro = categoriaId
      ? { activo: true, categoriaId, stock: { gt: 0 } }
      : { activo: true, stock: { gt: 0 } };

    return this.prisma.producto.findMany({
      where: filtro,
      select: {
        id: true,
        codigoSku: true,
        nombre: true,
        descripcion: true,
        precioVenta: true,
        stock: true,
        categoria: {
          select: {
            id: true,
            nombre: true,
          },
        },
      },
    });
  }

    async obtenerProductoPorId(id: string) {
    return this.prisma.producto.findFirst({
      where: { id, activo: true },
      select: {
        id: true,
        codigoSku: true,
        nombre: true,
        descripcion: true,
        precioVenta: true,
        stock: true,
        categoria: {
          select: {
            id: true,
            nombre: true,
          },
        },
      },
    });
  }

async crearProducto(datos: NuevoProducto) {
  return this.prisma.producto.create({
    data: {
      codigoSku: datos.codigoSku,
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      costoCompra: datos.costoCompra,
      precioVenta: datos.precioVenta,
      stock: datos.stock,
      categoria: {
        connect: { id: datos.categoriaId },
      },
    },
  });
}

async actualizarProducto(id: string, datos: DatosActualizacionProducto) {
  return this.prisma.producto.update({
    where: { id },
    data: {
      codigoSku: datos.codigoSku,
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      costoCompra: datos.costoCompra,
      precioVenta: datos.precioVenta,
      stock: datos.stock,
      activo: datos.activo,
      categoria: {
        connect: { id: datos.categoriaId },
      },
    },
  });
}

async desactivarProducto(id: string) {
  return this.prisma.producto.update({
    where: { id },
    data: { activo: false },
    select: {
      id: true,
      nombre: true,
      activo: true,
    },
  });
}
}
