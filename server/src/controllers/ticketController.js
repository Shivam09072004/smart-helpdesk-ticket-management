import { pool } from '../db/pool.js';
import { dueFor, getTicket, canSee, emitTicket } from '../utils/tickets.js';

async function accessible(req, res) {
  const ticket = await getTicket(req.params.id);
  if (!ticket) { res.status(404).json({ message: 'Ticket not found' }); return null; }
  if (!canSee(ticket, req.user)) { res.status(403).json({ message: 'Not allowed for this ticket' }); return null; }
  return ticket;
}
export async function list(req, res) {
  const where = []; const params = [];
  if (req.user.role === 'user') { where.push('t.created_by=?'); params.push(req.user.id); }
  if (req.user.role === 'agent') { where.push('t.assigned_to=?'); params.push(req.user.id); }
  const [rows] = await pool.query(`SELECT t.*, creator.name creator_name, agent.name agent_name FROM tickets t
    JOIN users creator ON creator.id=t.created_by LEFT JOIN users agent ON agent.id=t.assigned_to
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY t.updated_at DESC`, params);
  res.json(rows);
}
export async function create(req, res) {
  const { title, description, priority = 'medium' } = req.body;
  if (!title || !description || !['low', 'medium', 'high'].includes(priority)) return res.status(400).json({ message: 'Valid title, description and priority are required' });
  const [result] = await pool.query('INSERT INTO tickets (title,description,priority,sla_due_at,created_by) VALUES (?,?,?,?,?)', [title, description, priority, dueFor(priority), req.user.id]);
  const ticket = await getTicket(result.insertId); emitTicket(req.app.get('io'), ticket, 'ticket:created'); res.status(201).json(ticket);
}
export async function detail(req, res) {
  const ticket = await accessible(req, res); if (!ticket) return;
  const [comments] = await pool.query(`SELECT c.*, u.name user_name, u.role user_role FROM comments c JOIN users u ON u.id=c.user_id WHERE c.ticket_id=? ORDER BY c.created_at ASC`, [ticket.id]);
  res.json({ ...ticket, comments });
}
export async function update(req, res) {
  const ticket = await accessible(req, res); if (!ticket) return;
  if (!['agent', 'admin'].includes(req.user.role)) return res.status(403).json({ message: 'Only agents and admins can update tickets' });
  const { status, priority } = req.body;
  if (status && !['open','in_progress','resolved','closed'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
  if (priority && !['low','medium','high'].includes(priority)) return res.status(400).json({ message: 'Invalid priority' });
  const nextPriority = priority || ticket.priority;
  await pool.query('UPDATE tickets SET status=COALESCE(?,status), priority=COALESCE(?,priority), sla_due_at=IF(? IS NULL, sla_due_at, ?) WHERE id=?', [status || null, priority || null, priority || null, dueFor(nextPriority), ticket.id]);
  const updated = await getTicket(ticket.id); emitTicket(req.app.get('io'), updated); res.json(updated);
}
export async function assign(req, res) {
  const ticket = await accessible(req, res); if (!ticket) return;
  const { agentId } = req.body;
  const [agents] = await pool.query("SELECT id FROM users WHERE id=? AND role='agent'", [agentId]);
  if (!agents[0]) return res.status(400).json({ message: 'Assigned user must be an agent' });
  await pool.query('UPDATE tickets SET assigned_to=? WHERE id=?', [agentId, ticket.id]);
  const updated = await getTicket(ticket.id); emitTicket(req.app.get('io'), updated); res.json(updated);
}
export async function remove(req, res) {
  const ticket = await accessible(req, res); if (!ticket) return;
  await pool.query('DELETE FROM tickets WHERE id=?', [ticket.id]);
  emitTicket(req.app.get('io'), ticket, 'ticket:deleted'); res.status(204).end();
}
