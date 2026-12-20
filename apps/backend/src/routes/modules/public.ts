import { Router } from 'express';

import { prisma } from '../../config/prisma.js';
import { getDiscordSettings } from '../../services/discord-service.js';
import { getDefaultWhitelistFormData } from '../../utils/whitelist-form.js';

export const publicRouter = Router();

publicRouter.get('/site', async (_req, res) => {
  const [site, payments] = await Promise.all([
    prisma.siteCustomization.upsert({
      where: { id: 1 },
      update: {},
      create: {},
    }),
    prisma.paymentSettings.upsert({
      where: { id: 1 },
      update: {},
      create: {},
    }),
  ]);

  const discord = await getDiscordSettings();

  res.json({
    site,
    payments: {
      paypalEnabled: payments.paypalEnabled,
      mercadoPagoEnabled: payments.mercadoPagoEnabled,
      manualPaymentEnabled: payments.manualPaymentEnabled,
    },
    discord: {
      guildId: discord.guildId,
      inviteUrl: discord.inviteUrl,
    },
  });
});

publicRouter.get('/vip-plans', async (_req, res) => {
  const plans = await prisma.vipPlan.findMany({
    where: { isActive: true },
    orderBy: { priceCents: 'asc' },
  });

  res.json({ plans });
});

publicRouter.get('/whitelist/form', async (_req, res) => {
  const form = await prisma.whitelistForm.upsert({
    where: { id: 1 },
    update: {},
    create: getDefaultWhitelistFormData(),
  });

  res.json({ form });
});

publicRouter.get('/stats', async (_req, res) => {
  const [citizens, vipPurchases, whitelistApproved] = await Promise.all([
    prisma.user.count(),
    prisma.vipPurchase.count({ where: { status: 'PAID' } }),
    prisma.whitelistApplication.count({ where: { status: { in: ['APPROVED', 'AUTO_APPROVED'] } } }),
  ]);

  res.json({
    citizens,
    vipPurchases,
    whitelistApproved,
  });
});
