import { PrismaClient } from '@prisma/client';

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      'Neon PostgreSQL is not configured. Set DATABASE_URL (and DIRECT_URL for migrations) in your environment variables to persist and share scenarios.'
    );
    this.name = 'DatabaseNotConfiguredError';
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __cloudwisePrisma: PrismaClient | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

/**
 * Returns a singleton PrismaClient to prevent exhausting Neon serverless connections
 * across Next.js hot reloads and serverless invocations.
 */
export function getPrisma(): PrismaClient {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }

  if (!globalThis.__cloudwisePrisma) {
    globalThis.__cloudwisePrisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  return globalThis.__cloudwisePrisma;
}
