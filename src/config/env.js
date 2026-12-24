const required = ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'FIREBASE_PROJECT_ID'];
const missing = required.filter((name) => !process.env[name]);

if (missing.length > 0) {
  throw new Error(
    `Missing environment variables: ${missing.join(', ')}. See .env.example and add them to .env.`
  );
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  // The dashboard also shows this URL with /rest/v1/, which the client adds itself.
  supabaseUrl: new URL(process.env.SUPABASE_URL).origin,
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY,
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
};
