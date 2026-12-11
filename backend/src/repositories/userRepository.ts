import { AppDatabase } from '../db/database.js';
import { User, UserRole } from '../models/types.js';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapUserRow(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at
  };
}

export class UserRepository {
  constructor(private readonly db: AppDatabase) {}

  findByEmail(email: string): User | null {
    const row = this.db.raw
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email.trim().toLowerCase()) as UserRow | undefined;

    return row ? mapUserRow(row) : null;
  }

  findById(id: string): User | null {
    const row = this.db.raw
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;

    return row ? mapUserRow(row) : null;
  }

  create(user: User): User {
    this.db.raw
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(user.id, user.name, user.email, user.passwordHash, user.role, user.createdAt);

    return user;
  }
}
