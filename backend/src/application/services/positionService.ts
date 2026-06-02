import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
// ⚠️ DEUDA TÉCNICA: Instancia propia de PrismaClient.
// TODO: Migrar a Singleton compartido (ver ROADMAP.md)

/**
 * Obtiene todos los candidatos en proceso para una posición determinada.
 * Retorna nombre completo, etapa actual y puntuación media de cada candidato.
 */
export const getCandidatesByPosition = async (positionId: number) => {
    // Verificar que la posición existe
    const position = await prisma.position.findUnique({
        where: { id: positionId },
    });

    if (!position) {
        throw new Error('Posición no encontrada');
    }

    // Obtener todas las aplicaciones para esta posición con sus relaciones
    const applications = await prisma.application.findMany({
        where: { positionId },
        include: {
            candidate: {
                select: {
                    firstName: true,
                    lastName: true,
                },
            },
            interviewStep: {
                select: {
                    id: true,
                    name: true,
                },
            },
            interviews: {
                select: {
                    score: true,
                },
            },
        },
    });

    // Transformar los datos para la respuesta del Kanban
    const candidates = applications.map((app) => {
        // Calcular puntuación media (solo entrevistas con score no nulo)
        const scoredInterviews = app.interviews.filter(
            (interview) => interview.score !== null
        );

        const averageScore =
            scoredInterviews.length > 0
                ? scoredInterviews.reduce(
                      (sum, interview) => sum + (interview.score as number),
                      0
                  ) / scoredInterviews.length
                : null;

        return {
            applicationId: app.id,
            fullName: `${app.candidate.firstName} ${app.candidate.lastName}`,
            currentInterviewStep: app.interviewStep.id,
            currentInterviewStepName: app.interviewStep.name,
            averageScore:
                averageScore !== null
                    ? Math.round(averageScore * 100) / 100
                    : null,
        };
    });

    return candidates;
};

/**
 * Actualiza la etapa del proceso de entrevista de un candidato.
 * Valida que el step destino pertenezca al InterviewFlow de la posición.
 */
export const updateCandidateStage = async (
    applicationId: number,
    newStepId: number
) => {
    // Verificar que la aplicación existe y obtener la posición asociada
    const application = await prisma.application.findUnique({
        where: { id: applicationId },
        include: {
            position: {
                select: {
                    interviewFlowId: true,
                },
            },
        },
    });

    if (!application) {
        throw new Error('Aplicación no encontrada');
    }

    // Verificar que el nuevo step existe y pertenece al mismo InterviewFlow
    const interviewStep = await prisma.interviewStep.findUnique({
        where: { id: newStepId },
    });

    if (!interviewStep) {
        throw new Error('Etapa de entrevista no encontrada');
    }

    if (interviewStep.interviewFlowId !== application.position.interviewFlowId) {
        throw new Error(
            'La etapa de entrevista no pertenece al flujo de esta posición'
        );
    }

    // Actualizar la etapa actual del candidato
    const updatedApplication = await prisma.application.update({
        where: { id: applicationId },
        data: { currentInterviewStep: newStepId },
        include: {
            candidate: {
                select: {
                    firstName: true,
                    lastName: true,
                },
            },
            interviewStep: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
    });

    return {
        applicationId: updatedApplication.id,
        fullName: `${updatedApplication.candidate.firstName} ${updatedApplication.candidate.lastName}`,
        currentInterviewStep: updatedApplication.interviewStep.id,
        currentInterviewStepName: updatedApplication.interviewStep.name,
    };
};
