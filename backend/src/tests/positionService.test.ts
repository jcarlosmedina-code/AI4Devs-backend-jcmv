import { getCandidatesByPosition, updateCandidateStage } from '../application/services/positionService';
import { PrismaClient } from '@prisma/client';

// Mockear PrismaClient completo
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

// Obtener la instancia mockeada de Prisma
const prisma = new PrismaClient() as jest.Mocked<any>;

describe('positionService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // =====================================================================
    // getCandidatesByPosition
    // =====================================================================
    describe('getCandidatesByPosition', () => {
        it('debería retornar la lista de candidatos con nombre completo, etapa y puntuación', async () => {
            // Arrange: Posición existe
            prisma.position.findUnique.mockResolvedValue({
                id: 1,
                title: 'Software Engineer',
            });

            // Arrange: Aplicaciones con candidatos, steps e interviews
            prisma.application.findMany.mockResolvedValue([
                {
                    id: 10,
                    candidate: { firstName: 'John', lastName: 'Doe' },
                    interviewStep: { id: 2, name: 'Technical Interview' },
                    interviews: [{ score: 5 }, { score: 4 }],
                },
                {
                    id: 20,
                    candidate: { firstName: 'Jane', lastName: 'Smith' },
                    interviewStep: { id: 1, name: 'Initial Screening' },
                    interviews: [{ score: 3 }],
                },
            ]);

            // Act
            const result = await getCandidatesByPosition(1);

            // Assert
            expect(result).toHaveLength(2);

            expect(result[0]).toEqual({
                applicationId: 10,
                fullName: 'John Doe',
                currentInterviewStep: 2,
                currentInterviewStepName: 'Technical Interview',
                averageScore: 4.5,
            });

            expect(result[1]).toEqual({
                applicationId: 20,
                fullName: 'Jane Smith',
                currentInterviewStep: 1,
                currentInterviewStepName: 'Initial Screening',
                averageScore: 3,
            });

            // Verificar que se llamaron los métodos de Prisma
            expect(prisma.position.findUnique).toHaveBeenCalledWith({
                where: { id: 1 },
            });
            expect(prisma.application.findMany).toHaveBeenCalledWith({
                where: { positionId: 1 },
                include: expect.objectContaining({
                    candidate: expect.any(Object),
                    interviewStep: expect.any(Object),
                    interviews: expect.any(Object),
                }),
            });
        });

        it('debería retornar averageScore null cuando el candidato no tiene entrevistas con score', async () => {
            prisma.position.findUnique.mockResolvedValue({ id: 1 });
            prisma.application.findMany.mockResolvedValue([
                {
                    id: 10,
                    candidate: { firstName: 'Carlos', lastName: 'García' },
                    interviewStep: { id: 1, name: 'Initial Screening' },
                    interviews: [],
                },
            ]);

            const result = await getCandidatesByPosition(1);

            expect(result).toHaveLength(1);
            expect(result[0].averageScore).toBeNull();
            expect(result[0].fullName).toBe('Carlos García');
        });

        it('debería ignorar entrevistas con score null al calcular el promedio', async () => {
            prisma.position.findUnique.mockResolvedValue({ id: 1 });
            prisma.application.findMany.mockResolvedValue([
                {
                    id: 10,
                    candidate: { firstName: 'John', lastName: 'Doe' },
                    interviewStep: { id: 2, name: 'Technical Interview' },
                    interviews: [{ score: 4 }, { score: null }, { score: 6 }],
                },
            ]);

            const result = await getCandidatesByPosition(1);

            // Solo scores 4 y 6 → promedio = 5
            expect(result[0].averageScore).toBe(5);
        });

        it('debería redondear el promedio a 2 decimales', async () => {
            prisma.position.findUnique.mockResolvedValue({ id: 1 });
            prisma.application.findMany.mockResolvedValue([
                {
                    id: 10,
                    candidate: { firstName: 'Ana', lastName: 'Pérez' },
                    interviewStep: { id: 1, name: 'Screening' },
                    interviews: [{ score: 3 }, { score: 4 }, { score: 5 }],
                },
            ]);

            const result = await getCandidatesByPosition(1);

            // (3 + 4 + 5) / 3 = 4.0
            expect(result[0].averageScore).toBe(4);
        });

        it('debería retornar un array vacío cuando no hay aplicaciones para la posición', async () => {
            prisma.position.findUnique.mockResolvedValue({ id: 99 });
            prisma.application.findMany.mockResolvedValue([]);

            const result = await getCandidatesByPosition(99);

            expect(result).toHaveLength(0);
            expect(result).toEqual([]);
        });

        it('debería lanzar error cuando la posición no existe', async () => {
            prisma.position.findUnique.mockResolvedValue(null);

            await expect(getCandidatesByPosition(999)).rejects.toThrow(
                'Posición no encontrada'
            );

            // No debe buscar aplicaciones si la posición no existe
            expect(prisma.application.findMany).not.toHaveBeenCalled();
        });
    });

    // =====================================================================
    // updateCandidateStage
    // =====================================================================
    describe('updateCandidateStage', () => {
        it('debería actualizar la etapa y retornar los datos actualizados', async () => {
            // Arrange: Aplicación existe con interviewFlowId = 1
            prisma.application.findUnique.mockResolvedValue({
                id: 10,
                position: { interviewFlowId: 1 },
            });

            // Arrange: El step pertenece al mismo flow
            prisma.interviewStep.findUnique.mockResolvedValue({
                id: 3,
                interviewFlowId: 1,
                name: 'Manager Interview',
            });

            // Arrange: El update retorna los datos transformados
            prisma.application.update.mockResolvedValue({
                id: 10,
                candidate: { firstName: 'John', lastName: 'Doe' },
                interviewStep: { id: 3, name: 'Manager Interview' },
            });

            // Act
            const result = await updateCandidateStage(10, 3);

            // Assert
            expect(result).toEqual({
                applicationId: 10,
                fullName: 'John Doe',
                currentInterviewStep: 3,
                currentInterviewStepName: 'Manager Interview',
            });

            expect(prisma.application.update).toHaveBeenCalledWith({
                where: { id: 10 },
                data: { currentInterviewStep: 3 },
                include: expect.objectContaining({
                    candidate: expect.any(Object),
                    interviewStep: expect.any(Object),
                }),
            });
        });

        it('debería lanzar error cuando la aplicación no existe', async () => {
            prisma.application.findUnique.mockResolvedValue(null);

            await expect(updateCandidateStage(999, 1)).rejects.toThrow(
                'Aplicación no encontrada'
            );

            // No debe buscar el step ni actualizar
            expect(prisma.interviewStep.findUnique).not.toHaveBeenCalled();
            expect(prisma.application.update).not.toHaveBeenCalled();
        });

        it('debería lanzar error cuando la etapa de entrevista no existe', async () => {
            prisma.application.findUnique.mockResolvedValue({
                id: 10,
                position: { interviewFlowId: 1 },
            });
            prisma.interviewStep.findUnique.mockResolvedValue(null);

            await expect(updateCandidateStage(10, 999)).rejects.toThrow(
                'Etapa de entrevista no encontrada'
            );

            // No debe actualizar
            expect(prisma.application.update).not.toHaveBeenCalled();
        });

        it('debería lanzar error cuando el step no pertenece al mismo InterviewFlow', async () => {
            // Aplicación con interviewFlowId = 1
            prisma.application.findUnique.mockResolvedValue({
                id: 10,
                position: { interviewFlowId: 1 },
            });

            // Step con interviewFlowId = 2 (diferente)
            prisma.interviewStep.findUnique.mockResolvedValue({
                id: 5,
                interviewFlowId: 2,
                name: 'Otra Etapa',
            });

            await expect(updateCandidateStage(10, 5)).rejects.toThrow(
                'La etapa de entrevista no pertenece al flujo de esta posición'
            );

            expect(prisma.application.update).not.toHaveBeenCalled();
        });

        it('debería verificar que se pasa el include correcto al buscar la aplicación', async () => {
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
                candidate: { firstName: 'Test', lastName: 'User' },
                interviewStep: { id: 3, name: 'Step 3' },
            });

            await updateCandidateStage(10, 3);

            // Verificar que se busca la aplicación con el include de position
            expect(prisma.application.findUnique).toHaveBeenCalledWith({
                where: { id: 10 },
                include: {
                    position: {
                        select: { interviewFlowId: true },
                    },
                },
            });
        });
    });
});
