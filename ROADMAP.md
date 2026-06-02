# ROADMAP.md — Backlog Técnico Priorizado

> **Propósito**: Lista priorizada de trabajo pendiente para el proyecto LTI.
> Los agentes de IA deben consultar este archivo para entender qué tareas están pendientes y en qué orden abordarlas.
> **Última actualización**: 2026-05-26

---

## Prioridad 1 — Correcciones Críticas

Problemas que afectan la estabilidad y correctitud del sistema.

### 1.1 Singleton de PrismaClient
- **Problema**: Cada archivo en `domain/models/` crea su propio `new PrismaClient()`. Esto genera ~12 pools de conexiones separados a la base de datos, lo cual agotará las conexiones disponibles bajo carga.
- **Solución**: Crear un archivo `backend/src/infrastructure/prismaClient.ts` que exporte una instancia Singleton:
  ```typescript
  import { PrismaClient } from '@prisma/client';
  const prisma = new PrismaClient();
  export default prisma;
  ```
  Luego reemplazar `const prisma = new PrismaClient()` en todos los modelos con `import prisma from '../../infrastructure/prismaClient'`.
- **Archivos afectados**: Todos los 12 archivos en `domain/models/` + `src/index.ts`
- **Riesgo**: Bajo (cambio mecánico, no altera lógica)
- **Esfuerzo estimado**: 30 minutos
- [ ] **Estado**: Pendiente

### 1.2 URL de BD en schema.prisma
- **Problema**: `schema.prisma` tiene la URL de conexión hardcodeada (`postgresql://LTIdbUser:...@localhost:5432/LTIdb`). El puerto ni siquiera coincide con el `.env` actual (5433).
- **Solución**: Cambiar a `url = env("DATABASE_URL")` en `schema.prisma`.
- **Archivos afectados**: `backend/prisma/schema.prisma`
- **Riesgo**: Bajo
- **Esfuerzo estimado**: 5 minutos
- [ ] **Estado**: Pendiente

### 1.3 Tipado de constructores de modelos
- **Problema**: Todos los constructores de modelos usan `data: any`, lo cual elimina la seguridad de tipos de TypeScript.
- **Solución**: Crear interfaces en cada modelo o un archivo compartido `domain/types.ts`:
  ```typescript
  interface CandidateData {
      id?: number;
      firstName: string;
      lastName: string;
      email: string;
      phone?: string;
      address?: string;
  }
  ```
- **Archivos afectados**: 12 modelos en `domain/models/`
- **Riesgo**: Bajo-Medio (puede revelar bugs existentes de tipos)
- **Esfuerzo estimado**: 1-2 horas
- [ ] **Estado**: Pendiente

---

## Prioridad 2 — Completar Arquitectura

Funcionalidad necesaria para que el ATS sea usable.

### 2.1 Capa de Repositories
- **Problema**: La capa `infrastructure/` está vacía. Los modelos de dominio acceden directamente a Prisma, violando Clean Architecture.
- **Solución**: Crear `infrastructure/repositories/` con un repository por entidad que encapsule las operaciones de Prisma. Los modelos de dominio serían clases puras sin dependencias de infraestructura.
- **Archivos nuevos**: `candidateRepository.ts`, `positionRepository.ts`, etc.
- **Riesgo**: Medio (refactoring significativo)
- **Esfuerzo estimado**: 4-6 horas
- **Dependencia**: Completar 1.1 (Singleton) primero
- [ ] **Estado**: Pendiente

### 2.2 CRUD de Positions
- **Problema**: El modelo `Position` existe pero no tiene endpoints.
- **Endpoints a crear**:
  - `GET /positions` — Listar todas las posiciones (con filtros de status y visibilidad)
  - `GET /positions/:id` — Obtener posición por ID (con company e interviewFlow)
  - `POST /positions` — Crear nueva posición
  - `PUT /positions/:id` — Actualizar posición
  - `DELETE /positions/:id` — Eliminar posición (soft delete vía status)
- **Archivos nuevos**: `positionRoutes.ts`, `positionController.ts`, `positionService.ts`
- **Esfuerzo estimado**: 2-3 horas
- [ ] **Estado**: Pendiente

### 2.3 CRUD de Companies y Employees
- **Endpoints a crear**:
  - `GET /companies` — Listar empresas
  - `GET /companies/:id` — Detalle de empresa con empleados y posiciones
  - `POST /companies` — Crear empresa
  - `GET /companies/:id/employees` — Listar empleados de una empresa
  - `POST /companies/:id/employees` — Agregar empleado
- **Esfuerzo estimado**: 2-3 horas
- [ ] **Estado**: Pendiente

### 2.4 CRUD de Applications
- **Endpoints a crear**:
  - `GET /positions/:id/applications` — Listar candidaturas de una posición
  - `POST /positions/:id/applications` — Crear candidatura (candidato aplica a posición)
  - `PUT /applications/:id` — Actualizar candidatura (avanzar etapa)
  - `GET /candidates/:id/applications` — Listar candidaturas de un candidato
- **Esfuerzo estimado**: 3-4 horas
- [ ] **Estado**: Pendiente

### 2.5 CRUD de Interviews
- **Endpoints a crear**:
  - `POST /applications/:id/interviews` — Registrar entrevista
  - `PUT /interviews/:id` — Actualizar resultado de entrevista
  - `GET /applications/:id/interviews` — Listar entrevistas de una candidatura
- **Esfuerzo estimado**: 2-3 horas
- [ ] **Estado**: Pendiente

### 2.6 CRUD de InterviewFlows y Steps
- **Endpoints a crear**:
  - `GET /interview-flows` — Listar flujos disponibles
  - `POST /interview-flows` — Crear flujo de entrevista
  - `POST /interview-flows/:id/steps` — Agregar paso al flujo
  - `GET /interview-types` — Listar tipos de entrevista
- **Esfuerzo estimado**: 2 horas
- [ ] **Estado**: Pendiente

### 2.7 Endpoints de listado del Candidate
- **Problema**: Solo existe `GET /candidates/:id`. Falta `GET /candidates` (listado con paginación y búsqueda).
- **Endpoint a crear**:
  - `GET /candidates` — Listar candidatos con paginación, búsqueda por nombre/email
  - `PUT /candidates/:id` — Actualizar candidato
  - `DELETE /candidates/:id` — Eliminar candidato
- **Esfuerzo estimado**: 2 horas
- [ ] **Estado**: Pendiente

---

## Prioridad 3 — Calidad de Código

Mejoras que aumentan la mantenibilidad y confiabilidad.

### 3.1 Tests unitarios para validaciones
- Crear `backend/src/tests/validator.test.ts`
- Cubrir todos los escenarios de `validateCandidateData`
- **Esfuerzo estimado**: 1 hora
- [x] **Estado**: Completado

### 3.2 Tests unitarios para candidateService
- Crear `backend/src/tests/candidateService.test.ts`
- Mockear PrismaClient
- Cubrir creación, búsqueda, errores
- **Esfuerzo estimado**: 2 horas
- [ ] **Estado**: Pendiente

### 3.3 Tests de integración para endpoints
- Instalar `supertest`
- Crear `backend/src/tests/candidates.integration.test.ts`
- Testear flujo completo POST → GET con BD de test
- **Esfuerzo estimado**: 3 horas
- [ ] **Estado**: Pendiente

### 3.4 Error handling estandarizado
- Crear clases de error personalizadas (`ValidationError`, `NotFoundError`, `DatabaseError`)
- Crear middleware centralizado de manejo de errores
- Reemplazar try/catch repetitivos en controllers
- **Esfuerzo estimado**: 2 horas
- [ ] **Estado**: Pendiente

### 3.5 Logging estructurado
- Instalar `winston` o `pino`
- Reemplazar `console.log` por logger con niveles (info, warn, error)
- Agregar request ID y timestamps
- **Esfuerzo estimado**: 1-2 horas
- [ ] **Estado**: Pendiente

### 3.6 Limpiar frontend
- Eliminar `App.tsx` (template sin usar)
- Migrar `candidateService.js` de axios a fetch (consistencia con AddCandidateForm)
- O viceversa: usar candidateService desde AddCandidateForm
- **Esfuerzo estimado**: 30 minutos
- [ ] **Estado**: Pendiente

---

## Prioridad 4 — Features Nuevas

Funcionalidades que amplían las capacidades del sistema.

### 4.1 Autenticación y autorización
- Implementar JWT para proteger endpoints
- Roles: Admin, Recruiter, Interviewer
- Middleware de autenticación
- **Esfuerzo estimado**: 6-8 horas
- [ ] **Estado**: Pendiente

### 4.2 Dashboard de posiciones (Kanban)
- Vista tipo Kanban con candidatos por etapa de entrevista
- Drag & drop para mover candidatos entre etapas
- Frontend: nueva vista con columnas por InterviewStep
- **Esfuerzo estimado**: 8-12 horas
- [-] **Estado**: En progreso (Backend completado, falta Frontend)

### 4.3 Búsqueda y filtrado avanzado
- Búsqueda de candidatos por nombre, email, skills
- Filtrado de posiciones por status, empresa, ubicación
- Paginación en todos los listados
- **Esfuerzo estimado**: 4-6 horas
- [ ] **Estado**: Pendiente

### 4.4 Notificaciones por email
- Notificar al candidato cuando se registra su candidatura
- Notificar al entrevistador cuando se le asigna una entrevista
- Usar servicio de email (SendGrid, SES, etc.)
- **Esfuerzo estimado**: 4-6 horas
- [ ] **Estado**: Pendiente

### 4.5 API spec completa (OpenAPI)
- Ampliar `api-spec.yaml` para cubrir todos los endpoints
- Generar documentación interactiva con Swagger UI
- **Esfuerzo estimado**: 2-3 horas
- [ ] **Estado**: Pendiente

### 4.6 Actualizar dependencias
- TypeScript 4.9 → 5.x
- ts-node 9.x → 10.x (o migrar a tsx)
- Prisma 5.14 → 7.x (requiere guía de migración)
- Eliminar `version` del docker-compose.yml
- **Esfuerzo estimado**: 2-4 horas (con testing)
- [ ] **Estado**: Pendiente

---

## Resumen de Esfuerzo

| Prioridad | Descripción | Esfuerzo Total Estimado |
|-----------|-------------|------------------------|
| P1 | Correcciones Críticas | ~2 horas |
| P2 | Completar Arquitectura | ~17 horas |
| P3 | Calidad de Código | ~10 horas |
| P4 | Features Nuevas | ~27 horas |
| **Total** | | **~56 horas** |
