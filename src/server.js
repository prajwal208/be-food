import { createApp } from './app.js';
import { env } from './config/env.js';
import { verifyIdToken } from './config/firebase.js';
import { supabase } from './config/supabase.js';
import { createItemsRepository } from './items/repository.js';

const app = createApp({ verifyIdToken, items: createItemsRepository(supabase) });

app.listen(env.port, (error) => {
  if (error) throw error;
  console.log(`Server running at http://localhost:${env.port}`);
});
