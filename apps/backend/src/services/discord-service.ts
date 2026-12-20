import axios from 'axios';
import crypto from 'crypto';

import { loadEnv } from '../config/env.js';
import { prisma } from '../config/prisma.js';

const env = loadEnv();
const API_BASE = 'https://discord.com/api';

export type DiscordSettings = {
  guildId: string | null;
  adminRoleIds: string[];
  vipRoleIds: string[];
  whitelistRoleId: string | null;
  botToken: string | null;
  inviteUrl: string | null;
  publicKey: string | null;
};

type DiscordTokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
};

type DiscordUser = {
  id: string;
  username: string;
  global_name?: string;
  display_name?: string;
  discriminator?: string;
  avatar?: string;
  email?: string;
};

type DiscordGuild = {
  id: string;
  name: string;
  owner: boolean;
  permissions: string;
};

type CachedSettings = {
  expiresAt: number;
  data: DiscordSettings;
};

let cachedSettings: CachedSettings | null = null;
const SETTINGS_TTL = 1000 * 30; // 30s

async function resolveSettings(): Promise<DiscordSettings> {
  const config = await prisma.discordConfig.findUnique({ where: { id: 1 } });

  return {
    guildId: config?.guildId ?? env.DISCORD_REQUIRED_GUILD_ID ?? null,
    adminRoleIds:
      config?.adminRoleIds?.length && config.adminRoleIds[0]
        ? config.adminRoleIds
        : env.DISCORD_ADMIN_ROLE_IDS,
    vipRoleIds:
      config?.vipRoleIds?.length && config.vipRoleIds[0] ? config.vipRoleIds : env.DISCORD_VIP_ROLE_IDS,
    whitelistRoleId: config?.whitelistRoleId ?? env.DISCORD_WHITELIST_ROLE_ID ?? null,
    botToken: config?.botToken ?? env.DISCORD_BOT_TOKEN ?? null,
    inviteUrl: config?.inviteUrl ?? null,
    publicKey: config?.publicKey ?? null,
  };
}

export async function getDiscordSettings(force = false): Promise<DiscordSettings> {
  if (!force && cachedSettings && cachedSettings.expiresAt > Date.now()) {
    return cachedSettings.data;
  }

  const data = await resolveSettings();
  cachedSettings = {
    data,
    expiresAt: Date.now() + SETTINGS_TTL,
  };

  return data;
}

export function generateDiscordState() {
  return crypto.randomBytes(16).toString('hex');
}

export function buildDiscordAuthorizationUrl(state: string) {
  if (!env.DISCORD_CLIENT_ID || !env.DISCORD_REDIRECT_URI) {
    throw new Error('Discord OAuth não configurado');
  }

  const params = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID,
    redirect_uri: env.DISCORD_REDIRECT_URI,
    response_type: 'code',
    scope: 'identify email guilds guilds.members.read',
    state,
    prompt: 'consent',
  });

  return `${API_BASE}/oauth2/authorize?${params.toString()}`;
}

export async function exchangeCodeForToken(code: string): Promise<DiscordTokenResponse> {
  if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET || !env.DISCORD_REDIRECT_URI) {
    throw new Error('Discord OAuth não configurado');
  }

  const body = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID,
    client_secret: env.DISCORD_CLIENT_SECRET,
    grant_type: 'authorization_code',
    code,
    redirect_uri: env.DISCORD_REDIRECT_URI,
  });

  const response = await axios.post<DiscordTokenResponse>(`${API_BASE}/oauth2/token`, body.toString(), {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });

  return response.data;
}

export async function refreshDiscordToken(refreshToken: string): Promise<DiscordTokenResponse> {
  if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) {
    throw new Error('Discord OAuth não configurado');
  }

  const body = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID,
    client_secret: env.DISCORD_CLIENT_SECRET,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  const response = await axios.post<DiscordTokenResponse>(`${API_BASE}/oauth2/token`, body.toString(), {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });

  return response.data;
}

export async function getDiscordUser(accessToken: string): Promise<DiscordUser> {
  const response = await axios.get<DiscordUser>(`${API_BASE}/users/@me`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
}

export async function getDiscordGuilds(accessToken: string): Promise<DiscordGuild[]> {
  const response = await axios.get<DiscordGuild[]>(`${API_BASE}/users/@me/guilds`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
}

export async function userIsInRequiredGuild(guilds: DiscordGuild[]) {
  const settings = await getDiscordSettings();
  if (!settings.guildId) return true;
  return guilds.some((guild) => guild.id === settings.guildId);
}

export async function renameGuildMember(userId: string, nickname: string) {
  const settings = await getDiscordSettings();

  if (!settings.botToken || !settings.guildId) {
    throw new Error('Bot do Discord não configurado');
  }

  try {
    await axios.patch(
      `${API_BASE}/guilds/${settings.guildId}/members/${userId}`,
      { nick: nickname },
      {
        headers: {
          Authorization: `Bot ${settings.botToken}`,
          'Content-Type': 'application/json',
        },
      },
    );

    await prisma.integrationLog.create({
      data: {
        context: 'DISCORD_RENAME',
        payload: { userId, nickname },
        status: 'SUCCESS',
      },
    });
  } catch (error) {
    console.error('Erro ao atualizar nickname no Discord', error);
    await prisma.integrationLog.create({
      data: {
        context: 'DISCORD_RENAME',
        payload: { userId, nickname, error: (error as Error).message },
        status: 'FAILED',
      },
    });

    throw new Error('Não foi possível atualizar o nickname no Discord.');
  }
}

export async function assignRolesToMember(userId: string, roleIds: string[]) {
  const settings = await getDiscordSettings();

  if (!settings.botToken || !settings.guildId || roleIds.length === 0) {
    return;
  }

  for (const roleId of roleIds) {
    try {
      await axios.put(
        `${API_BASE}/guilds/${settings.guildId}/members/${userId}/roles/${roleId}`,
        {},
        {
          headers: {
            Authorization: `Bot ${settings.botToken}`,
          },
        },
      );
    } catch (error) {
      console.error(`Erro ao atribuir cargo ${roleId} ao usuário ${userId}`, error);
      await prisma.integrationLog.create({
        data: {
          context: 'DISCORD_ASSIGN_ROLE',
          payload: { userId, roleId, error: (error as Error).message },
          status: 'FAILED',
        },
      });
    }
  }
}

export async function getGuildMember(userId: string) {
  const settings = await getDiscordSettings();
  if (!settings.botToken || !settings.guildId) {
    return null;
  }

  try {
    const response = await axios.get(
      `${API_BASE}/guilds/${settings.guildId}/members/${userId}`,
      {
        headers: {
          Authorization: `Bot ${settings.botToken}`,
        },
      },
    );

    return response.data as { roles: string[]; nick?: string };
  } catch (error) {
    console.warn('Não foi possível obter membro do servidor', error);
    return null;
  }
}
