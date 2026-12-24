import { unauthorized } from '../errors.js';

const TOKEN_ERRORS = new Set(['auth/argument-error', 'auth/id-token-expired']);

// Sets req.userId from the verified Firebase token, the only trusted source of identity.
export const requireAuth = (verifyIdToken) => async (req, res, next) => {
  const token = req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) throw unauthorized();

  try {
    req.userId = (await verifyIdToken(token)).uid;
  } catch (error) {
    if (!TOKEN_ERRORS.has(error.code)) throw error;
    // Firebase also uses argument-error when it cannot fetch its public keys.
    console.warn('ID token rejected:', error.message);
    throw unauthorized();
  }
  next();
};
