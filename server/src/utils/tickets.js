import { pool } from '../db/pool.js';

export const dueFor = (priority) => new Date(Date.now() + ({ high: 4, medium: 24, low: 72 }[priority] || 24) * 3600000);
export async function getTicket(id) {
  const [rows] = await pool.query(`SELECT t.*, creator.name AS creator_name, creator.email AS creator_email,
    agent.name AS agent_name FROM tickets t JOIN users creator ON creator.id=t.created_by
    LEFT JOIN users agent ON agent.id=t.assigned_to WHERE t.id=?`, [id]);
  return rows[0];
}
export const canSee = (ticket, user) => user.role === 'admin' || ticket.created_by === user.id || ticket.assigned_to === user.id;
export function emitTicket(io, ticket, event = 'ticket:updated') {
  io.to(`user:${ticket.created_by}`).emit(event, ticket);
  if (ticket.assigned_to) io.to(`user:${ticket.assigned_to}`).emit(event, ticket);
}
