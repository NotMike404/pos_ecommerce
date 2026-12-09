import { Controller, Post, Req, UseGuards, Body } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AdminGuard } from './guards/admin.guard';
import { ApiBody } from '@nestjs/swagger';
import { ApiBearerAuth } from '@nestjs/swagger';

type RequestWithUser = {
  user: { id: string; email: string; rol: string };
};

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'admin@tienda.com' },
        password: { type: 'string', example: '123456' },
      },
      required: ['email', 'password'],
    },
  })
  @UseGuards(AuthGuard('local'))
  @Post('login')
  iniciarSesion(@Req() req: RequestWithUser) {
    return this.authService.iniciarSesion(req.user);
  }

    @ApiBody({
    schema: {
      type: 'object',
      properties: {
        nombre: { type: 'string', example: 'Ana Cliente' },
        email: { type: 'string', example: 'cliente@tienda.com' },
        password: { type: 'string', example: '123456' },
      },
      required: ['nombre', 'email', 'password'],
    },
  })
  @Post('register')
  registrar(@Body() body: RegistrarClienteBody) {
    return this.authService.registrarCliente(body);
  }

    @ApiBody({
    schema: {
      type: 'object',
      properties: {
        nombre: { type: 'string', example: 'Carlos Cajero' },
        email: { type: 'string', example: 'cajero@tienda.com' },
        password: { type: 'string', example: '123456' },
        rol: { type: 'string', enum: ['ADMIN', 'CAJERO'], example: 'CAJERO' },
      },
      required: ['nombre', 'email', 'password', 'rol'],
    },
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), AdminGuard)
  @Post('internal-accounts')
  registrarCuentaInterna(@Body() body: RegistrarCuentaInternaBody) {
    return this.authService.registrarCuentaInterna(body);
  }
}

type RegistrarCuentaInternaBody = {
  nombre: string;
  email: string;
  password: string;
  rol: 'ADMIN' | 'CAJERO';
};

type RegistrarClienteBody = {
  nombre: string;
  email: string;
  password: string;
};