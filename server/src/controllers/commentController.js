import { pool } from '../db/pool.js';
import { getTicket, canSee, emitTicket } from '../utils/tickets.js';
export async function add(req, res) {
  const ticket = await getTicket(req.params.id);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  if (!canSee(ticket, req.user)) return res.status(403).json({ message: 'Not allowed for this ticket' });
  const { body } = req.body; if (!body?.trim()) return res.status(400).json({ message: 'Comment body is required' });
  const [result] = await pool.query('INSERT INTO comments (ticket_id,user_id,body) VALUES (?,?,?)', [ticket.id, req.user.id, body.trim()]);
  const [[comment]] = await pool.query('SELECT c.*, u.name user_name, u.role user_role FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?', [result.insertId]);
  emitTicket(req.app.get('io'), { ...ticket, comment }, 'comment:created'); res.status(201).json(comment);
}
