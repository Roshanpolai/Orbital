import dotenv from 'dotenv';
import { afterAll } from 'vitest';

dotenv.config();
process.env.NODE_ENV = 'test';

import { prisma } from '../src/config/prisma';
import { redis } from '../src/config/redis';

afterAll(async () => {
  await prisma.$disconnect();
  if (redis.status !== 'end') {
    redis.disconnect();
  }
});
