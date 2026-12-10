import dotenv from 'dotenv';
import { afterAll, beforeAll } from 'vitest';

dotenv.config();
process.env.NODE_ENV = 'test';

import { prisma } from '../src/config/prisma';
import { redis } from '../src/config/redis';

beforeAll(async () => {
  if (redis.status === 'wait') {
    try {
      await redis.connect();
    } catch {
      // Allow tests to continue if Redis is not running in an environment
    }
  }
});

afterAll(async () => {
  await prisma.$disconnect();
  if (redis.status !== 'end') {
    redis.disconnect();
  }
});
