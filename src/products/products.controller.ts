import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
  Put,
  Delete,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiBody, ApiQuery } from '@nestjs/swagger';
import { AdminGuard } from '../auth/guards/admin.guard';
import { ProductsService, type NuevoProducto } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @ApiQuery({
    name: 'categoriaId',
    required: false,
    type: String,
    description: 'Filtra los productos por el ID de las categorías',
  })
  @Get()
  listarProductos(@Query('categoriaId') categoriaId?: string) {
    return this.productsService.listarProductos(categoriaId);
  }

  @Get(':id')
    obtenerProducto(@Param('id') id: string) {
    return this.productsService.obtenerProductoPorId(id);
  }
  
    @ApiBearerAuth()
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        categoriaId: { type: 'string' },
        codigoSku: { type: 'string', example: 'ROPA-003' },
        nombre: { type: 'string', example: 'Playera azul' },
        descripcion: { type: 'string', example: 'Talla M' },
        costoCompra: { type: 'number', example: 100 },
        precioVenta: { type: 'number', example: 220 },
        stock: { type: 'integer', example: 10 },
      },
      required: [
        'categoriaId',
        'codigoSku',
        'nombre',
        'costoCompra',
        'precioVenta',
        'stock',
      ],
    },
  })

  @UseGuards(AuthGuard('jwt'), AdminGuard)
  @Post()
  crearProducto(@Body() datos: NuevoProducto) {
    return this.productsService.crearProducto(datos);
  }

    @ApiBearerAuth()
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        categoriaId: { type: 'string' },
        codigoSku: { type: 'string', example: 'ROPA-003' },
        nombre: { type: 'string', example: 'Playera azul' },
        descripcion: { type: 'string', example: 'Talla M' },
        costoCompra: { type: 'number', example: 100 },
        precioVenta: { type: 'number', example: 220 },
        stock: { type: 'integer', example: 10 },
      },
      required: [
        'categoriaId',
        'codigoSku',
        'nombre',
        'costoCompra',
        'precioVenta',
        'stock',
      ],
    },
  })
  @UseGuards(AuthGuard('jwt'), AdminGuard)
  @Put(':id')
  actualizarProducto(
    @Param('id') id: string,
    @Body() datos: NuevoProducto,
  ) {
    return this.productsService.actualizarProducto(id, datos);
  }

    @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), AdminGuard)
  @Delete(':id')
  desactivarProducto(@Param('id') id: string) {
    return this.productsService.desactivarProducto(id);
  }
}