import { Router } from 'express';
import { relations, SparkError } from '../services/spark/relations.js';

export function createSparkRouter(db,requireUser) {
  const router = Router();
  const service = relations(db);
  const handle = fn => (req,res,next) => {
    res.set('Cache-Control','private, no-store');
    try {
      res.json(fn(req));
    } catch (error) {
      if (!(error instanceof SparkError)) return next(error);
      res.status(409).json({ok:false,error:error.message,message:error.message});
    }
  };
  router.get('/spark/status',requireUser,handle(service.status));
  router.post('/spark/action',requireUser,handle(service.action));
  return router;
}
