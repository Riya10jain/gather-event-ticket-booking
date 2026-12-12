import 'dotenv/config';
import { createApp } from './app';
import { initDb } from './db/database';

const port = Number(process.env.PORT) || 4000;

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET?.trim()) {
  console.error('Missing required environment variable: JWT_SECRET (required in production).');
  process.exit(1);
}

initDb();
const app = createApp();

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
