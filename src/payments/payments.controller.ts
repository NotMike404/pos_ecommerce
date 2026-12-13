import {
  Controller,
  Param,
  Post,
  Req,
  UseGuards,
  Body,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ClienteGuard } from '../auth/guards/cliente.guard';
import { PaymentsService } from './payments.service';

type AuthenticatedRequest = { user: { id: string } };

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @UseGuards(AuthGuard('jwt'), ClienteGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear intención de pago para mi pedido web' })
  @Post('orders/:orderId/intent')
  crearIntencion(
    @Param('orderId') orderId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.paymentsService.crearIntencion(orderId, request.user.id);
  }

  @ApiOperation({ summary: 'Recibir notificación de pago de MockPay' })
  @Post('mockpay/webhook')
  recibirWebhook(@Body() payload: Parameters<PaymentsService['recibirWebhook']>[0]) {
    return this.paymentsService.recibirWebhook(payload);
  }
}
