import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createDatabase } from './db/database.js';
import { ensureSeedData } from './db/seed.js';

const config = loadConfig();
const db = createDatabase(config.dbPath);
ensureSeedData(db);

const app = createApp(db, {
  jwtSecret: config.jwtSecret,
  jwtExpiresIn: config.jwtExpiresIn
});

const server = app.listen(config.port, () => {
  console.log(`StagePass API running on http://localhost:${config.port} (DB: ${config.dbPath})`);
});

function shutdown(): void {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
