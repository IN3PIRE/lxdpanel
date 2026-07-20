import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import {
  findUserByEmail,
  createUser,
  findUserByProvider,
  updateUser,
  createSession,
  deleteUserSessions,
} from '../models/index.js';
import { AppError } from '../middleware/error.js';
import { Provider } from '@prisma/client';

interface TokenPayload {
  sub: string;
  email: string;
}

interface AuthResult {
  user: {
    id: string;
    email: string;
    username: string;
    avatar: string | null;
    provider: string;
  };
  token: string;
}

export class AuthService {
  async register(email: string, username: string, password: string): Promise<AuthResult> {
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await findUserByEmail(normalizedEmail);
    if (existing) {
      throw new AppError('Email already registered', 409);
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await createUser({
      email: normalizedEmail,
      username: username.trim(),
      password: hashedPassword,
      provider: Provider.LOCAL,
    });

    const token = this.generateToken(user);
    await this.persistSession(user.id, token);

    return {
      user: { id: user.id, email: user.email, username: user.username, avatar: user.avatar, provider: user.provider },
      token,
    };
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await findUserByEmail(normalizedEmail);

    if (!user || !user.password) {
      throw new AppError('Invalid email or password', 401);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401);
    }

    const token = this.generateToken(user);
    await this.persistSession(user.id, token);

    return {
      user: { id: user.id, email: user.email, username: user.username, avatar: user.avatar, provider: user.provider },
      token,
    };
  }

  async handleOAuth(provider: Provider, profile: {
    id: string;
    email: string;
    username: string;
    avatar: string | null;
  }): Promise<AuthResult> {
    let user = await findUserByProvider(provider, profile.id);

    if (user) {
      user = await updateUser(user.id, {
        email: profile.email,
        username: profile.username,
        avatar: profile.avatar ?? undefined,
      });
    } else {
      const existingEmail = await findUserByEmail(profile.email);
      if (existingEmail) {
        throw new AppError('Email already registered with a different provider', 409);
      }

      user = await createUser({
        email: profile.email,
        username: profile.username,
        avatar: profile.avatar ?? undefined,
        provider,
        providerId: profile.id,
      });
    }

    const token = this.generateToken(user);
    await this.persistSession(user.id, token);

    return {
      user: { id: user.id, email: user.email, username: user.username, avatar: user.avatar, provider: user.provider },
      token,
    };
  }

  generateToken(user: { id: string; email: string }): string {
    const payload: TokenPayload = {
      sub: user.id,
      email: user.email,
    };

    return jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as string & jwt.SignOptions['expiresIn'],
    });
  }

  validateToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, config.jwtSecret) as TokenPayload;
    } catch {
      throw new AppError('Invalid or expired token', 401);
    }
  }

  async logout(userId: string): Promise<void> {
    await deleteUserSessions(userId);
  }

  private async persistSession(userId: string, token: string): Promise<void> {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await createSession({
      userId,
      token,
      expiresAt,
    });
  }
}

export const authService = new AuthService();
