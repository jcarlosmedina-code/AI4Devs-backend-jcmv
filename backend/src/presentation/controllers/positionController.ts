import { Request, Response } from 'express';
import { getCandidatesByPosition, updateCandidateStage } from '../../application/services/positionService';
import { validateStageUpdateData } from '../../application/validator';

/**
 * GET /positions/:id/candidates
 * Obtiene todos los candidatos en proceso para una posición determinada.
 */
export const getCandidatesForPosition = async (req: Request, res: Response) => {
    try {
        const positionId = parseInt(req.params.id);
        if (isNaN(positionId)) {
            return res.status(400).json({ error: 'Formato de ID de posición inválido' });
        }

        const candidates = await getCandidatesByPosition(positionId);
        res.json(candidates);
    } catch (error: unknown) {
        if (error instanceof Error) {
            // Distinguir entre errores de "no encontrado" y errores internos
            if (error.message === 'Posición no encontrada') {
                return res.status(404).json({ error: error.message });
            }
            res.status(500).json({ error: error.message });
        } else {
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
};

/**
 * PUT /candidates/:id/stage
 * Actualiza la etapa del proceso de entrevista de un candidato.
 */
export const updateCandidateStageController = async (req: Request, res: Response) => {
    try {
        const candidateId = parseInt(req.params.id);
        if (isNaN(candidateId)) {
            return res.status(400).json({ error: 'Formato de ID de candidato inválido' });
        }

        // Validar datos de entrada
        validateStageUpdateData(req.body);

        const { applicationId, currentInterviewStep } = req.body;

        const result = await updateCandidateStage(applicationId, currentInterviewStep);
        res.json({ message: 'Etapa del candidato actualizada exitosamente', data: result });
    } catch (error: unknown) {
        if (error instanceof Error) {
            // Distinguir entre errores de validación/no encontrado y errores internos
            const notFoundMessages = [
                'Aplicación no encontrada',
                'Etapa de entrevista no encontrada',
            ];
            const validationMessages = [
                'La etapa de entrevista no pertenece al flujo de esta posición',
            ];

            if (notFoundMessages.includes(error.message)) {
                return res.status(404).json({ error: error.message });
            }
            if (
                validationMessages.includes(error.message) ||
                error.message.includes('obligatorio')
            ) {
                return res.status(400).json({ error: error.message });
            }
            res.status(500).json({ error: error.message });
        } else {
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
};
