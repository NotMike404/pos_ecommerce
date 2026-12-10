import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiBody, ApiParam } from '@nestjs/swagger';
import { EstadoOrden } from '../../generated/prisma/client';
import { OperadorGuard } from '../auth/guards/operador.guard';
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

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @UseGuards(AuthGuard('jwt'), OperadorGuard)
  @ApiBearerAuth()
  @Get()
  listarPedidos() {
    return this.ordersService.listarPedidos();
  }

  @UseGuards(AuthGuard('jwt'), OperadorGuard)
  @ApiBearerAuth()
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

  @UseGuards(AuthGuard('jwt'), OperadorGuard)
  @ApiBearerAuth()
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
  ) {
    return this.ordersService.cambiarEstado(id, datos.estado);
  }
}
