import type { Express } from 'express';
import { Router } from 'express';

import { authenticate, optionalAuthenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/require-admin.js';
import { requireStaff } from '../middleware/require-staff.js';

import { adminRouter } from './modules/admin.js';
import { authRouter } from './modules/auth.js';
import { charactersRouter } from './modules/characters.js';
import { newsRouter } from './modules/news.js';
import { publicRouter } from './modules/public.js';
import { staffRouter } from './modules/staff.js';
import { ticketsRouter } from './modules/tickets.js';
import { vipRouter } from './modules/vip.js';
import { whitelistRouter } from './modules/whitelist.js';

export function registerRoutes(app: Express) {
  const api = Router();

  api.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  api.use('/auth', authRouter);
  api.use('/public', optionalAuthenticate, publicRouter);
  api.use('/news', optionalAuthenticate, newsRouter);
  api.use('/vip', authenticate, vipRouter);
  api.use('/whitelist', authenticate, whitelistRouter);
  api.use('/tickets', authenticate, ticketsRouter);
  api.use('/characters', authenticate, charactersRouter);
  api.use('/staff', authenticate, requireStaff, staffRouter);
  api.use('/admin', authenticate, requireAdmin, adminRouter);

  app.use('/api', api);
}
