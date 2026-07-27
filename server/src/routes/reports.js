import { Router } from 'express'; import { requireAuth, requireRole } from '../middleware/auth.js'; import { dashboard } from '../controllers/reportController.js';
const router = Router(); router.get('/dashboard', requireAuth, requireRole('admin'), dashboard); export default router;
