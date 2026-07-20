import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { validateBody, validateQuery, validateParams } from '../middleware/validate.js';
import { containerService } from '../services/container.js';

const router: Router = Router();

router.use(authenticate);

const createContainerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  image: z.string().optional(),
  cpu: z.number().int().min(1).max(16).optional(),
  memory: z.number().int().min(128).max(65536).optional(),
  disk: z.number().int().min(1).max(1000).optional(),
  template: z.string().optional(),
});

const listQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((v) => {
      const n = parseInt(v || '1', 10);
      return isNaN(n) ? 1 : Math.max(1, n);
    }),
  limit: z
    .string()
    .optional()
    .transform((v) => {
      const n = parseInt(v || '20', 10);
      return isNaN(n) ? 20 : Math.min(Math.max(1, n), 100);
    }),
});

const idParamsSchema = z.object({
  id: z.string().uuid('Invalid container ID'),
});

const logsQuerySchema = z.object({
  tail: z
    .string()
    .optional()
    .transform((v) => {
      const n = parseInt(v || '100', 10);
      return isNaN(n) ? 100 : Math.min(Math.max(1, n), 5000);
    }),
});

function getUserId(req: Request): string {
  const user = req.user as Express.User;
  return user.id;
}

router.get('/', validateQuery(listQuerySchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page, limit } = req.query as unknown as { page: number; limit: number };
    const result = await containerService.list(getUserId(req), page, limit);
    res.json({ status: 'success', data: result });
  } catch (err) {
    next(err);
  }
});

router.post('/', validateBody(createContainerSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const container = await containerService.create(getUserId(req), req.body);
    res.status(201).json({ status: 'success', data: container });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', validateParams(idParamsSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const container = await containerService.getById(getUserId(req), req.params.id);
    res.json({ status: 'success', data: container });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/start', validateParams(idParamsSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const container = await containerService.start(getUserId(req), req.params.id);
    res.json({ status: 'success', data: container });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/stop', validateParams(idParamsSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const container = await containerService.stop(getUserId(req), req.params.id);
    res.json({ status: 'success', data: container });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/restart', validateParams(idParamsSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const container = await containerService.restart(getUserId(req), req.params.id);
    res.json({ status: 'success', data: container });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', validateParams(idParamsSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await containerService.destroy(getUserId(req), req.params.id);
    res.json({ status: 'success', data: result });
  } catch (err) {
    next(err);
  }
});

router.get(
  '/:id/logs',
  validateParams(idParamsSchema),
  validateQuery(logsQuerySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { tail } = req.query as unknown as { tail: number };
      const logs = await containerService.getLogs(getUserId(req), req.params.id, tail);
      res.json({ status: 'success', data: { logs } });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/:id/stats', validateParams(idParamsSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await containerService.getStats(getUserId(req), req.params.id);
    res.json({ status: 'success', data: stats });
  } catch (err) {
    next(err);
  }
});

export default router;
