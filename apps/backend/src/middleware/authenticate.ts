import type { NextFunction, Request, Response } from 'express';

import { prisma } from '../config/prisma.js';
import { verifyToken } from '../utils/jwt.js';

function extractToken(req: Request) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;

  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token) return null;

  return token;
}

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({ message: 'Autenticação necessária' });
  }

  try {
    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        username: true,
        displayName: true,
        discordId: true,
        discordUsername: true,
        avatarUrl: true,
        lastCharacterName: true,
        isAdmin: true,
        isStaff: true,
      },
    });

    if (!user) {
      return res.status(401).json({ message: 'Usuário não encontrado' });
    }

    req.user = {
      id: user.id,
      isAdmin: user.isAdmin,
      isStaff: user.isStaff,
      profile: user,
    };

    return next();
  } catch (error) {
    console.warn('Token inválido', error);
    return res.status(401).json({ message: 'Token inválido ou expirado' });
  }
}

export async function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const token = extractToken(req);
  if (!token) {
    return next();
  }

  try {
    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        username: true,
        displayName: true,
        discordId: true,
        discordUsername: true,
        avatarUrl: true,
        lastCharacterName: true,
        isAdmin: true,
        isStaff: true,
      },
    });

    if (user) {
      req.user = {
        id: user.id,
        isAdmin: user.isAdmin,
        isStaff: user.isStaff,
        profile: user,
      };
    }
  } catch (error) {
    console.warn('Falha ao validar token opcional', error);
  }

  next();
}
