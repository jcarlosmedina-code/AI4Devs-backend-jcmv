import request from 'supertest';
import { app } from '../index';
import { PrismaClient } from '@prisma/client';

jest.mock('@prisma/client', () => {
    const mockPrismaClient = {
        position: {
            findUnique: jest.fn(),
        },
        application: {
            findMany: jest.fn(),
            findUnique: jest.fn(),
            update: jest.fn(),
        },
        interviewStep: {
            findUnique: jest.fn(),
        },
    };
    return {
        PrismaClient: jest.fn(() => mockPrismaClient),
    };
});

const prisma = new PrismaClient() as jest.Mocked<any>;

describe('Kanban Endpoints Integration Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('GET /positions/:id/candidates', () => {
        it('debería retornar 200 y una lista de candidatos transformados', async () => {
            // Setup Prisma Mocks
            prisma.position.findUnique.mockResolvedValue({ id: 1 });
            prisma.application.findMany.mockResolvedValue([
                {
                    id: 10,
                    candidate: { firstName: 'Juan', lastName: 'Pérez' },
                    interviewStep: { id: 2, name: 'Entrevista Técnica' },
                    interviews: [{ score: 80 }, { score: 90 }],
                },
                {
                    id: 11,
                    candidate: { firstName: 'María', lastName: 'Gómez' },
                    interviewStep: { id: 1, name: 'Filtro RRHH' },
                    interviews: [{ score: null }],
                },
            ]);

            const response = await request(app).get('/positions/1/candidates');

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);
            expect(response.body[0]).toEqual({
                applicationId: 10,
                fullName: 'Juan Pérez',
                currentInterviewStep: 2,
                currentInterviewStepName: 'Entrevista Técnica',
                averageScore: 85,
            });
            expect(response.body[1]).toEqual({
                applicationId: 11,
                fullName: 'María Gómez',
                currentInterviewStep: 1,
                currentInterviewStepName: 'Filtro RRHH',
                averageScore: null,
            });
        });

        it('debería retornar 404 si la posición no existe', async () => {
            prisma.position.findUnique.mockResolvedValue(null);

            const response = await request(app).get('/positions/999/candidates');

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: 'Posición no encontrada' });
        });

        it('debería retornar 400 si el formato de id de posición es inválido', async () => {
            const response = await request(app).get('/positions/abc/candidates');

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: 'Formato de ID de posición inválido' });
        });
    });

    describe('PUT /candidates/:id/stage', () => {
        it('debería actualizar la etapa del candidato y retornar 200', async () => {
            prisma.application.findUnique.mockResolvedValue({
                id: 10,
                position: { interviewFlowId: 1 },
            });
            prisma.interviewStep.findUnique.mockResolvedValue({
                id: 3,
                interviewFlowId: 1,
            });
            prisma.application.update.mockResolvedValue({
                id: 10,
                candidate: { firstName: 'Ana', lastName: 'Torres' },
                interviewStep: { id: 3, name: 'Entrevista Manager' },
            });

            const response = await request(app)
                .put('/candidates/10/stage')
                .send({
                    applicationId: 10,
                    currentInterviewStep: 3,
                });

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                message: 'Etapa del candidato actualizada exitosamente',
                data: {
                    applicationId: 10,
                    fullName: 'Ana Torres',
                    currentInterviewStep: 3,
                    currentInterviewStepName: 'Entrevista Manager',
                },
            });
        });

        it('debería retornar 400 si falta el applicationId', async () => {
            const response = await request(app)
                .put('/candidates/10/stage')
                .send({
                    currentInterviewStep: 3,
                });

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: 'El campo applicationId es obligatorio y debe ser un número' });
        });

        it('debería retornar 404 si la aplicación no existe', async () => {
            prisma.application.findUnique.mockResolvedValue(null);

            const response = await request(app)
                .put('/candidates/999/stage')
                .send({
                    applicationId: 999,
                    currentInterviewStep: 3,
                });

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: 'Aplicación no encontrada' });
        });

        it('debería retornar 400 si la etapa de entrevista no pertenece al flujo', async () => {
            prisma.application.findUnique.mockResolvedValue({
                id: 10,
                position: { interviewFlowId: 1 },
            });
            prisma.interviewStep.findUnique.mockResolvedValue({
                id: 5,
                interviewFlowId: 2, // Flujo diferente
            });

            const response = await request(app)
                .put('/candidates/10/stage')
                .send({
                    applicationId: 10,
                    currentInterviewStep: 5,
                });

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: 'La etapa de entrevista no pertenece al flujo de esta posición' });
        });
    });
});
