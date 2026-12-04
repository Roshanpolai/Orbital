import { NextFunction, Request, Response } from 'express';
import { redis } from '../config/redis';
import { AppError } from '../utils/appError';

interface RateLimitOptions {
  keyPrefix: string;
  maxRequests: number;
  windowSeconds: number;
}

/**
 * Per-user Redis fixed-window rate limiter.
 * Falls back gracefully if Redis is unavailable so requests aren't blocked by infra hiccups.
 */
export function createUserRateLimiter(options: RateLimitOptions) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id;
    if (!userId) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    }

    if (redis.status !== 'ready') {
      return next();
    }

    try {
      const key = `ratelimit:${options.keyPrefix}:${userId}`;
      const count = await redis.incr(key);

      if (count === 1) {
        await redis.expire(key, options.windowSeconds);
      }

      const ttl = await redis.ttl(key);
      const remaining = Math.max(0, options.maxRequests - count);

      res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(remaining));
      if (ttl > 0) {
        res.setHeader('X-RateLimit-Reset', String(ttl));
      }

      if (count > options.maxRequests) {
        if (ttl > 0) {
          res.setHeader('Retry-After', String(ttl));
        }
        return next(
          new AppError(
            429,
            'RATE_LIMIT_EXCEEDED',
            `AI rate limit exceeded. Please wait ${ttl > 0 ? ttl : options.windowSeconds} seconds and try again.`
          )
        );
      }

      next();
    } catch (err) {
      console.warn('Rate limiter Redis error:', err instanceof Error ? err.message : err);
      next();
    }
  };
}
