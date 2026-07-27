import bcrypt from 'bcrypt';
import { pool } from './pool.js';

const passwordHash = await bcrypt.hash('Password123!', 10);
await pool.query(`INSERT IGNORE INTO users (name, email, password_hash, role) VALUES
  ('Admin Demo', 'admin@example.com', ?, 'admin'),
  ('Agent Demo', 'agent@example.com', ?, 'agent'),
  ('User Demo', 'user@example.com', ?, 'user')`, [passwordHash, passwordHash, passwordHash]);
const [[user]] = await pool.query("SELECT id FROM users WHERE email = 'user@example.com'");
const [[agent]] = await pool.query("SELECT id FROM users WHERE email = 'agent@example.com'");
await pool.query(`INSERT INTO tickets (title, description, priority, sla_due_at, created_by, assigned_to)
  SELECT 'Demo printer issue', 'The office printer is showing an error.', 'high', DATE_ADD(NOW(), INTERVAL 4 HOUR), ?, ?
  WHERE NOT EXISTS (SELECT 1 FROM tickets WHERE title = 'Demo printer issue')`, [user.id, agent.id]);
console.log('Seed complete. Demo password for all accounts: Password123!');
await pool.end();
