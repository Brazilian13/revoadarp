import { prisma } from '../config/prisma.js';

export async function findAvailableUsername(base: string) {
  const sanitized = base
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const baseCandidate = sanitized || 'usuario';
  let suffix = 0;

  while (suffix < Number.MAX_SAFE_INTEGER) {
    const candidate = suffix === 0 ? baseCandidate : `${baseCandidate}${suffix}`;
    const exists = await prisma.user.findUnique({ where: { username: candidate } });
    if (!exists) {
      return candidate;
    }
    suffix += 1;
  }

  throw new Error('Não foi possível gerar um nome de usuário único.');
}

export function serializeUser(user: {
  id: string;
  username: string;
  displayName: string;
  isAdmin: boolean;
  isStaff: boolean;
  avatarUrl: string | null;
  discordId: string | null;
  discordUsername: string | null;
  lastCharacterName: string | null;
}) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    isAdmin: user.isAdmin,
    isStaff: user.isStaff,
    avatarUrl: user.avatarUrl,
    discordId: user.discordId,
    discordUsername: user.discordUsername,
    lastCharacterName: user.lastCharacterName,
  };
}
