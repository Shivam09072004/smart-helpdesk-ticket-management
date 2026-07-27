import jwt from 'jsonwebtoken';

export const accessToken = (user) => jwt.sign({ id: user.id, role: user.role, name: user.name }, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
export const refreshToken = (user) => jwt.sign({ id: user.id, role: user.role, name: user.name }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
export const refreshCookie = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/api/auth' };
