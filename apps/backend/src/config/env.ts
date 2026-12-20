import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().default(4000),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(8),
    FRONTEND_URL: z.string().min(1),
    CORS_ORIGIN: z.string().optional(),
    DISCORD_CLIENT_ID: z.string().optional(),
    DISCORD_CLIENT_SECRET: z.string().optional(),
    DISCORD_REDIRECT_URI: z.string().optional(),
    DISCORD_REQUIRED_GUILD_ID: z.string().optional(),
    DISCORD_BOT_TOKEN: z.string().optional(),
    DISCORD_ADMIN_ROLE_IDS: z.string().optional(),
    DISCORD_VIP_ROLE_IDS: z.string().optional(),
    DISCORD_WHITELIST_ROLE_ID: z.string().optional(),
    FIVEM_DELIVERY_WEBHOOK: z.string().optional(),
    FIVEM_DELIVERY_SECRET: z.string().optional(),
  })
  .transform((values) => ({
    ...values,
    DISCORD_ADMIN_ROLE_IDS: values.DISCORD_ADMIN_ROLE_IDS?.split(',').map((v) => v.trim()).filter(Boolean) ?? [],
    DISCORD_VIP_ROLE_IDS: values.DISCORD_VIP_ROLE_IDS?.split(',').map((v) => v.trim()).filter(Boolean) ?? [],
  }));

type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;

export function loadEnv(): Env {
  if (!cachedEnv) {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
      console.error('❌ Variáveis de ambiente inválidas', parsed.error.format());
      throw new Error('Falha ao carregar variáveis de ambiente');
    }

    cachedEnv = parsed.data;
  }

  return cachedEnv;
}
