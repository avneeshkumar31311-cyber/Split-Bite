import bcrypt from 'bcryptjs';
import { Router } from 'express';
import {
  guestSessionSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '@splitbite/shared';
import { prisma } from '../config/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { AppError } from '../utils/errors.js';
import { signAuthToken } from '../utils/jwt.js';

export const authRouter = Router();

function serializeUser(user: {
  id: string;
  name: string;
  email: string | null;
  upiId: string | null;
  isGuest: boolean;
  createdAt: Date;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    upiId: user.upiId,
    isGuest: user.isGuest,
    createdAt: user.createdAt.toISOString(),
  };
}

authRouter.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, upiId } = req.body;
    const normalizedEmail = email.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        passwordHash,
        upiId: upiId ? upiId.trim() : null,
        isGuest: false,
      },
      select: { id: true, name: true, email: true, upiId: true, isGuest: true, createdAt: true },
    });

    const token = signAuthToken({ userId: user.id, isGuest: false });
    res.status(201).json({ ok: true, data: { token, user: serializeUser(user) } });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user || !user.passwordHash) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const token = signAuthToken({ userId: user.id, isGuest: false });
    res.json({ ok: true, data: { token, user: serializeUser(user) } });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/guest', validateBody(guestSessionSchema), async (req, res, next) => {
  try {
    const { name, upiId } = req.body;
    const user = await prisma.user.create({
      data: {
        name,
        upiId: upiId ? upiId.trim() : null,
        isGuest: true,
      },
      select: { id: true, name: true, email: true, upiId: true, isGuest: true, createdAt: true },
    });

    const token = signAuthToken({ userId: user.id, isGuest: true });
    res.status(201).json({ ok: true, data: { token, user: serializeUser(user) } });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', requireAuth, (_req, res) => {
  res.json({ ok: true, data: { loggedOut: true } });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ ok: true, data: { user: serializeUser(req.user!) } });
});

authRouter.patch('/me', requireAuth, validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const { name, upiId } = req.body;
    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        name: name ?? undefined,
        upiId: upiId === undefined ? undefined : upiId ? upiId.trim() : null,
      },
      select: { id: true, name: true, email: true, upiId: true, isGuest: true, createdAt: true },
    });

    res.json({ ok: true, data: { user: serializeUser(updated) } });
  } catch (err) {
    next(err);
  }
});
