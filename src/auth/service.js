import { ApiError, unauthorized, validationError } from '../errors.js';

function toApiError(error) {
  if (error.status === 429) {
    return new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please try again later.');
  }
  switch (error.code) {
    case 'invalid_credentials':
      return new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    case 'email_not_confirmed':
      return new ApiError(403, 'EMAIL_NOT_CONFIRMED', 'Please confirm your email before logging in.');
    case 'user_already_exists':
    case 'email_exists':
      return new ApiError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    case 'weak_password':
    case 'validation_failed':
    case 'email_address_invalid':
      return validationError(error.message);
    case 'refresh_token_not_found':
    case 'refresh_token_already_used':
    case 'session_not_found':
    case 'session_expired':
    case 'user_not_found':
    case 'user_banned':
      return unauthorized();
    default:
      return error; // Unexpected: reported as a 500.
  }
}

const unwrap = ({ data, error }) => {
  if (error) throw toApiError(error);
  return data;
};

const toSession = ({ user, session }) => ({
  user: { id: user.id, email: user.email },
  accessToken: session?.access_token ?? null,
  refreshToken: session?.refresh_token ?? null,
  expiresAt: session ? new Date(session.expires_at * 1000).toISOString() : null,
});

// Supabase Auth stores the accounts and passwords. A client remembers whoever
// signs in on it, so each call gets a new one to keep users separate.
export const createAuthService = ({ createAuthClient, admin }) => ({
  async register(credentials) {
    const data = unwrap(await createAuthClient().auth.signUp(credentials));
    return { ...toSession(data), emailConfirmationRequired: !data.session };
  },

  async login(credentials) {
    return toSession(unwrap(await createAuthClient().auth.signInWithPassword(credentials)));
  },

  async refresh(refreshToken) {
    const result = await createAuthClient().auth.refreshSession({ refresh_token: refreshToken });
    // Supabase reports a malformed refresh token this way.
    if (result.error?.code === 'validation_failed') throw unauthorized();
    return toSession(unwrap(result));
  },

  // Ends this session only; the user's other devices stay logged in.
  async logout(accessToken) {
    unwrap(await admin.auth.admin.signOut(accessToken, 'local'));
  },
});
