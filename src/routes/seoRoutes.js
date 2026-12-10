import { Router } from 'express';
import { getAllSeo, getSeoByPath, upsertSeo, deleteSeo } from '../controllers/seoController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = Router();

router.get('/', getAllSeo);
router.get('/by-path', getSeoByPath);
router.put('/', protect, authorize('admin', 'superadmin'), upsertSeo);
router.post('/', protect, authorize('admin', 'superadmin'), upsertSeo);
router.delete('/:id', protect, authorize('admin', 'superadmin'), deleteSeo);

export default router;
