import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

// Server-side client. The secret key bypasses Row Level Security, so routes
// must do their own authorization checks. Don't sign users in on this shared client.
export const supabase = createClient(env.supabaseUrl, env.supabaseSecretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
