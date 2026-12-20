import { Router } from 'express';
import { PaymentProvider, VipPurchaseStatus } from '@prisma/client';
import { z } from 'zod';

import { prisma } from '../../config/prisma.js';
import { getDiscordSettings } from '../../services/discord-service.js';

export const vipRouter = Router();

const purchaseSchema = z.object({
  vipPlanId: z.string().min(1),
  paymentProvider: z.nativeEnum(PaymentProvider),
  characterName: z.string().min(3).max(60).optional(),
  notes: z.string().max(500).optional(),
});

vipRouter.get('/plans', async (_req, res) => {
  const plans = await prisma.vipPlan.findMany({
    where: { isActive: true },
    orderBy: { priceCents: 'asc' },
  });

  res.json({ plans });
});

vipRouter.get('/purchases', async (req, res) => {
  const purchases = await prisma.vipPurchase.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    include: { vipPlan: true },
  });

  res.json({ purchases });
});

vipRouter.post('/purchase', async (req, res) => {
  const parsed = purchaseSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const { vipPlanId, paymentProvider, characterName, notes } = parsed.data;

  const [plan, payments] = await Promise.all([
    prisma.vipPlan.findFirst({ where: { id: vipPlanId, isActive: true } }),
    prisma.paymentSettings.upsert({
      where: { id: 1 },
      update: {},
      create: {},
    }),
  ]);

  if (!plan) {
    return res.status(404).json({ message: 'Plano não encontrado' });
  }

  const providerEnabled =
    (paymentProvider === PaymentProvider.MANUAL && payments.manualPaymentEnabled) ||
    (paymentProvider === PaymentProvider.PAYPAL && payments.paypalEnabled) ||
    (paymentProvider === PaymentProvider.MERCADOPAGO && payments.mercadoPagoEnabled);

  if (!providerEnabled) {
    return res.status(400).json({ message: 'Forma de pagamento indisponível no momento' });
  }

  const purchase = await prisma.vipPurchase.create({
    data: {
      userId: req.user!.id,
      vipPlanId: plan.id,
      status: VipPurchaseStatus.PENDING,
      paymentProvider,
      amountCents: plan.priceCents,
      currency: plan.currency,
      characterName,
      notes,
    },
    include: {
      vipPlan: true,
    },
  });

  const paymentInstructions = (() => {
    switch (paymentProvider) {
      case PaymentProvider.PAYPAL:
        return {
          type: 'PAYPAL',
          message:
            'Finalize a cobrança pelo painel administrativo conectado ao PayPal ou configure o webhook de retorno.',
          configured: payments.paypalEnabled,
        };
      case PaymentProvider.MERCADOPAGO:
        return {
          type: 'MERCADOPAGO',
          message:
            'Integre com o Mercado Pago utilizando o Access Token configurado no painel administrativo.',
          configured: payments.mercadoPagoEnabled,
        };
      default:
        return {
          type: 'MANUAL',
          message: 'Aguarde a equipe confirmar o pagamento e liberar seu VIP.',
          configured: payments.manualPaymentEnabled,
        };
    }
  })();

  const discord = await getDiscordSettings();

  res.status(201).json({
    purchase,
    paymentInstructions,
    discord,
  });
});
