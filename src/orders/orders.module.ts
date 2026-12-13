import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AdminGuard } from '../auth/guards/admin.guard';
import { CajeroGuard } from '../auth/guards/cajero.guard';

@Module({
  imports: [PrismaModule],
  controllers: [OrdersController],
  providers: [OrdersService, AdminGuard, CajeroGuard],
})
export class OrdersModule {}
