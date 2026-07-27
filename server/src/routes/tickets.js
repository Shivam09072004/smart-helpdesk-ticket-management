import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { list, create, detail, update, assign, remove } from '../controllers/ticketController.js';
import { add } from '../controllers/commentController.js';
const router = Router(); router.use(requireAuth);
router.get('/', list); router.post('/', requireRole('user','admin'), create); router.get('/:id', detail);
router.patch('/:id', update); router.patch('/:id/assign', requireRole('admin'), assign); router.delete('/:id', requireRole('admin'), remove);
router.post('/:id/comments', add);
export default router;
