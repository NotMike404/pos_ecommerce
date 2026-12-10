import { Module } from '@nestjs/common';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ClienteGuard } from '../auth/guards/cliente.guard';

@Module({
  imports: [PrismaModule],
  controllers: [CartController],
  providers: [CartService, ClienteGuard],
})
export class CartModule {}
