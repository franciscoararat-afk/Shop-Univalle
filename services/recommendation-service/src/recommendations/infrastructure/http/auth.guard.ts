import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user: { sub: string };
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET debe configurarse');
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) throw new UnauthorizedException('Se requiere una sesión válida');
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: unknown; exp?: unknown }>(
        authorization.slice(7), { secret, algorithms: ['HS256'] },
      );
      if (typeof payload.sub !== 'string' || !payload.sub.trim() ||
          typeof payload.exp !== 'number' || payload.exp <= Date.now() / 1000) {
        throw new UnauthorizedException('Token inválido o expirado');
      }
      request.user = { sub: payload.sub };
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
  }
}
