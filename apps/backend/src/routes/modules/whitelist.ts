import { Router } from 'express';
import { WhitelistMode, WhitelistStatus } from '@prisma/client';
import { z } from 'zod';

import { prisma } from '../../config/prisma.js';
import { assignRolesToMember, getDiscordSettings } from '../../services/discord-service.js';
import { getDefaultWhitelistFormData } from '../../utils/whitelist-form.js';

export const whitelistRouter = Router();

const applySchema = z.object({
  mode: z.nativeEnum(WhitelistMode),
  answers: z.record(z.union([z.string(), z.array(z.string())])),
});

const objectiveQuestionSchema = z.object({
  id: z.string(),
  correctOptionIds: z.array(z.string()).optional(),
  weight: z.number().min(1).max(100).optional(),
});

type ObjectiveQuestion = z.infer<typeof objectiveQuestionSchema>;

function parseObjectiveQuestions(value: unknown): ObjectiveQuestion[] {
  const parsed = z.array(objectiveQuestionSchema).safeParse(value);
  return parsed.success ? parsed.data : [];
}

function evaluateObjectiveAnswers(
  questions: ObjectiveQuestion[],
  answers: Record<string, string | string[]>,
  autoApprovalScore: number,
) {
  let totalWeight = 0;
  let achieved = 0;

  for (const question of questions) {
    const weight = typeof question.weight === 'number' ? question.weight : 10;
    totalWeight += weight;
    const answer = answers[question.id];
    const normalizedAnswer = Array.isArray(answer) ? answer : answer ? [answer] : [];
    const correct = question.correctOptionIds ?? [];
    const isCorrect =
      normalizedAnswer.length === correct.length &&
      normalizedAnswer.every((value: string) => correct.includes(value));

    if (isCorrect) {
      achieved += weight;
    }
  }

  const percentage = totalWeight === 0 ? 0 : Math.round((achieved / totalWeight) * 100);
  const approved = percentage >= autoApprovalScore;

  return { percentage, approved };
}

whitelistRouter.get('/applications', async (req, res) => {
  const applications = await prisma.whitelistApplication.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ applications });
});

whitelistRouter.post('/apply', async (req, res) => {
  const parsed = applySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Dados inválidos', errors: parsed.error.flatten() });
  }

  const { mode, answers } = parsed.data;

  const form = await prisma.whitelistForm.upsert({
    where: { id: 1 },
    update: {},
    create: getDefaultWhitelistFormData(),
  });

  let status: WhitelistStatus = WhitelistStatus.PENDING;
  let score: number | null = null;

  if (mode === WhitelistMode.OBJECTIVE) {
    const objectiveQuestions = parseObjectiveQuestions(form.objectiveQuestions);
    const evaluation = evaluateObjectiveAnswers(objectiveQuestions, answers, form.autoApprovalScore);
    score = evaluation.percentage;
    if (evaluation.approved) {
      status = WhitelistStatus.AUTO_APPROVED;
    }
  }

  const application = await prisma.whitelistApplication.create({
    data: {
      userId: req.user!.id,
      mode,
      answers,
      status,
      score,
    },
  });

  if (application.status === WhitelistStatus.AUTO_APPROVED) {
    const settings = await getDiscordSettings();
    if (settings.whitelistRoleId && req.user?.profile?.discordId) {
      await assignRolesToMember(req.user.profile.discordId, [settings.whitelistRoleId]);
    }
  }

  res.status(201).json({ application });
});
