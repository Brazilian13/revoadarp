import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../config/prisma.js';
import { loadEnv } from '../../config/env.js';
import { authenticate } from '../../middleware/authenticate.js';
import {
  assignRolesToMember,
  buildDiscordAuthorizationUrl,
  exchangeCodeForToken,
  generateDiscordState,
  getDiscordGuilds,
  getDiscordSettings,
  getDiscordUser,
  getGuildMember,
  userIsInRequiredGuild,
} from '../../services/discord-service.js';
import { findAvailableUsername, serializeUser } from '../../services/user-service.js';
import { comparePassword, hashPassword } from '../../utils/password.js';
import { generateAccessToken } from '../../utils/jwt.js';

const env = loadEnv();

export const authRouter = Router();

const credentialsSchema = z.object({
  identifier: z.string().min(1, 'Informe usuário ou e-mail'),
  password: z.string().min(6, 'Senha inválida'),
});

const setupSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6),
  displayName: z.string().min(3),
  email: z.string().email().optional(),
});

authRouter.post('/local/login', async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const { identifier, password } = parsed.data;

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ username: identifier }, { email: identifier }],
    },
  });

  if (!user || !user.passwordHash) {
    return res.status(401).json({ message: 'Credenciais inválidas' });
  }

  const valid = await comparePassword(password, user.passwordHash);

  if (!valid) {
    return res.status(401).json({ message: 'Credenciais inválidas' });
  }

  const token = generateAccessToken({ sub: user.id, isAdmin: user.isAdmin, isStaff: user.isStaff });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return res.json({
    token,
    user: serializeUser(user),
  });
});

authRouter.post('/local/setup', async (req, res) => {
  const usersCount = await prisma.user.count();
  if (usersCount > 0) {
    return res.status(403).json({ message: 'Setup já realizado' });
  }

  const parsed = setupSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const { username, password, displayName, email } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    return res.status(409).json({ message: 'Usuário já existe' });
  }

  const hashed = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      username,
      passwordHash: hashed,
      displayName,
      email,
      isAdmin: true,
      isStaff: true,
    },
  });

  const token = generateAccessToken({ sub: user.id, isAdmin: true, isStaff: true });

  return res.status(201).json({
    token,
    user: serializeUser(user),
  });
});

authRouter.get('/me', authenticate, async (req, res) => {
  if (!req.user?.profile) {
    return res.status(404).json({ message: 'Usuário não encontrado' });
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: {
      vipPurchases: {
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { vipPlan: true },
      },
    },
  });

  if (!user) {
    return res.status(404).json({ message: 'Usuário não encontrado' });
  }

  return res.json({
    user: serializeUser(user),
    vipPurchases: user.vipPurchases,
  });
});

authRouter.get('/discord/url', async (_req, res) => {
  try {
    const state = generateDiscordState();
    const url = buildDiscordAuthorizationUrl(state);

    await prisma.oAuthState.create({
      data: {
        state,
        provider: 'discord',
      },
    });

    res.json({ url, state });
  } catch (error) {
    res.status(500).json({ message: (error as Error).message });
  }
});

authRouter.get('/discord/callback', async (req, res) => {
  const { code, state, error } = req.query;

  if (error) {
    const redirectUrl = new URL(`${env.FRONTEND_URL}/auth/discord/callback`);
    redirectUrl.searchParams.set('error', String(error));
    return res.redirect(redirectUrl.toString());
  }

  if (!code || typeof code !== 'string' || !state || typeof state !== 'string') {
    return res.status(400).json({ message: 'Código ou estado inválido' });
  }

  const storedState = await prisma.oAuthState.findUnique({ where: { state } });
  if (!storedState) {
    return res.status(400).json({ message: 'Estado inválido' });
  }

  await prisma.oAuthState.delete({ where: { state } });

  try {
    const tokenResponse = await exchangeCodeForToken(code);
    const [discordUser, guilds] = await Promise.all([
      getDiscordUser(tokenResponse.access_token),
      getDiscordGuilds(tokenResponse.access_token),
    ]);

    if (!(await userIsInRequiredGuild(guilds))) {
      const redirectUrl = new URL(`${env.FRONTEND_URL}/auth/discord/callback`);
      redirectUrl.searchParams.set('error', 'not_in_guild');
      return res.redirect(redirectUrl.toString());
    }

    const member = await getGuildMember(discordUser.id);
    const settings = await getDiscordSettings();
    const hasAdminRole = member?.roles?.some((roleId) => settings.adminRoleIds.includes(roleId));

    const displayName =
      discordUser.global_name || discordUser.display_name || discordUser.username;

    const existingUser = await prisma.user.findUnique({ where: { discordId: discordUser.id } });

    let username = existingUser?.username;
    if (!username) {
      username = await findAvailableUsername(discordUser.username);
    }

    const updatedUser = await prisma.user.upsert({
      where: { discordId: discordUser.id },
      create: {
        username,
        displayName,
        discordId: discordUser.id,
        discordUsername: discordUser.username,
        avatarUrl: discordUser.avatar
          ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png`
          : null,
        isAdmin: Boolean(hasAdminRole),
        isStaff: Boolean(hasAdminRole),
        lastLoginAt: new Date(),
      },
      update: {
        displayName,
        discordUsername: discordUser.username,
        avatarUrl: discordUser.avatar
          ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png`
          : null,
        lastLoginAt: new Date(),
        isAdmin: hasAdminRole || existingUser?.isAdmin || false,
        isStaff: hasAdminRole || existingUser?.isStaff || false,
      },
    });

    if (hasAdminRole && updatedUser.discordId) {
      await assignRolesToMember(updatedUser.discordId, settings.adminRoleIds);
    }

    const token = generateAccessToken({
      sub: updatedUser.id,
      isAdmin: updatedUser.isAdmin,
      isStaff: updatedUser.isStaff,
    });

    const redirectUrl = new URL(`${env.FRONTEND_URL}/auth/discord/callback`);
    redirectUrl.searchParams.set('token', token);

    if (!existingUser) {
      redirectUrl.searchParams.set('firstLogin', 'true');
    }

    res.redirect(redirectUrl.toString());
  } catch (err) {
    console.error('Erro no login com Discord', err);
    const redirectUrl = new URL(`${env.FRONTEND_URL}/auth/discord/callback`);
    redirectUrl.searchParams.set('error', 'discord_auth_failed');
    res.redirect(redirectUrl.toString());
  }
});
