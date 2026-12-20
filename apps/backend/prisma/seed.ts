import { PrismaClient } from '@prisma/client';

import { hashPassword } from '../src/utils/password.js';

const prisma = new PrismaClient();

async function main() {
  await prisma.siteCustomization.upsert({
    where: { id: 1 },
    update: {},
    create: {
      siteName: 'Cidade RP Exemplo',
      heroTitle: 'Sua próxima história começa aqui',
      heroSubtitle: 'Entre, faça sua whitelist e garanta seus benefícios VIP em poucos cliques.',
      announcementText: 'Sistema completo integrado ao Discord e servidor FiveM.',
    },
  });

  await prisma.paymentSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      manualPaymentEnabled: true,
    },
  });

  await prisma.discordConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {},
  });

  await prisma.whitelistForm.upsert({
    where: { id: 1 },
    update: {},
    create: {
      autoApprovalScore: 70,
      objectiveQuestions: [
        {
          id: 'q1',
          question: 'Qual a capital do roleplay da sua cidade?',
          options: [
            { id: 'sp', label: 'São Paulo' },
            { id: 'rp', label: 'Roleplay City' },
            { id: 'ny', label: 'New York' },
          ],
          correctOptionIds: ['rp'],
          weight: 10,
        },
        {
          id: 'q2',
          question: 'Qual tecla abre o menu de interação no servidor?',
          options: [
            { id: 'f1', label: 'F1' },
            { id: 'f2', label: 'F2' },
            { id: 'f3', label: 'F3' },
          ],
          correctOptionIds: ['f2'],
          weight: 10,
        },
      ],
      subjectiveQuestions: [
        {
          id: 'historia',
          question: 'Conte um pouco da história do seu personagem principal.',
        },
        {
          id: 'motivacao',
          question: 'Qual sua motivação para jogar na nossa cidade?',
        },
      ],
    },
  });

  await prisma.vipPlan.upsert({
    where: { slug: 'vip-prime' },
    update: {},
    create: {
      name: 'VIP Prime',
      slug: 'vip-prime',
      description: 'Acesso prioritário, salário em dobro e fila preferencial.',
      priceCents: 2990,
      currency: 'BRL',
      durationDays: 30,
      benefits: ['Fila preferencial', 'Salário x2', 'Tag exclusiva no Discord'],
    },
  });

  const adminPassword = await hashPassword('admin123');

  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      displayName: 'Administrador',
      passwordHash: adminPassword,
      isAdmin: true,
      isStaff: true,
    },
  });

  await prisma.newsPost.createMany({
    data: [
      {
        title: 'Sistema pronto para vender',
        content:
          'Personalize cores, logotipo, whitelist e planos VIP diretamente pelo painel administrativo.',
        isPublished: true,
        visibility: 'PUBLIC',
        publishedAt: new Date(),
      },
      {
        title: 'Integração com Discord',
        content:
          'Vincule o bot do Discord para liberar cargos automaticamente quando o jogador passa na whitelist ou recebe um VIP.',
        isPublished: true,
        visibility: 'MEMBERS',
        publishedAt: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
