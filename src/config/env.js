
import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().default(5000),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1),

  GEMINI_API_KEY: z.string().optional(),
  GROQ_API_KEY: z.string().optional(),
  GEMINI_CHAT_MODEL: z.string().default('gemini-2.5-flash'),
  GEMINI_IMAGE_MODEL: z.string().default('gemini-2.5-flash-image'),

  CLOUDFLARE_ACCOUNT_ID: z.string().optional(),
  CLOUDFLARE_API_TOKEN: z.string().optional(),
  CLOUDFLARE_IMAGE_MODEL: z.string().default('@cf/black-forest-labs/flux-1-schnell'),

  VISUALIZATION_ENABLED: z.enum(['true', 'false']).default('true'),
  GENERATED_IMAGE_DIR: z.string().default(process.env.VERCEL ? '/tmp/iitm-ai-tutor/generated-images' : './generated-images'),

  GROQ_CHAT_MODEL: z.string().default('llama-3.3-70b-versatile'),
  GEMINI_EMBEDDING_MODEL: z.string().default('gemini-embedding-001'),
  EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(768),

  AI_DEFAULT_PROVIDER: z.enum(['gemini', 'groq']).default('gemini'),
  AI_FALLBACK_PROVIDER: z.enum(['gemini', 'groq']).default('groq'),

  INGESTION_API_KEY: z.string().optional(),
  UPLOAD_DIR: z.string().default(process.env.VERCEL ? '/tmp/iitm-ai-tutor/uploads' : './uploads'),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(25),
  CHUNK_SIZE_CHARS: z.coerce.number().int().positive().default(1200),
  CHUNK_OVERLAP_CHARS: z.coerce.number().int().nonnegative().default(180),
  TOP_K: z.coerce.number().int().positive().default(6)
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    'Invalid environment configuration:',
    parsed.error.flatten().fieldErrors
  );
  process.exit(1);
}

export const env = parsed.data;
