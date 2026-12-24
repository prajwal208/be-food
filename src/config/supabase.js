import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

export function createAuthClient() {
  return createClient(env.supabaseUrl, env.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Admin client: the secret key bypasses Row Level Security. Use it only to
// verify tokens, log out and check health, never to read or write user data or
// to sign users in.
export const supabase = createAuthClient();

// Acts as the signed-in user, so Row Level Security applies to every query.
export const createUserClient = (token) =>
  createClient(env.supabaseUrl, env.supabaseSecretKey, { accessToken: async () => token });
