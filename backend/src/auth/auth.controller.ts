import { Body, Controller, Get, HttpCode, Patch, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import {
  clearSessionCookie,
  CurrentUser,
  Public,
  setSessionCookie,
} from '../common/session';
import type { SessionUser } from '../common/session';
import { ActiveRoleDto, LoginDto, RegisterDto } from './auth.dto';
import { AuthService } from './auth.service';

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // 201 : compte créé ET connecté (le cookie est posé).
  @Public()
  @Post('auth/register')
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const { user, token } = await this.auth.register(dto);
    setSessionCookie(res, token);
    return user;
  }

  @Public()
  @Post('auth/login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const { user, token } = await this.auth.login(dto);
    setSessionCookie(res, token);
    return user;
  }

  @Post('auth/logout')
  @HttpCode(204)
  async logout(@CurrentUser() user: SessionUser, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(user);
    clearSessionCookie(res);
  }

  @Patch('auth/active-role')
  setActiveRole(@CurrentUser() user: SessionUser, @Body() dto: ActiveRoleDto) {
    return this.auth.setActiveRole(user, dto.activeRole);
  }

  @Get('me')
  me(@CurrentUser() user: SessionUser) {
    return this.auth.me(user);
  }
}
