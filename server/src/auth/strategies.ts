import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as GitHubStrategy } from 'passport-github2';
import { Strategy as DiscordStrategy } from 'passport-discord';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { findUserByEmail, findUserById, findUserByProvider, createUser, updateUser } from '../models/index.js';
import { AppError } from '../middleware/error.js';
import { Provider } from '@prisma/client';

export const localStrategy = new LocalStrategy(
  {
    usernameField: 'email',
    passwordField: 'password',
  } as any,
  async (email: string, password: string, done: (error: any, user?: any, options?: any) => void) => {
    try {
      const user = await findUserByEmail(email.toLowerCase().trim());
      if (!user) {
        return done(null, false, { message: 'Invalid email or password' });
      }
      if (!user.password) {
        return done(null, false, { message: 'This account uses OAuth. Please sign in with the appropriate provider.' });
      }
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return done(null, false, { message: 'Invalid email or password' });
      }
      return done(null, {
        id: user.id,
        email: user.email,
        username: user.username,
        avatar: user.avatar,
        provider: user.provider,
      });
    } catch (err) {
      return done(err);
    }
  }
);

interface JwtPayload {
  sub: string;
  email: string;
}

export const jwtStrategy = new JwtStrategy(
  {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: config.jwtSecret,
  },
  async (payload: JwtPayload, done: (error: any, user?: any) => void) => {
    try {
      const user = await findUserById(payload.sub);
      if (!user) {
        return done(null, false);
      }
      return done(null, {
        id: user.id,
        email: user.email,
        username: user.username,
        avatar: user.avatar,
        provider: user.provider,
      });
    } catch (err) {
      return done(err);
    }
  }
);

async function findOrCreateOAuthUser(
  provider: Provider,
  providerId: string,
  email: string,
  username: string,
  avatar: string | null
) {
  let user = await findUserByProvider(provider, providerId);
  if (user) {
    user = await updateUser(user.id, { email, username, avatar: avatar ?? undefined });
    return user;
  }

  const existingEmail = await findUserByEmail(email);
  if (existingEmail) {
    throw new AppError('Email already registered with a different provider', 409);
  }

  user = await createUser({
    email,
    username,
    avatar: avatar ?? undefined,
    provider,
    providerId,
  });
  return user;
}

function formatOAuthProfile(user: { id: string; email: string; username: string; avatar: string | null; provider: string }) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    avatar: user.avatar,
    provider: user.provider,
  };
}

export const googleStrategy = new GoogleStrategy(
  {
    clientID: config.googleClientId,
    clientSecret: config.googleClientSecret,
    callbackURL: '/api/auth/oauth/google/callback',
  } as any,
  async (_accessToken: string, _refreshToken: string, profile: any, done: (error: any, user?: any) => void) => {
    try {
      const email = profile.emails?.[0]?.value;
      if (!email) {
        return done(new AppError('No email returned from Google', 400));
      }
      const user = await findOrCreateOAuthUser(
        Provider.GOOGLE,
        profile.id,
        email,
        profile.displayName || email.split('@')[0],
        profile.photos?.[0]?.value ?? null
      );
      return done(null, formatOAuthProfile(user));
    } catch (err) {
      return done(err);
    }
  }
);

export const githubStrategy = new GitHubStrategy(
  {
    clientID: config.githubClientId,
    clientSecret: config.githubClientSecret,
    callbackURL: '/api/auth/oauth/github/callback',
    scope: ['user:email'],
  } as any,
  async (_accessToken: string, _refreshToken: string, profile: any, done: (error: any, user?: any) => void) => {
    try {
      const email = profile.emails?.[0]?.value ?? `${profile.id}@github.local`;
      const user = await findOrCreateOAuthUser(
        Provider.GITHUB,
        profile.id,
        email,
        profile.displayName || profile.username || email.split('@')[0],
        profile.photos?.[0]?.value ?? null
      );
      return done(null, formatOAuthProfile(user));
    } catch (err) {
      return done(err);
    }
  }
);

export const discordStrategy = new DiscordStrategy(
  {
    clientID: config.discordClientId,
    clientSecret: config.discordClientSecret,
    callbackURL: '/api/auth/oauth/discord/callback',
    scope: ['identify', 'email'],
  } as any,
  async (_accessToken: string, _refreshToken: string, profile: any, done: (error: any, user?: any) => void) => {
    try {
      const email = profile.emails?.[0]?.value;
      if (!email) {
        return done(new AppError('No email returned from Discord', 400));
      }
      const user = await findOrCreateOAuthUser(
        Provider.DISCORD,
        profile.id,
        email,
        profile.displayName || profile.username || email.split('@')[0],
        profile.photos?.[0]?.value ?? null
      );
      return done(null, formatOAuthProfile(user));
    } catch (err) {
      return done(err);
    }
  }
);
