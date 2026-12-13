import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { EstadoOrden, OrigenOrden } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const MOCKPAY_API = 'https://api-mock-payment.funvaltech.cloud/api/v1';

type NotificacionMockPay = {
  event: 'payment.succeeded' | 'payment.failed';
  id: string;
  amount: number;
  currency: string;
  status: 'SUCCEEDED' | 'FAILED';
  failure_reason: string | null;
  metadata: { order_id: string };
  created_at: string;
};

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async crearIntencion(orderId: string, customerId: string) {
    const order = await this.prisma.orden.findFirst({
      where: {
        id: orderId,
        clienteId: customerId,
        origen: OrigenOrden.WEB,
        estado: EstadoOrden.PENDIENTE,
      },
    });

    if (!order) {
      throw new NotFoundException('No se encontró un pedido web pendiente propio.');
    }

    const secretKey = process.env.MOCKPAY_SECRET_KEY;
    if (!secretKey) {
      throw new InternalServerErrorException('Falta configurar MOCKPAY_SECRET_KEY.');
    }

    let response: Response;
    try {
      response = await fetch(`${MOCKPAY_API}/payments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Number(order.total),
          currency: 'MXN',
          metadata: { order_id: order.id },
        }),
      });
    } catch {
      throw new ServiceUnavailableException('No se pudo conectar con MockPay.');
    }

    const result = (await response.json().catch(() => null)) as
      | { id_transaccion?: string; checkout_url?: string }
      | null;

    if (!response.ok || !result?.id_transaccion || !result.checkout_url) {
      throw new BadRequestException('MockPay no pudo crear la intención de pago.');
    }

    return {
      id_transaccion: result.id_transaccion,
      checkout_url: result.checkout_url,
    };
  }

  async recibirWebhook(data: NotificacionMockPay) {
    if (
      !data?.id ||
      !data.metadata?.order_id ||
      !Number.isFinite(data.amount) ||
      !data.created_at ||
      Number.isNaN(Date.parse(data.created_at)) ||
      !['payment.succeeded', 'payment.failed'].includes(data.event) ||
      !['SUCCEEDED', 'FAILED'].includes(data.status)
    ) {
      throw new BadRequestException('Notificación de MockPay inválida.');
    }

    const order = await this.prisma.orden.findUnique({
      where: { id: data.metadata.order_id },
    });

    if (!order || order.origen !== OrigenOrden.WEB) {
      throw new NotFoundException('No se encontró el pedido web.');
    }

    if (Number(order.total) !== data.amount || data.currency !== 'MXN') {
      throw new BadRequestException('El monto o la moneda no coinciden con el pedido.');
    }

    if (data.event === 'payment.succeeded' && data.status === 'SUCCEEDED') {
      if (order.estado === EstadoOrden.PAGADO) return { recibido: true };
      if (order.estado !== EstadoOrden.PENDIENTE) {
        throw new BadRequestException('El pedido ya no está pendiente.');
      }

      await this.prisma.orden.update({
        where: { id: order.id },
        data: { estado: EstadoOrden.PAGADO },
      });
    } else if (data.event !== 'payment.failed' || data.status !== 'FAILED') {
      throw new BadRequestException('El evento y estado de MockPay no coinciden.');
    }

    return { recibido: true };
  }
}
