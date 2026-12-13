import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam } from '@nestjs/swagger';
import { EstadoOrden, OrigenOrden, Rol } from '../../generated/prisma/client';
import { AdminGuard } from '../auth/guards/admin.guard';
import { CajeroGuard } from '../auth/guards/cajero.guard';
import { OrdersService } from './orders.service';

type DatosCambioEstado = {
  estado: EstadoOrden;
};

type DatosPedidoRedes = {
  nombreCliente: string;
  telefonoCliente: string;
  direccionEnvio: string;
  referenciaEnvio?: string;
  items: { productoId: string; cantidad: number }[];
};

type SolicitudConUsuario = {
  user: { rol: Rol };
};

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @UseGuards(AuthGuard('jwt'), AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar pedidos',
    description: 'Devuelve los pedidos disponibles para el personal autorizado.',
  })
  @Get()
  listarPedidos() {
    return this.ordersService.listarPedidos();
  }

  @UseGuards(AuthGuard('jwt'), AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar pedidos web',
    description: 'Permite a administración y caja consultar pedidos del carrito web.',
  })
  @Get('web')
  listarPedidosWeb() {
    return this.ordersService.listarPedidos(OrigenOrden.WEB);
  }

  @UseGuards(AuthGuard('jwt'), CajeroGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crear pedido de redes sociales',
    description: 'Registra un pedido recibido por redes con datos del cliente y sus productos.',
  })
  @Post('social')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        nombreCliente: { type: 'string' },
        telefonoCliente: { type: 'string' },
        direccionEnvio: { type: 'string' },
        referenciaEnvio: { type: 'string' },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              productoId: { type: 'string', format: 'uuid' },
              cantidad: { type: 'integer', example: 1 },
            },
            required: ['productoId', 'cantidad'],
          },
        },
      },
      required: ['nombreCliente', 'telefonoCliente', 'direccionEnvio', 'items'],
    },
  })
  crearPedidoRedes(@Body() datos: DatosPedidoRedes) {
    return this.ordersService.crearPedidoRedes(datos);
  }

  @UseGuards(AuthGuard('jwt'), CajeroGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Actualizar estado del pedido',
    description: 'Cambia el estado de un pedido existente.',
  })
  @Patch(':id/status')
  @ApiParam({ name: 'id', type: String })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        estado: { type: 'string', enum: Object.values(EstadoOrden) },
      },
      required: ['estado'],
    },
  })
  cambiarEstado(
    @Param('id') id: string,
    @Body() datos: DatosCambioEstado,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    return this.ordersService.cambiarEstado(
      id,
      datos.estado,
      solicitud.user.rol,
    );
  }
}
