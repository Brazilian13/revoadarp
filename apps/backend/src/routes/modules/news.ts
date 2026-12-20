import { Router } from 'express';
import { NewsVisibility } from '@prisma/client';

import { prisma } from '../../config/prisma.js';

export const newsRouter = Router();

function getVisibilityFilter(role: 'PUBLIC' | 'MEMBERS' | 'ADMINS'): NewsVisibility[] {
  switch (role) {
    case 'ADMINS':
      return ['PUBLIC', 'MEMBERS', 'ADMINS'] as NewsVisibility[];
    case 'MEMBERS':
      return ['PUBLIC', 'MEMBERS'] as NewsVisibility[];
    default:
      return ['PUBLIC'] as NewsVisibility[];
  }
}

newsRouter.get('/', async (req, res) => {
  const visibility = getVisibilityFilter(
    req.user?.isAdmin || req.user?.isStaff ? 'ADMINS' : req.user ? 'MEMBERS' : 'PUBLIC',
  );

  const posts = await prisma.newsPost.findMany({
    where: {
      isPublished: true,
      visibility: { in: visibility },
    },
    orderBy: { publishedAt: 'desc' },
    take: 12,
  });

  res.json({ posts });
});

newsRouter.get('/:id', async (req, res) => {
  const post = await prisma.newsPost.findUnique({ where: { id: req.params.id } });

  if (!post || !post.isPublished) {
    return res.status(404).json({ message: 'Notícia não encontrada' });
  }

  const visibility = getVisibilityFilter(
    req.user?.isAdmin || req.user?.isStaff ? 'ADMINS' : req.user ? 'MEMBERS' : 'PUBLIC',
  );

  if (!visibility.includes(post.visibility)) {
    return res.status(403).json({ message: 'Você não tem acesso a esta notícia' });
  }

  res.json({ post });
});
