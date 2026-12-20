import { Prisma } from '@prisma/client';

export function getDefaultWhitelistFormData(): Prisma.WhitelistFormCreateInput {
  return {
    objectiveQuestions: [] as Prisma.InputJsonValue,
    subjectiveQuestions: [] as Prisma.InputJsonValue,
    autoApprovalScore: 70,
  };
}
