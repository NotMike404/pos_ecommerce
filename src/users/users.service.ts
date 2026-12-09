import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Rol } from '../../generated/prisma/client';

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) {}
                async buscarPorEmail(email: string) {
          return this.prisma.usuario.findUnique({
            where: { email },
          });
        }
        
        async crearCliente(nombre: string, email: string, passwordHash: string) {
          return this.prisma.usuario.create({
            data: {
              nombre,
              email,
              password: passwordHash,
              rol: Rol.CLIENTE,
              activo: true,
            },
            select: {
              id: true,
              nombre: true,
              email: true,
              rol: true,
              activo: true,
            },
          });
        }
        
        async crearCuentaInterna(
          nombre: string,
          email: string,
          passwordHash: string,
          rol: 'ADMIN' | 'CAJERO',
        ) {
          return this.prisma.usuario.create({
            data: {
              nombre,
              email,
              password: passwordHash,
              rol,
              activo: true,
            },
            select: {
              id: true,
              nombre: true,
              email: true,
              rol: true,
              activo: true,
            },
          });
        }
}