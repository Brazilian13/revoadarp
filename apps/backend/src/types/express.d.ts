import type { User } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        isAdmin: boolean;
        isStaff: boolean;
        profile?: Pick<
          User,
          | 'id'
          | 'username'
          | 'displayName'
          | 'discordId'
          | 'discordUsername'
          | 'avatarUrl'
          | 'lastCharacterName'
        >;
      };
    }
  }
}

export {};
