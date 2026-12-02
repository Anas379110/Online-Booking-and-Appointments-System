import {Body, Controller, Get, HttpCode, Post} from '@nestjs/common';
import {AuthService, PublicUser} from './auth.service';
import {CurrentUser} from './current-user.decorator';
import {LoginDto, RegisterDto} from './dto';
import type {AuthUser} from './jwt-auth.guard';
import {Public} from './public.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto): Promise<{token: string; user: PublicUser}> {
    return this.auth.register(dto.email, dto.password, dto.name);
  }

  @Public()
  @HttpCode(200)
  @Post('login')
  login(@Body() dto: LoginDto): Promise<{token: string; user: PublicUser}> {
    return this.auth.login(dto);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser): Promise<PublicUser> {
    return this.auth.me(user.id);
  }
}
