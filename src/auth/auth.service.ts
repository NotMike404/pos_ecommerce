import { Injectable, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

    async validarUsuario(email: string, password: string) {
    const usuario = await this.usersService.buscarPorEmail(email);

    if (!usuario || !usuario.activo) {
      return null;
    }

    const passwordValido = await bcrypt.compare(
      password,
      usuario.password,
    );

    if (!passwordValido) {
      return null;
    }

    return {
      id: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
    };
  }

  async iniciarSesion(usuario: { id: string; email: string; rol: string }) {
    const payload = {
      sub: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
    };
  }

  async registrarCliente(data: {
    nombre: string;
    email: string;
    password: string;
  }) {
    const existente = await this.usersService.buscarPorEmail(data.email);

    if (existente) {
      throw new ConflictException('Ese email ya está registrado');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    return this.usersService.crearCliente(
      data.nombre,
      data.email,
      passwordHash,
    );
  }
  
    async registrarCuentaInterna(data: {
    nombre: string;
    email: string;
    password: string;
    rol: 'ADMIN' | 'CAJERO';
  }) {
    const existente = await this.usersService.buscarPorEmail(data.email);

    if (existente) {
      throw new ConflictException('Ese email ya está registrado');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    return this.usersService.crearCuentaInterna(
      data.nombre,
      data.email,
      passwordHash,
      data.rol,
    );
  }
}