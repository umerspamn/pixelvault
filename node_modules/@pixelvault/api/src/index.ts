 import 'dotenv/config';
import { createApp } from './app.js';

const PORT = Number(process.env['PORT'] ?? 3000);

const app = createApp();

app.listen(PORT, () => {
  console.log(`[api] Server running on http://localhost:${PORT}`);
  console.log(`[api] Health check: http://localhost:${PORT}/health`);
  console.log(`[api] Environment: ${process.env['NODE_ENV'] ?? 'development'}`);
});
