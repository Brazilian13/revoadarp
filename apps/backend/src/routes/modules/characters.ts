import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../config/prisma.js';
import { renameGuildMember } from '../../services/discord-service.js';

export const charactersRouter = Router();

const createCharacterSchema = z.object({
  name: z.string().min(3).max(60),
  setActive: z.boolean().default(true),
});

const switchSchema = z.object({
  characterId: z.string().min(1),
});

async function updateDiscordNameIfPossible(userId: string, characterName: string | null) {
  if (!characterName) return;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.discordId) return;

  try {
    await renameGuildMember(user.discordId, characterName);
  } catch (error) {
    console.warn('Falha ao atualizar nickname no Discord', error);
  }
}

charactersRouter.get('/', async (req, res) => {
  const characters = await prisma.character.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ characters });
});

charactersRouter.post('/', async (req, res) => {
  const parsed = createCharacterSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const { name, setActive } = parsed.data;

  const created = await prisma.$transaction(async (tx) => {
    if (setActive) {
      await tx.character.updateMany({
        where: { userId: req.user!.id },
        data: { isActive: false },
      });
    }

    const character = await tx.character.create({
      data: {
        userId: req.user!.id,
        name,
        isActive: setActive,
      },
    });

    if (setActive) {
      await tx.user.update({
        where: { id: req.user!.id },
        data: { lastCharacterName: name },
      });
    }

    return character;
  });

  if (setActive) {
    await updateDiscordNameIfPossible(req.user!.id, name);
  }

  res.status(201).json({ character: created });
});

charactersRouter.post('/switch', async (req, res) => {
  const parsed = switchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const character = await prisma.character.findFirst({
    where: { id: parsed.data.characterId, userId: req.user!.id },
  });

  if (!character) {
    return res.status(404).json({ message: 'Personagem não encontrado' });
  }

  await prisma.$transaction(async (tx) => {
    await tx.character.updateMany({
      where: { userId: req.user!.id },
      data: { isActive: false },
    });

    await tx.character.update({
      where: { id: character.id },
      data: { isActive: true },
    });

    await tx.user.update({
      where: { id: req.user!.id },
      data: { lastCharacterName: character.name },
    });
  });

  await updateDiscordNameIfPossible(req.user!.id, character.name);

  res.json({ message: 'Personagem ativo atualizado com sucesso' });
});
