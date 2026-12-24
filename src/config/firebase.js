import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { env } from './env.js';

// Verifying ID tokens needs only the project ID, not a service-account key.
const auth = getAuth(initializeApp({ projectId: env.firebaseProjectId }));

export const verifyIdToken = (token) => auth.verifyIdToken(token);
