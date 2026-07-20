import passport from 'passport';
import { localStrategy, jwtStrategy, googleStrategy, githubStrategy, discordStrategy } from './strategies.js';

export function setupPassport(): void {
  passport.serializeUser((user: Express.User, done) => {
    done(null, (user as { id: string }).id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const { findUserById } = await import('../models/index.js');
      const user = await findUserById(id);
      if (user) {
        done(null, {
          id: user.id,
          email: user.email,
          username: user.username,
          avatar: user.avatar,
          provider: user.provider,
        });
      } else {
        done(null, false);
      }
    } catch (err) {
      done(err);
    }
  });

  passport.use(localStrategy);
  passport.use(jwtStrategy);
  passport.use('google', googleStrategy);
  passport.use('github', githubStrategy);
  passport.use('discord', discordStrategy);
}

export default passport;
