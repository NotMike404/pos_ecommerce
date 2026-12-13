import { Controller, Get } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({
    summary: 'Comprobar que la API responde',
    description: 'Ruta básica de bienvenida y comprobación del servicio.',
  })
  getHello(): string {
    return this.appService.getHello();
  }
}
