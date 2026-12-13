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
import { ApiBearerAuth, ApiBody, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AdminGuard } from '../auth/guards/admin.guard';
import { ProductsService, type NuevoProducto } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @ApiOperation({
    summary: 'Listar categorías',
    description: 'Devuelve las categorías disponibles para consultar y filtrar productos.',
  })
  @Get('categories')
  listarCategorias() {
    return this.productsService.listarCategorias();
  }

  @ApiQuery({
    name: 'categoriaId',
    required: false,
    type: String,
    description: 'Filtra los productos por el ID de las categorías',
  })
  @ApiOperation({
    summary: 'Listar productos',
    description: 'Devuelve el catálogo de productos y permite filtrar por categoría.',
  })
  @Get()
  listarProductos(@Query('categoriaId') categoriaId?: string) {
    return this.productsService.listarProductos(categoriaId);
  }

  @ApiOperation({
    summary: 'Consultar un producto',
    description: 'Devuelve los datos del producto identificado por su ID.',
  })
  @Get(':id')
    obtenerProducto(@Param('id') id: string) {
    return this.productsService.obtenerProductoPorId(id);
  }
  
    @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crear producto',
    description: 'Registra un producto nuevo. Requiere autenticación de administrador.',
  })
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
  @ApiOperation({
    summary: 'Actualizar producto',
    description: 'Actualiza los datos del producto indicado. Requiere administrador.',
  })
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
  @ApiOperation({
    summary: 'Desactivar producto',
    description: 'Desactiva el producto indicado sin borrarlo físicamente. Requiere administrador.',
  })
  @UseGuards(AuthGuard('jwt'), AdminGuard)
  @Delete(':id')
  desactivarProducto(@Param('id') id: string) {
    return this.productsService.desactivarProducto(id);
  }
}
