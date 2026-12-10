import crypto from 'crypto';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { redis } from '../config/redis';
import { AppError } from '../utils/appError';
import { hashPassword, verifyPassword } from '../utils/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { sendPasswordResetEmail } from './email.service';

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
};

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function registerUser(input: { name: string; email: string; password: string }) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
  }

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
    },
    select: safeUserSelect,
  });

  const accessToken = signAccessToken(user.id, user.email);
  const refreshToken = signRefreshToken(user.id, user.email);

  return { user, accessToken, refreshToken };
}

export async function loginUser(input: { email: string; password: string }) {
  const userRecord = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!userRecord) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (!userRecord.passwordHash) {
    throw new AppError(
      401,
      'GOOGLE_AUTH_ONLY',
      'This account uses Google Sign-In. Continue with Google or reset your password.'
    );
  }

  const isValid = await verifyPassword(input.password, userRecord.passwordHash);
  if (!isValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const accessToken = signAccessToken(userRecord.id, userRecord.email);
  const refreshToken = signRefreshToken(userRecord.id, userRecord.email);

  const user = {
    id: userRecord.id,
    name: userRecord.name,
    email: userRecord.email,
    avatarUrl: userRecord.avatarUrl,
    createdAt: userRecord.createdAt,
    updatedAt: userRecord.updatedAt,
  };

  return { user, accessToken, refreshToken };
}

export async function revokeRefreshToken(refreshToken: string) {
  if (redis.status !== 'ready') return;
  try {
    const tokenHash = hashToken(refreshToken);
    // Keep revocation entry for 7 days (matching refresh token lifetime)
    await redis.set(`revoked:refresh:${tokenHash}`, '1', 'EX', 7 * 24 * 60 * 60);
  } catch (err) {
    console.warn('Failed to revoke refresh token in Redis:', err instanceof Error ? err.message : err);
  }
}

export async function refreshAccessToken(refreshToken: string) {
  if (redis.status === 'ready') {
    const tokenHash = hashToken(refreshToken);
    const revoked = await redis.get(`revoked:refresh:${tokenHash}`);
    if (revoked) {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token has been revoked');
    }
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: safeUserSelect,
  });

  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'User account no longer exists');
  }

  const accessToken = signAccessToken(user.id, user.email);
  return { user, accessToken };
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true },
  });

  // Always return the same generic message to prevent email enumeration
  const baseResponse = {
    message: 'If an account exists with that email, a password reset link has been sent.',
  };

  if (!user) {
    return baseResponse;
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetToken: hashedToken,
      resetTokenExpiresAt: expiresAt,
    },
  });

  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${rawToken}`;
  await sendPasswordResetEmail(user.email, resetUrl);

  if (env.NODE_ENV === 'development') {
    console.log(`[DEV Password Reset] ${user.email}: ${resetUrl}`);
    return {
      ...baseResponse,
      devResetToken: rawToken,
    };
  }

  return baseResponse;
}

export async function resetPassword(input: { token: string; password: string }) {
  const hashedToken = hashToken(input.token);

  const user = await prisma.user.findFirst({
    where: {
      resetToken: hashedToken,
      resetTokenExpiresAt: {
        gt: new Date(),
      },
    },
    select: { id: true },
  });

  if (!user) {
    throw new AppError(400, 'INVALID_RESET_TOKEN', 'Password reset token is invalid or expired');
  }

  const passwordHash = await hashPassword(input.password);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetToken: null,
      resetTokenExpiresAt: null,
    },
  });

  return { message: 'Password has been reset successfully. You can now sign in.' };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  return user;
}

export async function updateUserProfile(
  userId: string,
  input: { name?: string; avatarUrl?: string | null }
) {
  const data: { name?: string; avatarUrl?: string | null } = {};
  if (input.name !== undefined) {
    data.name = input.name;
  }
  if (input.avatarUrl !== undefined) {
    data.avatarUrl = input.avatarUrl === '' ? null : input.avatarUrl;
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: safeUserSelect,
  });

  return user;
}

export async function loginOrCreateGoogleUser(input: {
  googleId: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
}) {
  const normalizedEmail = input.email.trim().toLowerCase();

  let user = await prisma.user.findFirst({
    where: {
      OR: [{ googleId: input.googleId }, { email: normalizedEmail }],
    },
    select: {
      ...safeUserSelect,
      googleId: true,
    },
  });

  if (user) {
    const needsUpdate = !user.googleId || (!user.avatarUrl && input.avatarUrl);
    if (needsUpdate) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId || input.googleId,
          avatarUrl: user.avatarUrl || input.avatarUrl || null,
        },
        select: {
          ...safeUserSelect,
          googleId: true,
        },
      });
    }
  } else {
    user = await prisma.user.create({
      data: {
        name: input.name.trim() || normalizedEmail.split('@')[0] || 'TeamFlow User',
        email: normalizedEmail,
        googleId: input.googleId,
        avatarUrl: input.avatarUrl || null,
        passwordHash: null,
      },
      select: {
        ...safeUserSelect,
        googleId: true,
      },
    });
  }

  const accessToken = signAccessToken(user.id, user.email);
  const refreshToken = signRefreshToken(user.id, user.email);

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    accessToken,
    refreshToken,
  };
}
