import { Router } from 'express';
import { TicketStatus } from '@prisma/client';
import { z } from 'zod';

import { prisma } from '../../config/prisma.js';

export const ticketsRouter = Router();

const createTicketSchema = z.object({
  subject: z.string().min(5).max(120),
  category: z.string().min(3).max(50),
  message: z.string().min(10).max(2000),
});

const messageSchema = z.object({
  message: z.string().min(1).max(2000),
});

ticketsRouter.get('/', async (req, res) => {
  const tickets = await prisma.ticket.findMany({
    where: { userId: req.user!.id },
    orderBy: { updatedAt: 'desc' },
    include: {
      messages: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  res.json({ tickets });
});

ticketsRouter.post('/', async (req, res) => {
  const parsed = createTicketSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const { subject, category, message } = parsed.data;

  const ticket = await prisma.ticket.create({
    data: {
      userId: req.user!.id,
      subject,
      category,
      messages: {
        create: {
          authorId: req.user!.id,
          content: message,
        },
      },
    },
    include: {
      messages: true,
    },
  });

  res.status(201).json({ ticket });
});

ticketsRouter.get('/:id', async (req, res) => {
  const ticket = await prisma.ticket.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
    include: {
      messages: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!ticket) {
    return res.status(404).json({ message: 'Ticket não encontrado' });
  }

  res.json({ ticket });
});

ticketsRouter.post('/:id/messages', async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const ticket = await prisma.ticket.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
  });

  if (!ticket) {
    return res.status(404).json({ message: 'Ticket não encontrado' });
  }

  const message = await prisma.ticketMessage.create({
    data: {
      ticketId: ticket.id,
      authorId: req.user!.id,
      content: parsed.data.message,
    },
  });

  await prisma.ticket.update({
    where: { id: ticket.id },
    data: {
      status: TicketStatus.IN_PROGRESS,
      updatedAt: new Date(),
    },
  });

  res.status(201).json({ message });
});
