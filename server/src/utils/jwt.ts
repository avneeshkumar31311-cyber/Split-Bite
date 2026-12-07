import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface AuthTokenPayload {
  userId: string;
  isGuest: boolean;
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: payload.isGuest ? '24h' : '7d',
  });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded !== 'object' || decoded === null || !('userId' in decoded)) {
    throw new Error('Invalid token payload');
  }
  return {
    userId: String(decoded.userId),
    isGuest: Boolean((decoded as { isGuest?: boolean }).isGuest),
  };
}
