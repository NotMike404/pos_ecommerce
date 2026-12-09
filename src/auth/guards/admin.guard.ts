import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Rol } from '../../../generated/prisma/client';

interface RequestWithUser {
  user?: {
    rol?: Rol;
  };
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
      const contextoHttp = context.switchToHttp();
      const solicitud = contextoHttp.getRequest<RequestWithUser>();
      const usuario = solicitud.user;
    
    if (!usuario) {
      return false;
    }
    
    if (usuario.rol !== Rol.ADMIN) {
      return false;
    }
    
    return true;
  }
}