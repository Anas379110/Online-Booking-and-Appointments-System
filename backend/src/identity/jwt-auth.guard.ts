import {CanActivate, ExecutionContext, Injectable, UnauthorizedException} from '@nestjs/common';
import {Reflector} from '@nestjs/core';
import {JwtService} from '@nestjs/jwt';
import {Role} from '@prisma/client';
import {IS_PUBLIC_KEY} from './public.decorator';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

interface TokenPayload {
  sub: string;
  email: string;
  role: Role;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    const request = context.switchToHttp().getRequest<{headers: Record<string, string | undefined>; user?: AuthUser}>();
    const header = request.headers['authorization'];
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('missing bearer token');
    }
    try {
      const payload = await this.jwt.verifyAsync<TokenPayload>(header.slice(7));
      request.user = {id: payload.sub, email: payload.email, role: payload.role};
      return true;
    } catch {
      throw new UnauthorizedException('invalid or expired token');
    }
  }
}
