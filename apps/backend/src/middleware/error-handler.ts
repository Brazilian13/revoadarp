import { NextFunction, Request, Response } from 'express';

interface AppError extends Error {
  status?: number;
  details?: unknown;
}

export function errorHandler(
  error: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (res.headersSent) {
    return _next(error);
  }

  const status = error.status ?? 500;
  const message =
    error.message ?? 'Ocorreu um erro inesperado. Nossa equipe já foi notificada!';

  if (status >= 500) {
    console.error('Erro interno', error);
  }

  res.status(status).json({
    status,
    message,
    details: error.details,
  });
}
