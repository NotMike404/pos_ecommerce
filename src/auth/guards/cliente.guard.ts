import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Rol } from '../../../generated/prisma/client';

interface RequestWithUser {
  user?: {
    rol?: Rol;
  };
}

@Injectable()
export class ClienteGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    return request.user?.rol === Rol.CLIENTE;
  }
}