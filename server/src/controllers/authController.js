import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import { accessToken, refreshToken, refreshCookie } from '../utils/tokens.js';

const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });
const issue = (res, user) => { res.cookie('refreshToken', refreshToken(user), refreshCookie); res.json({ accessToken: accessToken(user), user: publicUser(user) }); };
export async function register(req, res) {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  const hash = await bcrypt.hash(password, 10);
  try { const [result] = await pool.query('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)', [name, email.toLowerCase(), hash]); issue(res, { id: result.insertId, name, email, role: 'user' }); }
  catch (err) { if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email already registered' }); throw err; }
}
export async function login(req, res) {
  const { email, password } = req.body;
  const [rows] = await pool.query('SELECT * FROM users WHERE email=?', [email?.toLowerCase()]);
  if (!rows[0] || !(await bcrypt.compare(password || '', rows[0].password_hash))) return res.status(401).json({ message: 'Invalid email or password' });
  issue(res, rows[0]);
}
export function refresh(req, res) {
  try { const user = jwt.verify(req.cookies.refreshToken, process.env.JWT_REFRESH_SECRET); issue(res, user); }
  catch { res.status(401).json({ message: 'Invalid refresh token' }); }
}
export const logout = (req, res) => { res.clearCookie('refreshToken', { ...refreshCookie, maxAge: undefined }); res.status(204).end(); };
