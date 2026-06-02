import { validateStageUpdateData } from '../application/validator';

describe('validateStageUpdateData', () => {
    // --- Casos exitosos ---
    it('debería aceptar datos válidos con applicationId y currentInterviewStep numéricos', () => {
        const data = { applicationId: 1, currentInterviewStep: 2 };
        expect(() => validateStageUpdateData(data)).not.toThrow();
    });

    it('debería aceptar datos válidos con valores numéricos grandes', () => {
        const data = { applicationId: 999999, currentInterviewStep: 888888 };
        expect(() => validateStageUpdateData(data)).not.toThrow();
    });

    it('debería aceptar datos con campos adicionales sin error', () => {
        const data = { applicationId: 1, currentInterviewStep: 2, extraField: 'ignorado' };
        expect(() => validateStageUpdateData(data)).not.toThrow();
    });

    // --- Casos de error: applicationId ---
    it('debería lanzar error cuando falta applicationId', () => {
        const data = { currentInterviewStep: 2 };
        expect(() => validateStageUpdateData(data)).toThrow(
            'El campo applicationId es obligatorio y debe ser un número'
        );
    });

    it('debería lanzar error cuando applicationId es null', () => {
        const data = { applicationId: null, currentInterviewStep: 2 };
        expect(() => validateStageUpdateData(data)).toThrow(
            'El campo applicationId es obligatorio y debe ser un número'
        );
    });

    it('debería lanzar error cuando applicationId es undefined', () => {
        const data = { applicationId: undefined, currentInterviewStep: 2 };
        expect(() => validateStageUpdateData(data)).toThrow(
            'El campo applicationId es obligatorio y debe ser un número'
        );
    });

    it('debería lanzar error cuando applicationId es un string', () => {
        const data = { applicationId: '1', currentInterviewStep: 2 };
        expect(() => validateStageUpdateData(data)).toThrow(
            'El campo applicationId es obligatorio y debe ser un número'
        );
    });

    it('debería lanzar error cuando applicationId es 0 (falsy)', () => {
        const data = { applicationId: 0, currentInterviewStep: 2 };
        expect(() => validateStageUpdateData(data)).toThrow(
            'El campo applicationId es obligatorio y debe ser un número'
        );
    });

    it('debería lanzar error cuando applicationId es un booleano', () => {
        const data = { applicationId: true, currentInterviewStep: 2 };
        expect(() => validateStageUpdateData(data)).toThrow(
            'El campo applicationId es obligatorio y debe ser un número'
        );
    });

    // --- Casos de error: currentInterviewStep ---
    it('debería lanzar error cuando falta currentInterviewStep', () => {
        const data = { applicationId: 1 };
        expect(() => validateStageUpdateData(data)).toThrow(
            'El campo currentInterviewStep es obligatorio y debe ser un número'
        );
    });

    it('debería lanzar error cuando currentInterviewStep es null', () => {
        const data = { applicationId: 1, currentInterviewStep: null };
        expect(() => validateStageUpdateData(data)).toThrow(
            'El campo currentInterviewStep es obligatorio y debe ser un número'
        );
    });

    it('debería lanzar error cuando currentInterviewStep es un string', () => {
        const data = { applicationId: 1, currentInterviewStep: '2' };
        expect(() => validateStageUpdateData(data)).toThrow(
            'El campo currentInterviewStep es obligatorio y debe ser un número'
        );
    });

    it('debería lanzar error cuando currentInterviewStep es 0 (falsy)', () => {
        const data = { applicationId: 1, currentInterviewStep: 0 };
        expect(() => validateStageUpdateData(data)).toThrow(
            'El campo currentInterviewStep es obligatorio y debe ser un número'
        );
    });

    // --- Caso de error: ambos campos faltantes ---
    it('debería lanzar error cuando ambos campos faltan (se detecta applicationId primero)', () => {
        const data = {};
        expect(() => validateStageUpdateData(data)).toThrow(
            'El campo applicationId es obligatorio y debe ser un número'
        );
    });

    it('debería lanzar error cuando el body es un objeto vacío', () => {
        expect(() => validateStageUpdateData({})).toThrow();
    });
});
