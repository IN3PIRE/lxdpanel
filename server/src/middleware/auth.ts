import { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { AppError } from './error.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    avatar: string | null;
    provider: string;
  };
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  passport.authenticate('jwt', { session: false }, (err: Error | null, user: Express.User | false) => {
    if (err) {
      return next(err);
    }
    if (!user) {
      return next(new AppError('Authentication required', 401));
    }
    (req as AuthenticatedRequest).user = user as AuthenticatedRequest['user'];
    next();
  })(req, res, next);
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  passport.authenticate('jwt', { session: false }, (err: Error | null, user: Express.User | false) => {
    if (err) {
      return next(err);
    }
    if (user) {
      (req as AuthenticatedRequest).user = user as AuthenticatedRequest['user'];
    }
    next();
  })(req, _res, next);
}
