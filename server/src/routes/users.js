import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
const router = Router();
// Kept intentionally narrow: admins need this list only to assign a ticket.
router.get('/agents', requireAuth, requireRole('admin'), async (req, res) => {
  const [agents] = await pool.query("SELECT id, name, email FROM users WHERE role='agent' ORDER BY name");
  res.json(agents);
});
export default router;
