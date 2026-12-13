import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { MetodoPago, Rol } from '../../generated/prisma/client';
import { CajeroGuard } from '../auth/guards/cajero.guard';
import { PosService } from './pos.service';

type SolicitudConUsuario = {
  user: { id: string; rol: Rol };
};

type DatosAperturaCaja = {
  montoInicial: number;
};

type DatosCierreCaja = {
  efectivoReportado: number;
};

type DatosNuevaVenta = {
  cajaId: string;
};

type DatosProductoVenta = {
  productoId: string;
  cantidad: number;
};

type DatosPagoVenta = {
  metodoPago: MetodoPago;
};

@Controller('pos')
export class PosController {
  constructor(private readonly posService: PosService) {}

  @UseGuards(AuthGuard('jwt'), CajeroGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Abrir caja',
    description: 'Abre una caja con el monto inicial indicado para el cajero autenticado.',
  })
  @Post('cajas')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        montoInicial: { type: 'number', example: 0 },
      },
      required: ['montoInicial'],
    },
  })
  abrirCaja(
    @Body() datos: DatosAperturaCaja,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    return this.posService.abrirCaja(
      solicitud.user.id,
      datos.montoInicial,
    );
  }

  @UseGuards(AuthGuard('jwt'), CajeroGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cerrar caja',
    description: 'Cierra una caja y calcula el efectivo esperado y la diferencia.',
  })
  @Patch('cajas/:cajaId/cerrar')
  @ApiParam({ name: 'cajaId', type: String })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        efectivoReportado: {
          type: 'number',
          example: 500,
          description: 'Efectivo contado físicamente al cerrar la caja.',
        },
      },
      required: ['efectivoReportado'],
    },
  })
  cerrarCaja(
    @Param('cajaId') cajaId: string,
    @Body() datos: DatosCierreCaja,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    return this.posService.cerrarCaja(
      cajaId,
      solicitud.user.id,
      solicitud.user.rol,
      datos.efectivoReportado,
    );
  }

  @UseGuards(AuthGuard('jwt'), CajeroGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crear venta POS',
    description: 'Inicia una venta asociada a una caja abierta del cajero.',
  })
  @Post('ventas')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        cajaId: {
          type: 'string',
          example: 'ebe3a38c-ca8d-4e7f-a0c5-e5aa14ee86fd',
          description: 'En cajaId, pega el id principal devuelto por POST /pos/cajas.',
        },
      },
      required: ['cajaId'],
    },
  })
  nuevaVenta(
    @Body() datos: DatosNuevaVenta,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    return this.posService.crearVenta(
      solicitud.user.id,
      datos.cajaId,
    );
  }

  @UseGuards(AuthGuard('jwt'), CajeroGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Agregar producto a una venta',
    description: 'Agrega un producto y cantidad a una venta POS abierta.',
  })
  @Post('ventas/:ventaPosId/items')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        productoId: { type: 'string', format: 'uuid' },
        cantidad: { type: 'integer', example: 2 },
      },
      required: ['productoId', 'cantidad'],
    },
  })
  @ApiParam({
    name: 'ventaPosId',
    type: String,
    description: 'Pega el id principal devuelto por POST /pos/ventas.',
  })
  agregarProducto(
    @Param('ventaPosId') ventaPosId: string,
    @Body() datos: DatosProductoVenta,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    return this.posService.agregarProductoAVenta(
      solicitud.user.id,
      ventaPosId,
      datos.productoId,
      datos.cantidad,
    );
  }

  @UseGuards(AuthGuard('jwt'), CajeroGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cobrar venta POS',
    description: 'Completa el cobro de una venta usando el método de pago indicado.',
  })
  @Post('ventas/:ventaPosId/pagar')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        metodoPago: {
          type: 'string',
          enum: Object.values(MetodoPago),
          example: MetodoPago.EFECTIVO,
        },
      },
      required: ['metodoPago'],
    },
  })
  procesarPago(
    @Param('ventaPosId') ventaPosId: string,
    @Body() datos: DatosPagoVenta,
    @Req() solicitud: SolicitudConUsuario,
  ) {
    return this.posService.procesarPago(
      solicitud.user.id,
      ventaPosId,
      datos.metodoPago,
    );
  }

  @UseGuards(AuthGuard('jwt'), CajeroGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar ventas por fecha',
    description: 'Devuelve las ventas POS registradas en la fecha indicada.',
  })
  @ApiQuery({
    name: 'fecha',
    required: true,
    type: String,
    example: '2026-12-09',
  })
  @Get('ventas')
  listarVentasDelDia(@Query('fecha') fecha: string) {
    return this.posService.listarVentasDelDia(fecha);
  }
}
