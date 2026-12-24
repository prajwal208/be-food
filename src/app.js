import express from 'express';
import { ApiError, notFound, validationError } from './errors.js';
import { createHealthRouter } from './routes/health.js';
import { createItemsRouter } from './routes/items.js';

// Dependencies are passed in so tests can run without Firebase or Supabase.
export function createApp({ verifyIdToken, items }) {
  const app = express();

  app.use('/health', createHealthRouter({ items }));
  app.use('/api/v1/items', createItemsRouter({ verifyIdToken, items }));

  app.use(() => {
    throw notFound('Route not found.');
  });

  // Express identifies error handlers by their four arguments.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    let error = err;
    // Malformed or oversized JSON bodies, and malformed URLs.
    if (!(err instanceof ApiError) && err.status >= 400 && err.status < 500) {
      error = validationError('The request is not valid.');
    }
    if (error instanceof ApiError) {
      return res.status(error.status).json({ error: error.code, message: error.message });
    }

    console.error(err);
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Something went wrong.' });
  });

  return app;
}
