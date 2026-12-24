import { Router } from 'express';

export function createHealthRouter({ checkDatabase }) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Fails if Supabase is unreachable, the key is wrong or the table is missing.
  router.get('/db', async (req, res) => {
    try {
      await checkDatabase();
      res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
      console.error('Database health check failed:', error.message);
      res.status(503).json({ status: 'error', database: 'unavailable' });
    }
  });

  return router;
}
