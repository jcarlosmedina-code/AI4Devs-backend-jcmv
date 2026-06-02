# MEMORY.md — LTI: Sistema de Seguimiento de Talento

> **Última actualización**: 2026-05-26
> **Leído por**: Cualquier agente de IA ANTES de escribir código en este proyecto.

---

## 1. Propósito del Proyecto

**LTI (Lean Talent Intelligence)** es un **ATS (Applicant Tracking System)** — sistema de seguimiento de candidatos para reclutamiento. Permite a empresas gestionar el ciclo completo de contratación:

- Publicar posiciones abiertas con requisitos
- Recibir y gestionar candidaturas (con CV, educación, experiencia)
- Configurar flujos de entrevistas personalizados por posición
- Asignar entrevistadores, registrar resultados y puntuaciones
- Avanzar candidatos a través de etapas del proceso

---

## 2. Stack Tecnológico

| Capa | Tecnología | Versión | Notas |
|------|-----------|---------|-------|
| **Frontend** | React (Create React App) | 18.3.1 | Componentes en `.js` (no TypeScript) |
| **UI Framework** | React Bootstrap | 2.10.2 | Con Bootstrap 5.3.3 |
| **Routing** | React Router DOM | 6.23.1 | |
| **Backend** | Express.js | 4.19.2 | TypeScript 4.9.5 |
| **ORM** | Prisma | 5.14.0 | Con `@prisma/client` |
| **Base de datos** | PostgreSQL | latest | Via Docker Compose |
| **Upload** | Multer | 1.4.5-lts.1 | Solo PDF y DOCX, max 10MB |
| **Testing** | Jest + ts-jest | 29.7.0 | Configurado pero sin tests |
| **API Docs** | OpenAPI 3.0 | `api-spec.yaml` | Parcial (solo /candidates y /upload) |
| **Linting** | ESLint + Prettier | 9.2 / 3.2 | Configuración mínima |

---

## 3. Arquitectura del Backend

El backend sigue una **arquitectura por capas** inspirada en Clean Architecture:

```
backend/src/
├── index.ts                    # Entry point: Express app, middleware, CORS
├── routes/
│   └── candidateRoutes.ts      # Definición de rutas HTTP
├── presentation/
│   └── controllers/
│       └── candidateController.ts  # Controladores HTTP
├── application/
│   ├── validator.ts            # Validación centralizada de datos
│   └── services/
│       ├── candidateService.ts     # Lógica de negocio de candidatos
│       └── fileUploadService.ts    # Servicio de upload con Multer
└── domain/
    └── models/                 # 12 modelos de dominio
        ├── Candidate.ts        # ★ Único con flujo completo
        ├── Education.ts
        ├── WorkExperience.ts
        ├── Resume.ts
        ├── Application.ts
        ├── Position.ts
        ├── Company.ts
        ├── Employee.ts
        ├── Interview.ts
        ├── InterviewFlow.ts
        ├── InterviewStep.ts
        └── InterviewType.ts
    └── tests/                  # Tests unitarios
        ├── positionController.test.ts
        ├── positionService.test.ts
        └── validator.test.ts
```

### Flujo de una Request (ejemplo: POST /candidates)

```
HTTP Request
  → routes/candidateRoutes.ts (define ruta y método)
    → presentation/controllers/candidateController.ts (extrae datos del request)
      → application/services/candidateService.ts (orquesta lógica)
        → application/validator.ts (valida datos)
        → domain/models/Candidate.ts (crea/actualiza en BD via Prisma)
          → domain/models/Education.ts (entidades relacionadas)
          → domain/models/WorkExperience.ts
          → domain/models/Resume.ts
```

---

## 4. Modelo de Datos (Prisma Schema)

```
Candidate ──┬── Education[]         (1:N)
             ├── WorkExperience[]    (1:N)
             ├── Resume[]           (1:N)
             └── Application[] ─────── Position ──── Company
                    │                      │              └── Employee[]
                    ├── Interview[]        └── InterviewFlow
                    │      ├── Employee          └── InterviewStep[]
                    │      └── InterviewStep           └── InterviewType
                    └── InterviewStep (currentStep)
```

### Entidades Principales

| Entidad | Descripción | Campos Clave |
|---------|-------------|--------------|
| **Candidate** | Persona que aplica a posiciones | firstName, lastName, email (unique), phone?, address? |
| **Education** | Historial educativo de un candidato | institution, title, startDate, endDate? |
| **WorkExperience** | Experiencia laboral de un candidato | company, position, description?, startDate, endDate? |
| **Resume** | CV subido por un candidato | filePath, fileType, uploadDate |
| **Position** | Puesto abierto en una empresa | title, description, status, location, salary, requirements |
| **Company** | Empresa que publica posiciones | name (unique) |
| **Employee** | Empleado de la empresa (entrevistador) | name, email (unique), role, isActive |
| **Application** | Candidatura de un candidato a una posición | positionId, candidateId, applicationDate, currentInterviewStep |
| **InterviewFlow** | Flujo de entrevistas asignado a una posición | description |
| **InterviewStep** | Etapa dentro de un flujo de entrevistas | name, orderIndex, interviewTypeId |
| **InterviewType** | Tipo de entrevista (HR, Técnica, Manager) | name, description |
| **Interview** | Entrevista realizada | interviewDate, result, score, notes |

---

## 5. Endpoints API Existentes

| Método | Ruta | Descripción | Estado |
|--------|------|-------------|--------|
| `GET` | `/` | Health check ("Hola LTI!") | ✅ Funcional |
| `POST` | `/candidates` | Crear candidato con educación, experiencia y CV | ✅ Funcional |
| `GET` | `/candidates/:id` | Obtener candidato por ID (con relaciones) | ✅ Funcional |
| `PUT` | `/candidates/:id/stage` | Actualizar etapa de entrevista (Kanban) | ✅ Funcional |
| `POST` | `/upload` | Subir archivo (PDF/DOCX) | ✅ Funcional |
| `GET` | `/positions/:id/candidates` | Listar candidatos en proceso para una posición | ✅ Funcional |

> **NOTA**: Faltan endpoints para la mayoría de las entidades (Company, Employee, Application, etc.). Position y Candidate tienen endpoints parciales.

---

## 6. Frontend — Estado Actual

```
frontend/src/
├── App.js              # Router principal (2 rutas)
├── App.tsx             # ⚠️ Template de CRA sin usar (ignorar)
├── components/
│   ├── RecruiterDashboard.js   # Dashboard con botón "Añadir Candidato"
│   ├── AddCandidateForm.js     # Formulario completo de candidato
│   └── FileUploader.js         # Componente de upload de CV
└── services/
    └── candidateService.js     # Servicios API (usa axios, no se usa en forms)
```

### Rutas Frontend

| Ruta | Componente | Descripción |
|------|-----------|-------------|
| `/` | `RecruiterDashboard` | Dashboard principal con logo LTI y botón de acción |
| `/add-candidate` | `AddCandidateForm` | Formulario para registrar candidato |

---

## 7. Variables de Entorno

Archivo `.env` en la raíz del proyecto:

```env
DB_PASSWORD=D1ymf8wyQEGthFR1E9xhCq
DB_USER=LTIdbUser
DB_NAME=LTIdb
DB_PORT=5433                    # Cambiado de 5432 para evitar conflicto
DATABASE_URL="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}"
```

> **⚠️ ADVERTENCIA**: El `schema.prisma` tiene la URL hardcodeada apuntando al puerto 5432. Debe cambiarse a `env("DATABASE_URL")`.

---

## 8. Comandos de Desarrollo

```bash
# Base de datos
docker-compose up -d                    # Iniciar PostgreSQL
docker-compose down                     # Detener PostgreSQL

# Backend (desde /backend)
npm install                             # Instalar dependencias
npm run build                           # Compilar TypeScript → dist/
npm start                               # Iniciar servidor (puerto 3010)
npm run dev                             # Modo desarrollo con hot-reload
npm test                                # Ejecutar tests

# Prisma (desde /backend)
npx prisma generate                     # Generar cliente Prisma
npx prisma migrate dev                  # Aplicar migraciones
npx tsx prisma/seed.ts                  # Poblar BD con datos de ejemplo

# Frontend (desde /frontend)
npm install                             # Instalar dependencias
npm start                               # Iniciar dev server (puerto 3000)
npm run build                           # Build de producción
```

---

## 9. Deuda Técnica Conocida (Priorizada)

### 🔴 Crítica
1. **PrismaClient duplicado**: Cada modelo crea `new PrismaClient()`. Deben usar una instancia Singleton compartida.
2. **URL hardcodeada en schema.prisma**: Debe usar `env("DATABASE_URL")`.

### 🟡 Alta
3. **Dominio acoplado a infraestructura**: Los modelos de dominio (`Candidate.ts`, etc.) llaman directamente a Prisma. Se debe crear una capa `infrastructure/repositories/`.
4. **Tipado débil (`any`)**: Constructores y servicios usan `any` en lugar de interfaces tipadas.
5. **Sin endpoints para 10 de 12 entidades**: Solo `Candidate` tiene CRUD parcial.

### 🟠 Media
6. **Tests incompletos**: Se han agregado algunos tests unitarios (`validator`, `positionService`), pero falta cobertura completa.
7. **Sin autenticación**: No hay JWT ni mecanismo de auth.
8. **Frontend inconsistente**: `App.tsx` no usado, `candidateService.js` importa `axios` pero no se usa en el form.
9. **Logging básico**: Solo `console.log` sin logging estructurado.

### 🔵 Baja
10. **Dependencias desactualizadas**: TypeScript 4.9, ts-node 9.x, Prisma 5.14.
11. **Docker Compose**: Atributo `version` obsoleto en `docker-compose.yml`.

---

## 10. Convenciones Establecidas

- **Idioma del código**: Variables y funciones en **inglés**, comentarios y UI en **español**
- **Backend**: TypeScript con compilación a ES5/CommonJS
- **Frontend**: JavaScript (no TypeScript), componentes funcionales con hooks
- **Estilos**: React Bootstrap (no CSS custom significativo)
- **Base de datos**: IDs autoincrement (integers), no UUIDs
- **Fechas**: `DateTime` de Prisma, parseadas con `new Date()` en modelos
- **Validación**: Centralizada en `application/validator.ts` con regex
- **Puerto backend**: 3010
- **Puerto frontend**: 3000
- **Puerto BD**: 5433 (configurado en .env)
