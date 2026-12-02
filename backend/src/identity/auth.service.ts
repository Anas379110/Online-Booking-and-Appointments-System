import {ConflictException, Injectable, UnauthorizedException} from '@nestjs/common';
import {JwtService} from '@nestjs/jwt';
import {Prisma, Role, User} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import {PrismaService} from '../prisma/prisma.service';
import {LoginDto} from './dto';

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

const toPublic = (user: User): PublicUser => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
});

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(email: string, password: string, name: string): Promise<{token: string; user: PublicUser}> {
    const passwordHash = await bcrypt.hash(password, 10);
    let user: User;
    try {
      user = await this.prisma.user.create({
        data: {email: email.toLowerCase(), passwordHash, name, role: Role.CUSTOMER},
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('email already registered');
      }
      throw error;
    }
    await this.prisma.auditLog.create({
      data: {actorId: user.id, action: 'auth.register', entity: 'user', entityId: user.id},
    });
    return {token: await this.sign(user), user: toPublic(user)};
  }

  async login(dto: LoginDto): Promise<{token: string; user: PublicUser}> {
    const user = await this.prisma.user.findUnique({where: {email: dto.email.toLowerCase()}});
    // One message for unknown email and wrong password: no account enumeration.
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('invalid email or password');
    }
    await this.prisma.auditLog.create({
      data: {actorId: user.id, action: 'auth.login', entity: 'user', entityId: user.id},
    });
    return {token: await this.sign(user), user: toPublic(user)};
  }

  async me(userId: string): Promise<PublicUser> {
    const user = await this.prisma.user.findUniqueOrThrow({where: {id: userId}});
    return toPublic(user);
  }

  private sign(user: User): Promise<string> {
    return this.jwt.signAsync({sub: user.id, email: user.email, role: user.role});
  }
}
