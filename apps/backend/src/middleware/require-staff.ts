import type { NextFunction, Request, Response } from 'express';

export function requireStaff(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.isAdmin && !req.user?.isStaff) {
    return res.status(403).json({ message: 'Acesso restrito à equipe' });
  }

  return next();
}
