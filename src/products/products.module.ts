import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AdminGuard } from '../auth/guards/admin.guard';

@Module({
  providers: [ProductsService, AdminGuard],
  controllers: [ProductsController],
  imports: [PrismaModule]
})
export class ProductsModule {}
