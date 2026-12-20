import { Router } from 'express';
import { TicketStatus, WhitelistStatus } from '@prisma/client';
import { z } from 'zod';

import { prisma } from '../../config/prisma.js';
import { assignRolesToMember, getDiscordSettings } from '../../services/discord-service.js';

export const staffRouter = Router();

staffRouter.get('/whitelist', async (_req, res) => {
  const applications = await prisma.whitelistApplication.findMany({
    where: { status: WhitelistStatus.PENDING },
    orderBy: { createdAt: 'asc' },
    include: {
      user: {
        select: { id: true, username: true, displayName: true, discordId: true },
      },
    },
    take: 50,
  });

  res.json({ applications });
});

const reviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  notes: z.string().max(1000).optional(),
});

staffRouter.post('/whitelist/:id/review', async (req, res) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const application = await prisma.whitelistApplication.update({
    where: { id: req.params.id },
    data: {
      status: parsed.data.status,
      reviewerId: req.user!.id,
      reviewerNotes: parsed.data.notes,
    },
    include: { user: true },
  });

  if (parsed.data.status === 'APPROVED') {
    const settings = await getDiscordSettings();
    if (settings.whitelistRoleId && application.user.discordId) {
      await assignRolesToMember(application.user.discordId, [settings.whitelistRoleId]);
    }
  }

  res.json({ application });
});

staffRouter.get('/tickets', async (req, res) => {
  const tickets = await prisma.ticket.findMany({
    where: {
      OR: [
        { assignedAdminId: null },
        { assignedAdminId: req.user!.id },
      ],
      status: { in: [TicketStatus.OPEN, TicketStatus.IN_PROGRESS] },
    },
    orderBy: { updatedAt: 'desc' },
    include: {
      user: {
        select: { id: true, username: true, displayName: true },
      },
      messages: {
        orderBy: { createdAt: 'asc' },
        include: {
          author: {
            select: { id: true, username: true, displayName: true },
          },
        },
      },
    },
  });

  res.json({ tickets });
});

const replySchema = z.object({
  message: z.string().min(1).max(2000),
});

staffRouter.post('/tickets/:id/reply', async (req, res) => {
  const parsed = replySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const ticket = await prisma.ticket.findUnique({ where: { id: req.params.id } });
  if (!ticket) {
    return res.status(404).json({ message: 'Ticket não encontrado' });
  }

  await prisma.ticket.update({
    where: { id: ticket.id },
    data: {
      assignedAdminId: req.user!.id,
      status: TicketStatus.IN_PROGRESS,
    },
  });

  const message = await prisma.ticketMessage.create({
    data: {
      ticketId: ticket.id,
      authorId: req.user!.id,
      content: parsed.data.message,
    },
  });

  res.status(201).json({ message });
});

const ticketStatusSchema = z.object({ status: z.nativeEnum(TicketStatus) });

staffRouter.post('/tickets/:id/status', async (req, res) => {
  const parsed = ticketStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const ticket = await prisma.ticket.update({
    where: { id: req.params.id },
    data: {
      status: parsed.data.status,
      assignedAdminId: req.user!.id,
    },
  });

  res.json({ ticket });
});
