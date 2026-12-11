import 'dotenv/config';
import { createApp } from './app';
import { initDb } from './db/database';

const port = Number(process.env.PORT) || 4000;
initDb();
const app = createApp();

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
