import { Request, Response } from 'express';
import {
    getCandidatesForPosition,
    updateCandidateStageController,
} from '../presentation/controllers/positionController';
import * as positionService from '../application/services/positionService';
import * as validator from '../application/validator';

// Mockear el servicio y el validador
jest.mock('../application/services/positionService');
jest.mock('../application/validator');

// Helper para crear objetos mock de Request y Response
const mockRequest = (overrides: Partial<Request> = {}): Partial<Request> => ({
    params: {},
    body: {},
    ...overrides,
});

const mockResponse = (): Partial<Response> => {
    const res: Partial<Response> = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};

describe('positionController', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // =====================================================================
    // GET /positions/:id/candidates
    // =====================================================================
    describe('getCandidatesForPosition', () => {
        it('debería retornar 200 con la lista de candidatos cuando la posición existe', async () => {
            const candidatesMock = [
                {
                    applicationId: 1,
                    fullName: 'John Doe',
                    currentInterviewStep: 2,
                    currentInterviewStepName: 'Technical Interview',
                    averageScore: 4.5,
                },
            ];

            (positionService.getCandidatesByPosition as jest.Mock).mockResolvedValue(
                candidatesMock
            );

            const req = mockRequest({ params: { id: '1' } });
            const res = mockResponse();

            await getCandidatesForPosition(req as Request, res as Response);

            expect(res.json).toHaveBeenCalledWith(candidatesMock);
            expect(positionService.getCandidatesByPosition).toHaveBeenCalledWith(1);
        });

        it('debería retornar 200 con array vacío cuando no hay candidatos', async () => {
            (positionService.getCandidatesByPosition as jest.Mock).mockResolvedValue([]);

            const req = mockRequest({ params: { id: '5' } });
            const res = mockResponse();

            await getCandidatesForPosition(req as Request, res as Response);

            expect(res.json).toHaveBeenCalledWith([]);
        });

        it('debería retornar 400 cuando el ID no es un número válido', async () => {
            const req = mockRequest({ params: { id: 'abc' } });
            const res = mockResponse();

            await getCandidatesForPosition(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                error: 'Formato de ID de posición inválido',
            });
            expect(positionService.getCandidatesByPosition).not.toHaveBeenCalled();
        });

        it('debería retornar 404 cuando la posición no existe', async () => {
            (positionService.getCandidatesByPosition as jest.Mock).mockRejectedValue(
                new Error('Posición no encontrada')
            );

            const req = mockRequest({ params: { id: '999' } });
            const res = mockResponse();

            await getCandidatesForPosition(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                error: 'Posición no encontrada',
            });
        });

        it('debería retornar 500 cuando ocurre un error interno', async () => {
            (positionService.getCandidatesByPosition as jest.Mock).mockRejectedValue(
                new Error('Error de conexión a la base de datos')
            );

            const req = mockRequest({ params: { id: '1' } });
            const res = mockResponse();

            await getCandidatesForPosition(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({
                error: 'Error de conexión a la base de datos',
            });
        });

        it('debería retornar 500 con mensaje genérico cuando el error no es una instancia de Error', async () => {
            (positionService.getCandidatesByPosition as jest.Mock).mockRejectedValue(
                'error desconocido'
            );

            const req = mockRequest({ params: { id: '1' } });
            const res = mockResponse();

            await getCandidatesForPosition(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({
                error: 'Error interno del servidor',
            });
        });
    });

    // =====================================================================
    // PUT /candidates/:id/stage
    // =====================================================================
    describe('updateCandidateStageController', () => {
        it('debería retornar 200 con datos actualizados cuando la actualización es exitosa', async () => {
            const updateResult = {
                applicationId: 10,
                fullName: 'John Doe',
                currentInterviewStep: 3,
                currentInterviewStepName: 'Manager Interview',
            };

            (validator.validateStageUpdateData as jest.Mock).mockImplementation(() => {});
            (positionService.updateCandidateStage as jest.Mock).mockResolvedValue(
                updateResult
            );

            const req = mockRequest({
                params: { id: '1' },
                body: { applicationId: 10, currentInterviewStep: 3 },
            });
            const res = mockResponse();

            await updateCandidateStageController(req as Request, res as Response);

            expect(res.json).toHaveBeenCalledWith({
                message: 'Etapa del candidato actualizada exitosamente',
                data: updateResult,
            });
            expect(positionService.updateCandidateStage).toHaveBeenCalledWith(10, 3);
        });

        it('debería retornar 400 cuando el ID del candidato no es un número válido', async () => {
            const req = mockRequest({
                params: { id: 'xyz' },
                body: { applicationId: 10, currentInterviewStep: 3 },
            });
            const res = mockResponse();

            await updateCandidateStageController(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                error: 'Formato de ID de candidato inválido',
            });
        });

        it('debería retornar 400 cuando la validación del body falla (applicationId faltante)', async () => {
            (validator.validateStageUpdateData as jest.Mock).mockImplementation(() => {
                throw new Error(
                    'El campo applicationId es obligatorio y debe ser un número'
                );
            });

            const req = mockRequest({
                params: { id: '1' },
                body: { currentInterviewStep: 3 },
            });
            const res = mockResponse();

            await updateCandidateStageController(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                error: 'El campo applicationId es obligatorio y debe ser un número',
            });
        });

        it('debería retornar 400 cuando la validación del body falla (currentInterviewStep faltante)', async () => {
            (validator.validateStageUpdateData as jest.Mock).mockImplementation(() => {
                throw new Error(
                    'El campo currentInterviewStep es obligatorio y debe ser un número'
                );
            });

            const req = mockRequest({
                params: { id: '1' },
                body: { applicationId: 10 },
            });
            const res = mockResponse();

            await updateCandidateStageController(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                error: 'El campo currentInterviewStep es obligatorio y debe ser un número',
            });
        });

        it('debería retornar 404 cuando la aplicación no existe', async () => {
            (validator.validateStageUpdateData as jest.Mock).mockImplementation(() => {});
            (positionService.updateCandidateStage as jest.Mock).mockRejectedValue(
                new Error('Aplicación no encontrada')
            );

            const req = mockRequest({
                params: { id: '1' },
                body: { applicationId: 999, currentInterviewStep: 1 },
            });
            const res = mockResponse();

            await updateCandidateStageController(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                error: 'Aplicación no encontrada',
            });
        });

        it('debería retornar 404 cuando la etapa de entrevista no existe', async () => {
            (validator.validateStageUpdateData as jest.Mock).mockImplementation(() => {});
            (positionService.updateCandidateStage as jest.Mock).mockRejectedValue(
                new Error('Etapa de entrevista no encontrada')
            );

            const req = mockRequest({
                params: { id: '1' },
                body: { applicationId: 10, currentInterviewStep: 999 },
            });
            const res = mockResponse();

            await updateCandidateStageController(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                error: 'Etapa de entrevista no encontrada',
            });
        });

        it('debería retornar 400 cuando el step no pertenece al flow de la posición', async () => {
            (validator.validateStageUpdateData as jest.Mock).mockImplementation(() => {});
            (positionService.updateCandidateStage as jest.Mock).mockRejectedValue(
                new Error(
                    'La etapa de entrevista no pertenece al flujo de esta posición'
                )
            );

            const req = mockRequest({
                params: { id: '1' },
                body: { applicationId: 10, currentInterviewStep: 5 },
            });
            const res = mockResponse();

            await updateCandidateStageController(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                error: 'La etapa de entrevista no pertenece al flujo de esta posición',
            });
        });

        it('debería retornar 500 cuando ocurre un error interno inesperado', async () => {
            (validator.validateStageUpdateData as jest.Mock).mockImplementation(() => {});
            (positionService.updateCandidateStage as jest.Mock).mockRejectedValue(
                new Error('Error de conexión')
            );

            const req = mockRequest({
                params: { id: '1' },
                body: { applicationId: 10, currentInterviewStep: 3 },
            });
            const res = mockResponse();

            await updateCandidateStageController(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({
                error: 'Error de conexión',
            });
        });

        it('debería retornar 500 con mensaje genérico cuando el error no es una instancia de Error', async () => {
            (validator.validateStageUpdateData as jest.Mock).mockImplementation(() => {});
            (positionService.updateCandidateStage as jest.Mock).mockRejectedValue(42);

            const req = mockRequest({
                params: { id: '1' },
                body: { applicationId: 10, currentInterviewStep: 3 },
            });
            const res = mockResponse();

            await updateCandidateStageController(req as Request, res as Response);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({
                error: 'Error interno del servidor',
            });
        });

        it('debería llamar al validador antes de llamar al servicio', async () => {
            const callOrder: string[] = [];

            (validator.validateStageUpdateData as jest.Mock).mockImplementation(() => {
                callOrder.push('validator');
            });
            (positionService.updateCandidateStage as jest.Mock).mockImplementation(
                async () => {
                    callOrder.push('service');
                    return {
                        applicationId: 10,
                        fullName: 'Test User',
                        currentInterviewStep: 3,
                        currentInterviewStepName: 'Step 3',
                    };
                }
            );

            const req = mockRequest({
                params: { id: '1' },
                body: { applicationId: 10, currentInterviewStep: 3 },
            });
            const res = mockResponse();

            await updateCandidateStageController(req as Request, res as Response);

            expect(callOrder).toEqual(['validator', 'service']);
        });
    });
});
