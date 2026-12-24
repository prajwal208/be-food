import { unauthorized } from '../errors.js';

// Sets req.userId, req.accessToken and req.items from the token once Supabase Auth has verified it.
export const requireAuth = ({ getUser, itemsForToken }) => async (req, res, next) => {
  const token = req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) throw unauthorized();

  const { data, error } = await getUser(token);
  if (error) {
    // Anything else is an outage or a rate limit, not a bad token.
    if (error.status === 401 || error.status === 403) throw unauthorized();
    throw error;
  }

  req.userId = data.user.id;
  req.accessToken = token;
  req.items = itemsForToken(token);
  next();
};
