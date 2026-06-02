import { Router } from 'express';
import { getCandidatesForPosition } from '../presentation/controllers/positionController';

const router = Router();

// Obtener candidatos en proceso para una posición (Kanban)
router.get('/:id/candidates', getCandidatesForPosition);

export default router;
