import 'dotenv/config';
import { connectDB } from './infrastructure/config/db.js';
import { createApp } from './presentation/app.js';

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  await connectDB();

  const app = createApp();

  app.listen(PORT, () => {
    console.log(`ParentVoice API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
