import { createApp } from './app.js';
import { env } from './config/env.js';
import { createUserClient, supabase } from './config/supabase.js';
import { createItemsRepository, pingDatabase } from './items/repository.js';

const app = createApp({
  getUser: (token) => supabase.auth.getUser(token),
  itemsForToken: (token) => createItemsRepository(createUserClient(token)),
  checkDatabase: () => pingDatabase(supabase),
});

app.listen(env.port, (error) => {
  if (error) throw error;
  console.log(`Server running at http://localhost:${env.port}`);
});
