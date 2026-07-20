import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import passport from 'passport';
import { authService } from '../services/auth.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router: Router = Router();

const registerSchema = z.object({
  email: z.string().email('Invalid email').max(255),
  username: z.string().min(2, 'Username must be at least 2 characters').max(50),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/register', validateBody(registerSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, username, password } = req.body;
    const result = await authService.register(email, username, password);
    res.status(201).json({ status: 'success', data: result });
  } catch (err) {
    next(err);
  }
});

router.post('/login', validateBody(loginSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    res.json({ status: 'success', data: result });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, (req: Request, res: Response) => {
  const user = req.user as Express.User;
  res.json({
    status: 'success',
    data: {
      id: user.id,
      email: user.email,
      username: user.username,
      avatar: user.avatar,
      provider: user.provider,
    },
  });
});

router.get('/oauth/:provider', (req: Request, res: Response, next: NextFunction) => {
  const { provider } = req.params;

  const validProviders = ['google', 'github', 'discord'];
  if (!validProviders.includes(provider)) {
    res.status(400).json({ status: 'error', message: `Unsupported provider: ${provider}` });
    return;
  }

  const authenticator = passport.authenticate(provider, {
    session: false,
    scope:
      provider === 'discord'
        ? ['identify', 'email']
        : provider === 'github'
          ? ['user:email']
          : ['profile', 'email'],
  });

  authenticator(req, res, next);
});

router.get(
  '/oauth/:provider/callback',
  (req: Request, res: Response, next: NextFunction) => {
    const { provider } = req.params;

    const validProviders = ['google', 'github', 'discord'];
    if (!validProviders.includes(provider)) {
      res.status(400).json({ status: 'error', message: `Unsupported provider: ${provider}` });
      return;
    }

    passport.authenticate(provider, { session: false, failWithError: true }, async (err: Error | null, user: Express.User | false) => {
      if (err) {
        next(err);
        return;
      }
      if (!user) {
        res.status(401).json({ status: 'error', message: 'OAuth authentication failed' });
        return;
      }

      try {
        const typedUser = user as { id: string; email: string; username: string; avatar: string | null; provider: string };
        const result = await authService.handleOAuth(
          typedUser.provider.toUpperCase() as 'GOOGLE' | 'GITHUB' | 'DISCORD',
          {
            id: typedUser.id,
            email: typedUser.email,
            username: typedUser.username,
            avatar: typedUser.avatar,
          }
        );
        res.json({ status: 'success', data: result });
      } catch (oauthErr) {
        next(oauthErr);
      }
    })(req, res, next);
  }
);

router.post('/logout', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as Express.User;
    await authService.logout(user.id);
    res.json({ status: 'success', message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
