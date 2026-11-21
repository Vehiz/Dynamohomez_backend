import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { emitKeypressEvents } from 'node:readline';
import { stdin, stdout } from 'node:process';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';

function readTerminalInput(prompt: string, masked = false): Promise<string> {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    return Promise.reject(new Error('Run this command in an interactive terminal so the password can be entered privately.'));
  }

  return new Promise((resolve, reject) => {
    let value = '';
    const finish = (error?: Error) => {
      stdin.removeListener('keypress', onKeypress);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    };

    const onKeypress = (character: string, key: { name?: string; ctrl?: boolean; meta?: boolean }) => {
      if (key.ctrl && key.name === 'c') {
        finish(new Error('Cancelled.'));
        return;
      }

      if (key.name === 'return' || key.name === 'enter') {
        finish();
        return;
      }

      if (key.name === 'backspace') {
        if (value.length > 0) {
          value = value.slice(0, -1);
          stdout.write('\b \b');
        }
        return;
      }

      if (character && !key.ctrl && !key.meta) {
        value += character;
        stdout.write(masked ? '*' : character);
      }
    };

    stdout.write(prompt);
    emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('keypress', onKeypress);
  });
}

async function main(): Promise<void> {
  const nodeEnv = process.env.NODE_ENV || 'development';
  if (nodeEnv !== 'development') {
    throw new Error('This command is development-only. Set NODE_ENV=development and use a development database.');
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing. Configure the backend development environment first.');
  }

  const email = (await readTerminalInput('Admin email: ')).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address.');
  }

  const name = (await readTerminalInput('Admin display name [Local Admin]: ')).trim() || 'Local Admin';
  const password = await readTerminalInput('Password (minimum 12 characters; input hidden): ', true);
  if (password.length < 12) {
    throw new Error('Use a password with at least 12 characters.');
  }

  const confirmation = await readTerminalInput('Confirm password (input hidden): ', true);
  if (password !== confirmation) {
    throw new Error('Passwords do not match. No account was created.');
  }

  const pool = new Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 5000 });
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query(`
      CREATE TABLE IF NOT EXISTS app_auth_users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        roles JSONB NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const existing = await client.query(
      'SELECT 1 FROM app_auth_users WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [email],
    );
    if (existing.rowCount) {
      throw new Error('An account already uses that email. No account or password was changed.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await client.query(
      `INSERT INTO app_auth_users (id, email, name, role, roles, password_hash)
       VALUES ($1, $2, $3, 'admin', '["admin"]'::jsonb, $4)`,
      [randomUUID(), email, name, passwordHash],
    );
    await client.query('COMMIT');
    stdout.write('Development admin account created. Sign in to the local admin app with the email and password you entered.\n');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown error.';
  console.error(`Could not create development admin: ${message}`);
  process.exitCode = 1;
});
