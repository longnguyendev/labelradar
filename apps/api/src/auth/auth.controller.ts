import { Body, Controller, Get, Post, Res } from '@nestjs/common';
import { Response } from 'express';
import { CurrentUser, AuthUser } from './current-user.decorator';
import { LoginDto } from './auth.dto';
import { SESSION_COOKIE } from './jwt-auth.guard';
import { Public } from './public.decorator';
import { AuthService } from './auth.service';

const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.login(body.email, body.password);
    res.cookie(SESSION_COOKIE, result.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
      maxAge: COOKIE_MAX_AGE,
      path: '/',
    });
    return { user: result.user };
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return { user };
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return { success: true };
  }
}
