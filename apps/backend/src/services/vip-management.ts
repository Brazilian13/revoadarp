import dayjs from 'dayjs';
import { Prisma } from '@prisma/client';

import { prisma } from '../config/prisma.js';
import { assignRolesToMember, getDiscordSettings } from './discord-service.js';
import { notifyVipDelivery } from './fivem-service.js';

export async function markPurchaseAsPaid(purchaseId: string) {
  const purchase = await prisma.vipPurchase.findUnique({
    where: { id: purchaseId },
    include: {
      user: true,
      vipPlan: true,
    },
  });

  if (!purchase) {
    throw new Error('Compra não encontrada');
  }

  const expiresAt = purchase.vipPlan.durationDays
    ? dayjs().add(purchase.vipPlan.durationDays, 'day').toDate()
    : null;

  await prisma.vipPurchase.update({
    where: { id: purchase.id },
    data: {
      status: Prisma.VipPurchaseStatus.PAID,
      expiresAt,
      deliveryStatus: Prisma.DeliveryStatus.IN_PROGRESS,
    },
  });

  try {
    await notifyVipDelivery({
      purchaseId: purchase.id,
      userId: purchase.userId,
      username: purchase.user.displayName,
      vipName: purchase.vipPlan.name,
      expiresAt,
      characterName: purchase.characterName ?? purchase.user.lastCharacterName,
    });

    const settings = await getDiscordSettings();
    if (purchase.user.discordId && settings.vipRoleIds.length > 0) {
      await assignRolesToMember(purchase.user.discordId, settings.vipRoleIds);
    }

    await prisma.vipPurchase.update({
      where: { id: purchase.id },
      data: {
        deliveryStatus: Prisma.DeliveryStatus.COMPLETED,
        deliveredAt: new Date(),
      },
    });
  } catch (error) {
    await prisma.vipPurchase.update({
      where: { id: purchase.id },
      data: {
        deliveryStatus: Prisma.DeliveryStatus.FAILED,
        notes: `Erro ao entregar VIP: ${(error as Error).message}`,
      },
    });

    throw error;
  }
}

export async function markPurchaseAsCanceled(purchaseId: string) {
  await prisma.vipPurchase.update({
    where: { id: purchaseId },
    data: {
      status: Prisma.VipPurchaseStatus.CANCELED,
      deliveryStatus: Prisma.DeliveryStatus.FAILED,
    },
  });
}
