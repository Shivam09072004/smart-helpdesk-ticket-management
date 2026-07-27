import { pool } from '../db/pool.js';
export async function dashboard(req, res) {
  // Intentional raw aggregation SQL: these are the four numbers the admin dashboard needs.
  const [byStatus] = await pool.query('SELECT status, COUNT(*) AS count FROM tickets GROUP BY status');
  const [[resolution]] = await pool.query("SELECT ROUND(AVG(TIMESTAMPDIFF(MINUTE, created_at, updated_at)), 1) AS avg_minutes FROM tickets WHERE status IN ('resolved','closed')");
  const [[breaches]] = await pool.query('SELECT COUNT(*) AS count FROM tickets WHERE breached=TRUE');
  const [perAgent] = await pool.query(`SELECT u.id, u.name, COUNT(t.id) AS ticket_count
    FROM users u LEFT JOIN tickets t ON t.assigned_to=u.id WHERE u.role='agent' GROUP BY u.id, u.name ORDER BY ticket_count DESC`);
  res.json({ byStatus, avgResolutionMinutes: resolution.avg_minutes || 0, slaBreaches: breaches.count, perAgent });
}
