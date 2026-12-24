import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

// Admin client: the secret key bypasses Row Level Security. Use it only to
// verify tokens and check health, never to read or write user data.
export const supabase = createClient(env.supabaseUrl, env.supabaseSecretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Acts as the signed-in user, so Row Level Security applies to every query.
export const createUserClient = (token) =>
  createClient(env.supabaseUrl, env.supabaseSecretKey, { accessToken: async () => token });
