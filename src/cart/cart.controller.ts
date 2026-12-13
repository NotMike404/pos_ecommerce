import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiBody, ApiOperation } from '@nestjs/swagger';
import { ClienteGuard } from '../auth/guards/cliente.guard';
import { CartService } from './cart.service';

type SolicitudConUsuario = {
  user: { id: string };
};

type DatosProductoCarrito = {
  productoId: string;
  cantidad: number;
};

type DatosConfirmarPedido = {
  nombreCliente: string;
  telefonoCliente: string;
  direccionEnvio: string;
  referenciaEnvio?: string;
};

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @UseGuards(AuthGuard('jwt'), ClienteGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Consultar mi carrito',
    description: 'Devuelve los productos y cantidades del carrito del cliente autenticado.',
  })
  @Get()
  obtenerCarrito(@Req() solicitud: SolicitudConUsuario) {
    return this.cartService.obtenerCarrito(solicitud.user.id);
  }

  @UseGuards(AuthGuard('jwt'), ClienteGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Agregar producto al carrito',
    description: 'Agrega una cantidad de un producto activo al carrito del cliente.',
  })
  @Post('items')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        productoId: { type: 'string', format: 'uuid' },
        cantidad: { type: 'integer', example: 1 },
      },
      required: ['productoId', 'cantidad'],
    },
  })
  agregarProducto(
    @Body() datos: DatosProductoCarrito,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    return this.cartService.agregarProducto(
      solicitud.user.id,
      datos.productoId,
      datos.cantidad,
    );
  }

  @UseGuards(AuthGuard('jwt'), ClienteGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Confirmar pedido desde el carrito',
    description: 'Crea una orden con los productos del carrito y los datos de envío.',
  })
  @Post('checkout')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        nombreCliente: { type: 'string', example: 'Ana Cliente' },
        telefonoCliente: { type: 'string', example: '5551234567' },
        direccionEnvio: { type: 'string', example: 'Calle Reforma 123' },
        referenciaEnvio: { type: 'string', example: 'Casa azul, frente al parque' },
      },
      required: ['nombreCliente', 'telefonoCliente', 'direccionEnvio'],
    },
  })
  confirmarPedido(
    @Body() datos: DatosConfirmarPedido,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    return this.cartService.confirmarPedido(solicitud.user.id, datos);
  }
}
