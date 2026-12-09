import { Router } from 'express';
import { getCareers, getCareerById, createCareer, updateCareer, deleteCareer, uploadCareerResume } from '../controllers/careerController.js';
import { protect, authorize } from '../middlewares/auth.js';
import { resumeUpload } from '../middlewares/upload.js';

const router = Router();

router.get('/', getCareers);
router.post('/apply-upload', resumeUpload.single('file'), uploadCareerResume);
router.get('/:id', getCareerById);
router.post('/', protect, authorize('admin', 'superadmin'), createCareer);
router.put('/:id', protect, authorize('admin', 'superadmin'), updateCareer);
router.delete('/:id', protect, authorize('admin', 'superadmin'), deleteCareer);

export default router;
