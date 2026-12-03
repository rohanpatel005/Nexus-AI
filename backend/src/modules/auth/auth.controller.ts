import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../../database/data-source';
import { User } from '../../entities/User';
import { UserPreference } from '../../entities/UserPreference';
import { env } from '../../config/env';
import type { AuthenticatedRequest } from '../../middleware/auth.middleware';
import {
  loginUser,
  revokeRefreshToken,
  rotateRefreshToken,
  signupUser,
} from './auth.service';

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  displayName: z.string().min(2).max(120),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

function setRefreshCookie(res: Response, token: string) {
  res.cookie('nexus_refresh_token', token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });
}

export async function signupHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await signupUser({
      ...req.body,
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setRefreshCookie(res, result.refreshToken);
    res.status(201).json({
      user: result.user,
      preferences: result.preferences,
      accessToken: result.accessToken,
    });
  } catch (err) {
    next(err);
  }
}

export async function loginHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await loginUser({
      ...req.body,
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    setRefreshCookie(res, result.refreshToken);
    res.json({
      user: result.user,
      preferences: result.preferences,
      accessToken: result.accessToken,
    });
  } catch (err) {
    next(err);
  }
}

export async function refreshHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const raw = req.cookies?.nexus_refresh_token;
    if (!raw) {
      res.status(401).json({ error: 'NO_REFRESH_TOKEN', message: 'No refresh token provided' });
      return;
    }
    const result = await rotateRefreshToken(raw, req.headers['user-agent'], req.ip);
    setRefreshCookie(res, result.refreshToken);
    res.json({ accessToken: result.accessToken });
  } catch (err) {
    next(err);
  }
}

export async function logoutHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await revokeRefreshToken(req.cookies?.nexus_refresh_token);
    res.clearCookie('nexus_refresh_token', { path: '/api/auth' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function meHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user = await AppDataSource.getRepository(User).findOne({
      where: { id: req.userId },
    });
    if (!user) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'User not found' });
      return;
    }
    const preferences = await AppDataSource.getRepository(UserPreference).findOne({
      where: { userId: user.id },
    });
    res.json({ user, preferences });
  } catch (err) {
    next(err);
  }
}

export async function forgotPasswordHandler(req: Request, res: Response) {
  // Always return generic success to prevent email enumeration
  res.json({
    ok: true,
    message:
      'If an account exists for that email and SMTP is configured, reset instructions have been queued.',
  });
}
