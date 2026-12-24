import express, { Router } from 'express';
import { validationError } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';

function parseCredentials(body) {
  const { email, password } = body ?? {};
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    throw validationError('Email and password are required.');
  }
  return { email: email.trim(), password };
}

export function createAuthRouter({ auth, getUser, itemsForToken }) {
  const router = Router();

  router.use(express.json());
  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store'); // Responses contain tokens.
    next();
  });

  router.post('/register', async (req, res) => {
    res.status(201).json(await auth.register(parseCredentials(req.body)));
  });

  router.post('/login', async (req, res) => {
    res.json(await auth.login(parseCredentials(req.body)));
  });

  router.post('/refresh', async (req, res) => {
    const refreshToken = req.body?.refreshToken;
    if (typeof refreshToken !== 'string' || !refreshToken) {
      throw validationError('refreshToken is required.');
    }
    res.json(await auth.refresh(refreshToken));
  });

  router.post('/logout', requireAuth({ getUser, itemsForToken }), async (req, res) => {
    await auth.logout(req.accessToken);
    res.json({ message: 'Logged out' });
  });

  return router;
}
