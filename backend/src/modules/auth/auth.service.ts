import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../../database/data-source';
import { User } from '../../entities/User';
import { RefreshToken } from '../../entities/RefreshToken';
import { UserPreference } from '../../entities/UserPreference';
import { Collection } from '../../entities/Collection';
import { env } from '../../config/env';
import { sha256 } from '../../utils/crypto';
import { AppError } from '../../middleware/error.middleware';

const DEFAULT_COLLECTIONS = [
  { name: 'GATE Preparation', description: 'CS fundamentals, PYQs, and formula sheets' },
  { name: 'Artificial Intelligence', description: 'ML, deep learning, and neural architectures' },
  { name: 'LLM Engineering', description: 'RAG, fine-tuning, inference, and agents' },
  { name: 'System Design', description: 'Scalability, distributed systems, and trade-offs' },
  { name: 'FDE Preparation', description: 'Forward Deployed Engineer scenarios & APIs' },
  { name: 'Backend Development', description: 'Node.js, Python, PostgreSQL, and security' },
  { name: 'Research', description: 'Saved AI papers and technical breakthroughs' },
];

function signAccessToken(user: User): string {
  return jwt.sign({ sub: user.id, email: user.email }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

async function createRefreshToken(
  userId: string,
  userAgent?: string,
  ipAddress?: string
): Promise<string> {
  const raw = crypto.randomBytes(48).toString('hex');
  const tokenHash = sha256(raw);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const repo = AppDataSource.getRepository(RefreshToken);
  await repo.save(
    repo.create({
      userId,
      tokenHash,
      expiresAt,
      userAgent: userAgent?.slice(0, 250) || null,
      ipAddress: ipAddress?.slice(0, 60) || null,
    })
  );
  return raw;
}

export async function signupUser(input: {
  email: string;
  password: string;
  displayName: string;
  userAgent?: string;
  ipAddress?: string;
}) {
  const userRepo = AppDataSource.getRepository(User);
  const email = input.email.toLowerCase().trim();

  const existing = await userRepo.findOne({ where: { email } });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await userRepo.save(
    userRepo.create({
      email,
      passwordHash,
      displayName: input.displayName.trim(),
    })
  );

  const prefRepo = AppDataSource.getRepository(UserPreference);
  const preferences = await prefRepo.save(
    prefRepo.create({
      userId: user.id,
      defaultProvider: env.DEFAULT_AI_PROVIDER,
      defaultModel:
        env.DEFAULT_AI_PROVIDER === 'gemini'
          ? env.DEFAULT_GEMINI_MODEL
          : env.DEFAULT_OPENROUTER_MODEL,
    })
  );

  const colRepo = AppDataSource.getRepository(Collection);
  await colRepo.save(
    DEFAULT_COLLECTIONS.map((c) => colRepo.create({ userId: user.id, ...c }))
  );

  const accessToken = signAccessToken(user);
  const refreshToken = await createRefreshToken(user.id, input.userAgent, input.ipAddress);

  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      createdAt: user.createdAt,
    },
    preferences,
    accessToken,
    refreshToken,
  };
}

export async function loginUser(input: {
  email: string;
  password: string;
  userAgent?: string;
  ipAddress?: string;
}) {
  const userRepo = AppDataSource.getRepository(User);
  const email = input.email.toLowerCase().trim();

  const user = await userRepo
    .createQueryBuilder('u')
    .addSelect('u.passwordHash')
    .where('u.email = :email', { email })
    .getOne();

  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const prefRepo = AppDataSource.getRepository(UserPreference);
  let preferences = await prefRepo.findOne({ where: { userId: user.id } });
  if (!preferences) {
    preferences = await prefRepo.save(prefRepo.create({ userId: user.id }));
  }

  const accessToken = signAccessToken(user);
  const refreshToken = await createRefreshToken(user.id, input.userAgent, input.ipAddress);

  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      createdAt: user.createdAt,
    },
    preferences,
    accessToken,
    refreshToken,
  };
}

export async function rotateRefreshToken(
  rawToken: string,
  userAgent?: string,
  ipAddress?: string
) {
  const repo = AppDataSource.getRepository(RefreshToken);
  const tokenHash = sha256(rawToken);
  const existing = await repo.findOne({ where: { tokenHash }, relations: ['user'] });

  if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
    if (existing && existing.revokedAt) {
      // Reuse detected — revoke all user tokens
      await repo.update({ userId: existing.userId }, { revokedAt: new Date() });
    }
    throw new AppError('Invalid or expired refresh token.', 401, 'INVALID_REFRESH_TOKEN');
  }

  existing.revokedAt = new Date();
  await repo.save(existing);

  const accessToken = signAccessToken(existing.user);
  const newRefreshToken = await createRefreshToken(existing.userId, userAgent, ipAddress);

  return { accessToken, refreshToken: newRefreshToken };
}

export async function revokeRefreshToken(rawToken?: string) {
  if (!rawToken) return;
  const repo = AppDataSource.getRepository(RefreshToken);
  await repo.update({ tokenHash: sha256(rawToken) }, { revokedAt: new Date() });
}
