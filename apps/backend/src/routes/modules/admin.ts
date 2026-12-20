import { Router } from 'express';
import { NewsVisibility, TicketStatus, VipPurchaseStatus, WhitelistStatus } from '@prisma/client';
import { z } from 'zod';

import { prisma } from '../../config/prisma.js';
import { assignRolesToMember, getDiscordSettings } from '../../services/discord-service.js';
import { markPurchaseAsCanceled, markPurchaseAsPaid } from '../../services/vip-management.js';
import { getDefaultWhitelistFormData } from '../../utils/whitelist-form.js';
import { slugify } from '../../utils/slug.js';

export const adminRouter = Router();

adminRouter.get('/dashboard', async (_req, res) => {
  const [citizens, pendingWhitelist, pendingTickets, vipRevenue] = await Promise.all([
    prisma.user.count(),
    prisma.whitelistApplication.count({ where: { status: 'PENDING' } }),
    prisma.ticket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    prisma.vipPurchase.aggregate({
      where: { status: VipPurchaseStatus.PAID },
      _sum: { amountCents: true },
    }),
  ]);

  res.json({
    citizens,
    pendingWhitelist,
    pendingTickets,
    vipRevenue: (vipRevenue._sum.amountCents ?? 0) / 100,
  });
});

// Site customization
const siteSettingsSchema = z.object({
  siteName: z.string().min(3),
  primaryColor: z.string().min(4),
  secondaryColor: z.string().min(4),
  accentColor: z.string().min(4),
  heroTitle: z.string().min(3),
  heroSubtitle: z.string().min(3),
  announcementText: z.string().max(500).nullable().optional(),
  logoUrl: z.string().url().nullable().optional(),
  faviconUrl: z.string().url().nullable().optional(),
});

adminRouter.get('/site', async (_req, res) => {
  const site = await prisma.siteCustomization.upsert({
    where: { id: 1 },
    update: {},
    create: {},
  });

  res.json({ site });
});

adminRouter.put('/site', async (req, res) => {
  const parsed = siteSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const site = await prisma.siteCustomization.update({
    where: { id: 1 },
    data: parsed.data,
  });

  res.json({ site });
});

// Payments
const paymentSchema = z.object({
  paypalEnabled: z.boolean(),
  paypalClientId: z.string().optional().nullable(),
  paypalClientSecret: z.string().optional().nullable(),
  mercadoPagoEnabled: z.boolean(),
  mercadoPagoPublicKey: z.string().optional().nullable(),
  mercadoPagoAccessToken: z.string().optional().nullable(),
  manualPaymentEnabled: z.boolean(),
});

adminRouter.get('/payments', async (_req, res) => {
  const payments = await prisma.paymentSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {},
  });

  res.json({ payments });
});

adminRouter.put('/payments', async (req, res) => {
  const parsed = paymentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  if (parsed.data.paypalEnabled && (!parsed.data.paypalClientId || !parsed.data.paypalClientSecret)) {
    return res
      .status(400)
      .json({ message: 'Informe o Client ID e Secret do PayPal para habilitar a integração.' });
  }

  if (
    parsed.data.mercadoPagoEnabled &&
    (!parsed.data.mercadoPagoPublicKey || !parsed.data.mercadoPagoAccessToken)
  ) {
    return res
      .status(400)
      .json({ message: 'Informe as credenciais do Mercado Pago para habilitar a integração.' });
  }

  const payments = await prisma.paymentSettings.update({
    where: { id: 1 },
    data: parsed.data,
  });

  res.json({ payments });
});

// Discord configuration
const discordSchema = z.object({
  guildId: z.string().min(1).nullable().optional(),
  botToken: z.string().nullable().optional(),
  adminRoleIds: z.array(z.string()).optional(),
  vipRoleIds: z.array(z.string()).optional(),
  whitelistRoleId: z.string().nullable().optional(),
  inviteUrl: z.string().url().nullable().optional(),
  publicKey: z.string().nullable().optional(),
});

adminRouter.get('/discord', async (_req, res) => {
  const config = await prisma.discordConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {},
  });

  res.json({ config });
});

adminRouter.put('/discord', async (req, res) => {
  const parsed = discordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const config = await prisma.discordConfig.update({
    where: { id: 1 },
    data: {
      ...parsed.data,
      adminRoleIds: parsed.data.adminRoleIds ?? [],
      vipRoleIds: parsed.data.vipRoleIds ?? [],
    },
  });

  await getDiscordSettings(true);

  res.json({ config });
});

// VIP plans management
const vipPlanSchema = z.object({
  name: z.string().min(3),
  description: z.string().min(10),
  priceCents: z.number().min(100),
  currency: z.string().default('BRL'),
  durationDays: z.number().min(0),
  benefits: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

adminRouter.get('/vip/plans', async (_req, res) => {
  const plans = await prisma.vipPlan.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ plans });
});

adminRouter.post('/vip/plans', async (req, res) => {
  const parsed = vipPlanSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const data = parsed.data;
  const plan = await prisma.vipPlan.create({
    data: {
      name: data.name,
      slug: slugify(data.name),
      description: data.description,
      priceCents: data.priceCents,
      currency: data.currency,
      durationDays: data.durationDays,
      benefits: data.benefits,
      isActive: data.isActive,
    },
  });

  res.status(201).json({ plan });
});

adminRouter.put('/vip/plans/:id', async (req, res) => {
  const parsed = vipPlanSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const plan = await prisma.vipPlan.update({
    where: { id: req.params.id },
    data: {
      ...parsed.data,
      slug: parsed.data.name ? slugify(parsed.data.name) : undefined,
    },
  });

  res.json({ plan });
});

adminRouter.delete('/vip/plans/:id', async (req, res) => {
  await prisma.vipPlan.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

adminRouter.get('/vip/purchases', async (req, res) => {
  const status = req.query.status as string | undefined;
  const purchases = await prisma.vipPurchase.findMany({
    where: {
      status: status && status in VipPurchaseStatus ? (status as VipPurchaseStatus) : undefined,
    },
    orderBy: { createdAt: 'desc' },
    include: {
      vipPlan: true,
      user: {
        select: {
          id: true,
          username: true,
          displayName: true,
          discordId: true,
        },
      },
    },
  });

  res.json({ purchases });
});

adminRouter.post('/vip/purchases/:id/confirm', async (req, res) => {
  try {
    await markPurchaseAsPaid(req.params.id);
    const updated = await prisma.vipPurchase.findUnique({
      where: { id: req.params.id },
      include: { vipPlan: true, user: true },
    });
    res.json({ purchase: updated });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
});

adminRouter.post('/vip/purchases/:id/cancel', async (req, res) => {
  await markPurchaseAsCanceled(req.params.id);
  const updated = await prisma.vipPurchase.findUnique({
    where: { id: req.params.id },
    include: { vipPlan: true, user: true },
  });
  res.json({ purchase: updated });
});

// Whitelist configuration
const objectiveQuestionSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(3),
  options: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })),
  correctOptionIds: z.array(z.string().min(1)),
  weight: z.number().min(1).max(100).optional(),
});

const subjectiveQuestionSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(3),
  placeholder: z.string().optional(),
});

const whitelistFormSchema = z.object({
  objectiveQuestions: z.array(objectiveQuestionSchema),
  subjectiveQuestions: z.array(subjectiveQuestionSchema),
  autoApprovalScore: z.number().min(0).max(100),
});

adminRouter.get('/whitelist/form', async (_req, res) => {
  const form = await prisma.whitelistForm.upsert({
    where: { id: 1 },
    update: {},
    create: getDefaultWhitelistFormData(),
  });

  res.json({ form });
});

adminRouter.put('/whitelist/form', async (req, res) => {
  const parsed = whitelistFormSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const form = await prisma.whitelistForm.update({
    where: { id: 1 },
    data: {
      objectiveQuestions: parsed.data.objectiveQuestions,
      subjectiveQuestions: parsed.data.subjectiveQuestions,
      autoApprovalScore: parsed.data.autoApprovalScore,
    },
  });

  res.json({ form });
});

// Users management
const updateUserRolesSchema = z.object({
  isAdmin: z.boolean().optional(),
  isStaff: z.boolean().optional(),
});

adminRouter.get('/users', async (req, res) => {
  const search = (req.query.search as string | undefined)?.trim();
  const users = await prisma.user.findMany({
    where: search
      ? {
          OR: [
            { username: { contains: search, mode: 'insensitive' } },
            { displayName: { contains: search, mode: 'insensitive' } },
          ],
        }
      : undefined,
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  res.json({ users });
});

adminRouter.put('/users/:id/roles', async (req, res) => {
  const parsed = updateUserRolesSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: parsed.data,
  });

  const settings = await getDiscordSettings();

  if (user.discordId) {
    if (parsed.data.isAdmin) {
      await assignRolesToMember(user.discordId, settings.adminRoleIds);
    }
    if (parsed.data.isStaff && settings.adminRoleIds.length > 0) {
      await assignRolesToMember(user.discordId, settings.adminRoleIds);
    }
  }

  res.json({ user });
});

// News management
const newsSchema = z.object({
  title: z.string().min(3),
  content: z.string().min(10),
  visibility: z.nativeEnum(NewsVisibility).default(NewsVisibility.PUBLIC),
  isPublished: z.boolean().default(false),
});

adminRouter.get('/news', async (_req, res) => {
  const posts = await prisma.newsPost.findMany({
    orderBy: { createdAt: 'desc' },
  });

  res.json({ posts });
});

adminRouter.post('/news', async (req, res) => {
  const parsed = newsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const post = await prisma.newsPost.create({
    data: {
      ...parsed.data,
      authorId: req.user!.id,
      publishedAt: parsed.data.isPublished ? new Date() : null,
    },
  });

  res.status(201).json({ post });
});

adminRouter.put('/news/:id', async (req, res) => {
  const parsed = newsSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const post = await prisma.newsPost.update({
    where: { id: req.params.id },
    data: {
      ...parsed.data,
      publishedAt: parsed.data.isPublished ? new Date() : undefined,
    },
  });

  res.json({ post });
});

adminRouter.delete('/news/:id', async (req, res) => {
  await prisma.newsPost.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// Tickets overview
adminRouter.get('/tickets', async (req, res) => {
  const status = req.query.status as string | undefined;
  const tickets = await prisma.ticket.findMany({
    where: status ? { status: status as TicketStatus } : undefined,
    orderBy: { updatedAt: 'desc' },
    include: {
      user: {
        select: { id: true, username: true, displayName: true },
      },
      assignedAdmin: {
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

adminRouter.post('/tickets/:id/assign', async (req, res) => {
  const ticket = await prisma.ticket.update({
    where: { id: req.params.id },
    data: {
      assignedAdminId: req.user!.id,
      status: TicketStatus.IN_PROGRESS,
    },
    include: {
      user: true,
      messages: true,
    },
  });

  res.json({ ticket });
});

adminRouter.post('/tickets/:id/status', async (req, res) => {
  const statusSchema = z.object({ status: z.nativeEnum(TicketStatus) });
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const ticket = await prisma.ticket.update({
    where: { id: req.params.id },
    data: { status: parsed.data.status },
  });

  res.json({ ticket });
});

// Whitelist applications overview
adminRouter.get('/whitelist/applications', async (req, res) => {
  const status = req.query.status as string | undefined;
  const applications = await prisma.whitelistApplication.findMany({
    where: status ? { status: status as WhitelistStatus } : undefined,
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: { id: true, username: true, displayName: true, discordId: true },
      },
      reviewer: {
        select: { id: true, username: true, displayName: true },
      },
    },
  });

  res.json({ applications });
});

const reviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  notes: z.string().max(1000).optional(),
});

adminRouter.post('/whitelist/:id/review', async (req, res) => {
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
    include: {
      user: true,
    },
  });

  if (parsed.data.status === 'APPROVED') {
    const settings = await getDiscordSettings();
    if (settings.whitelistRoleId && application.user.discordId) {
      await assignRolesToMember(application.user.discordId, [settings.whitelistRoleId]);
    }
  }

  res.json({ application });
});
