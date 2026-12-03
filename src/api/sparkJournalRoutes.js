import { createSparkAlbumRouter } from "./sparkAlbumRoutes.js";
import { Router } from 'express';

import {
  createJournalStore,
  JournalError
} from '../database/sparkJournal.js';

export function createSparkJournalRouter(db,requireUser) {
  const router = Router();
  const journal = createJournalStore(db);

  const base = '/spark/journal';

  router.use(base,(req,res,next) => {
    res.set('Cache-Control','private, no-store');
    next();
  },requireUser);

  router.use(createSparkAlbumRouter(db,journal));

  function handle(fn) {
    return (req,res) => {
      try {
        const user = journal.actor(req);
        return res.json(fn(req,user));

      } catch (err) {
        if (err instanceof JournalError) {
          return res.status(err.status).json({
            ok:false,
            message:err.message
          });
        }

        console.error('[Spark Journal]',err.code || 'ERROR');

        return res.status(500).json({
          ok:false,
          message:'Journal sedang mengalami gangguan.'
        });
      }
    };
  }

  router.get(base+'/pairs',handle((req,user) => ({
    ok:true,
    pairs:journal.list(user)
  })));

  router.get(base+'/:pairId',handle((req,user) => ({
    ok:true,
    ...journal.state(user,req.params.pairId)
  })));

  router.post(
    base+'/:pairId/consent',
    handle((req,user) => ({
      ok:true,
      ...journal.consent(
        user,req.params.pairId,req.body?.allow
      )
    }))
  );

  router.post(
    base+'/:pairId/entries',
    handle((req,user) => ({
      ok:true,
      ...journal.add(
        user,req.params.pairId,req.body
      )
    }))
  );

  router.delete(
    base+'/:pairId/entries/:entryId',
    handle((req,user) =>
      journal.remove(
        user,req.params.pairId,req.params.entryId
      )
    )
  );


  router.get(
    base+'/:pairId/recap',
    handle((req,user) => {
      const state = journal.state(
        user,req.params.pairId,false
      );

      if (!state.active) {
        return {ok:true,active:false};
      }

      const notes = db.prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN kind='note'
            THEN 1 ELSE 0 END) AS notes,
          SUM(CASE WHEN kind='capsule'
            THEN 1 ELSE 0 END) AS capsules
        FROM spark_journal_entries
        WHERE pair_id=?
      `).get(state.pairId);

      const photos = db.prepare(`
        SELECT COUNT(*) AS total
        FROM spark_journal_photos
        WHERE pair_id=?
      `).get(state.pairId);

      const targets = [3,7,14,30,60,100];

      return {
        ok:true,
        active:true,
        pairId:state.pairId,
        petName:state.petName,
        partner:state.partner,
        streak:state.streak,
        notes:notes.notes || 0,
        capsules:notes.capsules || 0,
        photos:photos.total,
        milestones:targets.map(days => ({
          days,
          reached:state.streak >= days
        }))
      };
    })
  );

  return router;
}
