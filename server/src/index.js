import 'dotenv/config';
import http from 'http'; import express from 'express'; import cors from 'cors'; import cookieParser from 'cookie-parser'; import jwt from 'jsonwebtoken'; import { Server } from 'socket.io';
import authRoutes from './routes/auth.js'; import ticketRoutes from './routes/tickets.js'; import reportRoutes from './routes/reports.js'; import userRoutes from './routes/users.js'; import { pool } from './db/pool.js';

const app = express(); const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true } });
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true })); app.use(express.json()); app.use(cookieParser());
app.set('io', io); app.get('/health', (req, res) => res.json({ ok: true })); app.use('/api/auth', authRoutes); app.use('/api/tickets', ticketRoutes); app.use('/api/reports', reportRoutes); app.use('/api/users', userRoutes);
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ message: 'Internal server error' }); });
// The handshake verifies the short-lived JWT before the socket may join its private room.
io.use((socket, next) => { try { socket.user = jwt.verify(socket.handshake.auth.token, process.env.JWT_ACCESS_SECRET); next(); } catch { next(new Error('Unauthorized socket')); } });
io.on('connection', socket => socket.join(`user:${socket.user.id}`));
// A small interval is sufficient here; it only marks overdue, still-active tickets.
setInterval(() => pool.query("UPDATE tickets SET breached=TRUE WHERE breached=FALSE AND sla_due_at<NOW() AND status NOT IN ('resolved','closed')").catch(console.error), 5 * 60 * 1000);
server.listen(process.env.PORT || 4000, () => console.log('API listening on port 4000'));
