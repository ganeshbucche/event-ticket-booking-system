import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { createApp } from '../../src/app.js';
import { AppDatabase, createDatabase } from '../../src/db/database.js';

export interface TestContext {
  app: ReturnType<typeof createApp>;
  db: AppDatabase;
  dbPath: string;
  cleanup: () => void;
}

export function createTestContext(): TestContext {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stagepass-test-'));
  const dbPath = path.join(tempDir, 'test.db');
  const db = createDatabase(dbPath);
  const app = createApp(db, {
    jwtSecret: 'test-jwt-secret-key',
    jwtExpiresIn: '1h'
  });

  return {
    app,
    db,
    dbPath,
    cleanup: () => {
      db.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  };
}

export function seedAdminUser(
  db: AppDatabase,
  email = 'admin@stagepass.test',
  password = 'AdminPassword123!'
): { id: string; email: string; password: string } {
  const id = crypto.randomUUID();
  const passwordHash = bcrypt.hashSync(password, 8);
  const now = new Date().toISOString();
  db.raw
    .prepare(
      `INSERT INTO users (id, name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, 'admin', ?)`
    )
    .run(id, 'Admin User', email.toLowerCase(), passwordHash, now);

  return { id, email, password };
}
