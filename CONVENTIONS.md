# CONVENTIONS.md — Convenciones y Estándares de Código

> **Propósito**: Reglas prescriptivas que todo agente de IA DEBE seguir al generar código para este proyecto.
> **Audiencia**: Agentes de IA (Cursor, Copilot, Windsurf, etc.) y desarrolladores humanos.

---

## 1. Estructura de Archivos

### Backend — Dónde crear cada tipo de archivo

```
backend/src/
├── domain/
│   └── models/          # Clases de dominio (entidades de negocio puras)
│       └── NombreEntidad.ts
├── application/
│   ├── services/        # Lógica de aplicación (orquestación)
│   │   └── nombreEntidadService.ts
│   └── validator.ts     # Validaciones de datos de entrada
├── infrastructure/
│   └── repositories/    # Acceso a datos (Prisma) — TODO: crear
│       └── nombreEntidadRepository.ts
├── presentation/
│   └── controllers/     # Controladores HTTP
│       └── nombreEntidadController.ts
└── routes/
    └── nombreEntidadRoutes.ts  # Definición de rutas Express
```

### Nomenclatura de Archivos

| Tipo | Patrón | Ejemplo |
|------|--------|---------|
| Modelo de dominio | `PascalCase.ts` | `Candidate.ts`, `InterviewStep.ts` |
| Servicio | `camelCaseService.ts` | `candidateService.ts` |
| Controller | `camelCaseController.ts` | `candidateController.ts` |
| Rutas | `camelCaseRoutes.ts` | `candidateRoutes.ts` |
| Repository | `camelCaseRepository.ts` | `candidateRepository.ts` |
| Test | `camelCase.test.ts` | `candidateService.test.ts` |

### Frontend — Dónde crear cada tipo de archivo

```
frontend/src/
├── components/          # Componentes React (funcionales con hooks)
│   └── NombreComponente.js
├── services/            # Servicios de comunicación con la API
│   └── nombreService.js
└── assets/              # Imágenes, iconos, archivos estáticos
```

---

## 2. Patrones de Código del Backend

### 2.1 Modelo de Dominio

Los modelos de dominio representan entidades de negocio. **Estado actual**: contienen lógica de persistencia (Prisma). **Estado deseado para código nuevo**: dominio puro.

**Patrón actual** (seguir para consistencia hasta refactoring):

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
// ⚠️ DEUDA TÉCNICA: Cada modelo instancia su propio PrismaClient.
// TODO: Migrar a Singleton compartido (ver ROADMAP.md)

export class NombreEntidad {
    id?: number;
    campo1: string;
    campo2?: string;

    constructor(data: any) {
        // ⚠️ DEUDA TÉCNICA: Usar 'any'. 
        // TODO: Crear interfaces tipadas
        this.id = data.id;
        this.campo1 = data.campo1;
        this.campo2 = data.campo2;
    }

    async save() {
        const entityData: any = {
            campo1: this.campo1,
            campo2: this.campo2,
        };

        if (this.id) {
            return await prisma.nombreEntidad.update({
                where: { id: this.id },
                data: entityData,
            });
        } else {
            return await prisma.nombreEntidad.create({
                data: entityData,
            });
        }
    }

    static async findOne(id: number): Promise<NombreEntidad | null> {
        const data = await prisma.nombreEntidad.findUnique({
            where: { id: id },
        });
        if (!data) return null;
        return new NombreEntidad(data);
    }
}
```

### 2.2 Servicio de Aplicación

```typescript
import { NombreEntidad } from '../../domain/models/NombreEntidad';
import { validateNombreEntidadData } from '../validator';

export const createNombreEntidad = async (data: any) => {
    validateNombreEntidadData(data); // Validar antes de procesar
    const entity = new NombreEntidad(data);
    return await entity.save();
};

export const findNombreEntidadById = async (id: number): Promise<NombreEntidad | null> => {
    try {
        return await NombreEntidad.findOne(id);
    } catch (error) {
        console.error('Error al buscar la entidad:', error);
        throw new Error('Error al recuperar la entidad');
    }
};
```

### 2.3 Controlador

```typescript
import { Request, Response } from 'express';
import { createNombreEntidad, findNombreEntidadById } from '../../application/services/nombreEntidadService';

export const addNombreEntidad = async (req: Request, res: Response) => {
    try {
        const result = await createNombreEntidad(req.body);
        res.status(201).json({ message: 'Entidad creada exitosamente', data: result });
    } catch (error: unknown) {
        if (error instanceof Error) {
            res.status(400).json({ message: 'Error al crear entidad', error: error.message });
        } else {
            res.status(400).json({ message: 'Error al crear entidad', error: 'Error desconocido' });
        }
    }
};

export const getNombreEntidadById = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Formato de ID inválido' });
        }
        const entity = await findNombreEntidadById(id);
        if (!entity) {
            return res.status(404).json({ error: 'Entidad no encontrada' });
        }
        res.json(entity);
    } catch (error) {
        res.status(500).json({ error: 'Error interno del servidor' });
    }
};
```

### 2.4 Rutas

```typescript
import { Router } from 'express';
import { addNombreEntidad, getNombreEntidadById } from '../presentation/controllers/nombreEntidadController';

const router = Router();

router.post('/', async (req, res) => {
    try {
        const result = await addNombreEntidad(req, res);
    } catch (error) {
        if (error instanceof Error) {
            res.status(400).send({ message: error.message });
        } else {
            res.status(500).send({ message: 'Error inesperado' });
        }
    }
});

router.get('/:id', getNombreEntidadById);

export default router;
```

### 2.5 Validación

Agregar nuevas validaciones al archivo `application/validator.ts`:

```typescript
// Regex reutilizables ya definidos:
// NAME_REGEX = /^[a-zA-ZñÑáéíóúÁÉÍÓÚ ]+$/
// EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
// PHONE_REGEX = /^(6|7|9)\d{8}$/
// DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

export const validateNombreEntidadData = (data: any) => {
    // Para ediciones (con id), los campos no son obligatorios
    if (data.id) return;

    // Validaciones de campos obligatorios
    if (!data.campo1 || data.campo1.length > 100) {
        throw new Error('Campo1 inválido');
    }
    // ... más validaciones
};
```

---

## 3. Formato de Respuestas API

### Respuestas exitosas

```json
// POST (201 Created)
{
    "message": "Entidad creada exitosamente",
    "data": { /* entidad completa */ }
}

// GET (200 OK)
{ /* entidad completa con relaciones */ }
```

### Respuestas de error

```json
// 400 Bad Request
{ "message": "Error al crear entidad", "error": "Mensaje descriptivo del error" }

// 404 Not Found
{ "error": "Entidad no encontrada" }

// 500 Internal Server Error
{ "error": "Error interno del servidor" }
```

---

## 4. Reglas de Prisma

1. **Schema**: Definir modelos en `backend/prisma/schema.prisma`
2. **Migraciones**: Ejecutar `npx prisma migrate dev --name descripcion_cambio` después de modificar el schema
3. **Generación de cliente**: Ejecutar `npx prisma generate` después de cada migración
4. **IDs**: Usar `Int @id @default(autoincrement())` (no UUIDs)
5. **Strings**: Especificar longitud con `@db.VarChar(N)`
6. **Relaciones**: Definir en ambos lados del modelo con `@relation`
7. **Campos opcionales**: Usar `?` (ej: `phone String?`)
8. **Valores por defecto**: Usar `@default()` (ej: `@default(true)`, `@default("Draft")`)

---

## 5. Frontend — Convenciones

1. **Componentes**: Funcionales con hooks (`useState`, `useEffect`)
2. **Archivos**: `.js` (no TypeScript en el frontend)
3. **UI**: Usar componentes de `react-bootstrap` (Container, Row, Col, Card, Form, Button, Alert)
4. **Estilos**: Clases de Bootstrap (`className="mt-5"`, `className="shadow p-4"`)
5. **Formularios**: Controlados con `useState`
6. **Fechas**: `react-datepicker` con formato `yyyy-MM-dd`
7. **Navegación**: `react-router-dom` con `<Link>` y `<Routes>`
8. **API calls**: `fetch` nativo (no axios, a pesar de que está instalado)
9. **URL base API**: `http://localhost:3010`

---

## 6. Manejo de Errores

1. **Servicios**: Lanzar `throw new Error('Mensaje descriptivo')` con mensajes en español
2. **Controladores**: Capturar con `try/catch`, distinguir `Error` vs errores desconocidos
3. **Prisma**: Capturar `PrismaClientInitializationError` para errores de conexión
4. **Códigos de error Prisma**: `P2002` = violación de unique constraint, `P2025` = registro no encontrado
5. **HTTP status codes**:
   - `200` — Éxito en lectura
   - `201` — Creación exitosa
   - `400` — Error de validación o datos inválidos
   - `404` — Recurso no encontrado
   - `500` — Error interno del servidor

---

## 7. Reglas Generales

1. **Idioma**: Variables y funciones en **inglés**, comentarios y mensajes de UI/error en **español**
2. **Imports**: Usar rutas relativas (`../../domain/models/`)
3. **Exports**: `export const` para funciones, `export class` para clases, `export default` para routers
4. **No usar `var`**: Solo `const` y `let`
5. **Funciones asíncronas**: Siempre con `async/await` (no `.then()`)
6. **Comentarios**: Mantener los existentes, agregar nuevos cuando la lógica no sea obvia
7. **Puerto hardcodeado**: Backend en `3010`, no configurar vía variable de entorno (patrón actual)
