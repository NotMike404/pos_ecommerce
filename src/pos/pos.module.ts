import { Module } from '@nestjs/common';
import { PosController } from './pos.controller';
import { PosService } from './pos.service';
import { PrismaModule } from '../prisma/prisma.module';
import { CajeroGuard } from '../auth/guards/cajero.guard';
import { OperadorGuard } from '../auth/guards/operador.guard';

@Module({
  imports: [PrismaModule],
  controllers: [PosController],
  providers: [PosService, CajeroGuard, OperadorGuard]
})
export class PosModule {}
