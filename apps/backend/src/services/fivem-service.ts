import crypto from 'crypto';

import { loadEnv } from '../config/env.js';
import { prisma } from '../config/prisma.js';

const env = loadEnv();

export async function notifyVipDelivery(payload: {
  purchaseId: string;
  userId: string;
  username: string;
  vipName: string;
  expiresAt?: Date | null;
  characterName?: string | null;
}) {
  if (!env.FIVEM_DELIVERY_WEBHOOK) {
    console.warn('Webhook de entrega FiveM não configurado. Registro apenas em log.');
    await prisma.integrationLog.create({
      data: {
        context: 'FIVEM_DELIVERY',
        payload,
        status: 'SKIPPED',
      },
    });
    return;
  }

  const body = JSON.stringify({
    ...payload,
    expiresAt: payload.expiresAt?.toISOString() ?? null,
  });

  const signature = env.FIVEM_DELIVERY_SECRET
    ? crypto.createHmac('sha256', env.FIVEM_DELIVERY_SECRET).update(body).digest('hex')
    : undefined;

  try {
    const response = await fetch(env.FIVEM_DELIVERY_WEBHOOK, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(signature ? { 'X-Signature': signature } : {}),
      },
      body,
    });

    await prisma.integrationLog.create({
      data: {
        context: 'FIVEM_DELIVERY',
        payload: {
          ...payload,
          status: response.status,
        },
        status: response.ok ? 'SUCCESS' : 'FAILED',
      },
    });
  } catch (error) {
    console.error('Erro ao notificar entrega FiveM', error);
    await prisma.integrationLog.create({
      data: {
        context: 'FIVEM_DELIVERY',
        payload: { ...payload, error: (error as Error).message },
        status: 'FAILED',
      },
    });
    throw new Error('Falha ao notificar a entrega de VIP na cidade.');
  }
}
