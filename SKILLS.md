# SKILLS.md — Recetas de Tareas Comunes

> **Propósito**: Procedimientos paso a paso para las tareas de desarrollo más frecuentes.
> Seguir estas recetas reduce errores y garantiza consistencia en el código generado.

---

## Skill 1: Agregar Nueva Entidad Completa al Backend

### Precondiciones
- La entidad NO existe en `schema.prisma`
- Docker con PostgreSQL está corriendo (`docker-compose up -d`)

### Pasos

**Paso 1 — Definir el modelo en Prisma**

Editar `backend/prisma/schema.prisma`:

```prisma
model NuevaEntidad {
  id        Int      @id @default(autoincrement())
  nombre    String   @db.VarChar(100)
  // ... más campos
  createdAt DateTime @default(now())
}
```

**Paso 2 — Aplicar migración**

```bash
cd backend
npx prisma migrate dev --name add_nueva_entidad
npx prisma generate
```

**Paso 3 — Crear modelo de dominio**

Crear `backend/src/domain/models/NuevaEntidad.ts`:

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class NuevaEntidad {
    id?: number;
    nombre: string;

    constructor(data: any) {
        this.id = data.id;
        this.nombre = data.nombre;
    }

    async save() {
        const entityData: any = {
            nombre: this.nombre,
        };

        if (this.id) {
            return await prisma.nuevaEntidad.update({
                where: { id: this.id },
                data: entityData,
            });
        } else {
            return await prisma.nuevaEntidad.create({
                data: entityData,
            });
        }
    }

    static async findOne(id: number): Promise<NuevaEntidad | null> {
        const data = await prisma.nuevaEntidad.findUnique({
            where: { id: id },
        });
        if (!data) return null;
        return new NuevaEntidad(data);
    }
}
```

**Paso 4 — Crear servicio**

Crear `backend/src/application/services/nuevaEntidadService.ts`:

```typescript
import { NuevaEntidad } from '../../domain/models/NuevaEntidad';

export const createNuevaEntidad = async (data: any) => {
    // TODO: agregar validación
    const entity = new NuevaEntidad(data);
    return await entity.save();
};

export const findNuevaEntidadById = async (id: number): Promise<NuevaEntidad | null> => {
    try {
        return await NuevaEntidad.findOne(id);
    } catch (error) {
        console.error('Error al buscar entidad:', error);
        throw new Error('Error al recuperar la entidad');
    }
};
```

**Paso 5 — Crear controller**

Crear `backend/src/presentation/controllers/nuevaEntidadController.ts`:

```typescript
import { Request, Response } from 'express';
import { createNuevaEntidad, findNuevaEntidadById } from '../../application/services/nuevaEntidadService';

export const addNuevaEntidad = async (req: Request, res: Response) => {
    try {
        const result = await createNuevaEntidad(req.body);
        res.status(201).json({ message: 'Entidad creada exitosamente', data: result });
    } catch (error: unknown) {
        if (error instanceof Error) {
            res.status(400).json({ message: 'Error al crear entidad', error: error.message });
        } else {
            res.status(400).json({ message: 'Error al crear entidad', error: 'Error desconocido' });
        }
    }
};

export const getNuevaEntidadById = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Formato de ID inválido' });
        }
        const entity = await findNuevaEntidadById(id);
        if (!entity) {
            return res.status(404).json({ error: 'Entidad no encontrada' });
        }
        res.json(entity);
    } catch (error) {
        res.status(500).json({ error: 'Error interno del servidor' });
    }
};
```

**Paso 6 — Crear rutas**

Crear `backend/src/routes/nuevaEntidadRoutes.ts`:

```typescript
import { Router } from 'express';
import { addNuevaEntidad, getNuevaEntidadById } from '../presentation/controllers/nuevaEntidadController';

const router = Router();

router.post('/', async (req, res) => {
    try {
        await addNuevaEntidad(req, res);
    } catch (error) {
        if (error instanceof Error) {
            res.status(400).send({ message: error.message });
        } else {
            res.status(500).send({ message: 'Error inesperado' });
        }
    }
});

router.get('/:id', getNuevaEntidadById);

export default router;
```

**Paso 7 — Registrar ruta en index.ts**

Editar `backend/src/index.ts`, agregar:

```typescript
import nuevaEntidadRoutes from './routes/nuevaEntidadRoutes';
// ...
app.use('/nueva-entidad', nuevaEntidadRoutes);
```

**Paso 8 — Compilar y probar**

```bash
cd backend
npm run build
npm start
# En otra terminal:
curl http://localhost:3010/nueva-entidad/1
```

### Errores Comunes
- **"Table does not exist"**: Olvidaste ejecutar `npx prisma migrate dev`
- **"Cannot find module"**: Olvidaste `npx prisma generate` o `npm run build`
- **"Cannot GET /nueva-entidad"**: Olvidaste registrar la ruta en `index.ts`

---

## Skill 2: Agregar Endpoint a Entidad Existente

### Precondiciones
- El modelo de dominio ya existe en `backend/src/domain/models/`
- El servicio ya existe o se puede extender

### Pasos

**Paso 1 — Agregar método al modelo de dominio** (si necesario)

Ejemplo: agregar `findAll()` al modelo:

```typescript
static async findAll(): Promise<NombreEntidad[]> {
    const data = await prisma.nombreEntidad.findMany();
    return data.map(d => new NombreEntidad(d));
}
```

**Paso 2 — Agregar función al servicio**

```typescript
export const findAllNombreEntidad = async (): Promise<NombreEntidad[]> => {
    try {
        return await NombreEntidad.findAll();
    } catch (error) {
        console.error('Error al listar entidades:', error);
        throw new Error('Error al recuperar las entidades');
    }
};
```

**Paso 3 — Agregar handler al controller**

```typescript
export const getAllNombreEntidad = async (req: Request, res: Response) => {
    try {
        const entities = await findAllNombreEntidad();
        res.json(entities);
    } catch (error) {
        res.status(500).json({ error: 'Error interno del servidor' });
    }
};
```

**Paso 4 — Agregar ruta**

```typescript
router.get('/', getAllNombreEntidad);
```

**Paso 5 — Compilar**: `npm run build`

---

## Skill 3: Agregar Validación para Nueva Entidad

### Precondiciones
- El archivo `backend/src/application/validator.ts` existe

### Pasos

Editar `backend/src/application/validator.ts`, agregar la función de validación al final del archivo:

```typescript
export const validateNuevaEntidadData = (data: any) => {
    if (data.id) return; // Edición: campos no obligatorios

    // Campos obligatorios
    if (!data.nombre || data.nombre.length < 2 || data.nombre.length > 100) {
        throw new Error('Nombre inválido: debe tener entre 2 y 100 caracteres');
    }

    // Campos con formato específico
    if (data.email && !EMAIL_REGEX.test(data.email)) {
        throw new Error('Email inválido');
    }

    // Campos opcionales con límite de longitud
    if (data.descripcion && data.descripcion.length > 200) {
        throw new Error('Descripción inválida: máximo 200 caracteres');
    }
};
```

### Reglas para Validaciones
1. **Reutilizar regex existentes**: `NAME_REGEX`, `EMAIL_REGEX`, `PHONE_REGEX`, `DATE_REGEX`
2. **Longitudes deben coincidir con `@db.VarChar(N)`** del schema.prisma
3. **Campos obligatorios**: Verificar existencia Y formato
4. **Campos opcionales**: Solo verificar formato SI el campo tiene valor
5. **Mensajes de error en español** y descriptivos

---

## Skill 4: Crear Componente Frontend

### Precondiciones
- La ruta de la API del backend ya existe y funciona

### Pasos

**Paso 1 — Crear componente**

Crear `frontend/src/components/NuevoComponente.js`:

```javascript
import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Button, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const NuevoComponente = () => {
    const [data, setData] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const res = await fetch('http://localhost:3010/ruta-api');
            if (!res.ok) throw new Error('Error al obtener datos');
            const result = await res.json();
            setData(result);
        } catch (err) {
            setError('Error al cargar datos: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Container className="mt-5"><p>Cargando...</p></Container>;

    return (
        <Container className="mt-5">
            <h1 className="mb-4">Título de la Vista</h1>
            {error && <Alert variant="danger">{error}</Alert>}
            <Card className="shadow p-4">
                {/* Contenido del componente */}
            </Card>
        </Container>
    );
};

export default NuevoComponente;
```

**Paso 2 — Agregar ruta en App.js**

Editar `frontend/src/App.js`:

```javascript
import NuevoComponente from './components/NuevoComponente';
// ...
<Route path="/nueva-ruta" element={<NuevoComponente />} />
```

**Paso 3 — Agregar navegación** (opcional)

En el componente dashboard o donde corresponda:

```javascript
<Link to="/nueva-ruta">
    <Button variant="primary">Ir a Nueva Vista</Button>
</Link>
```

### Patrones de Componente por Tipo

| Tipo de Vista | Componentes Bootstrap | Ejemplo Existente |
|---------------|----------------------|-------------------|
| Dashboard | Container, Row, Col, Card, Button | `RecruiterDashboard.js` |
| Formulario | Form, Form.Group, Form.Control, Button, Alert | `AddCandidateForm.js` |
| Tabla/Listado | Container, Card, Table | (por crear) |
| Detalle | Container, Card, Row, Col | (por crear) |

---

## Skill 5: Agregar Migración de Base de Datos

### Precondiciones
- Docker con PostgreSQL corriendo
- Backend compilado al menos una vez

### Pasos

**Paso 1 — Modificar schema**

Editar `backend/prisma/schema.prisma` con los cambios deseados.

**Paso 2 — Generar y aplicar migración**

```bash
cd backend
npx prisma migrate dev --name descripcion_breve_del_cambio
```

Esto genera automáticamente:
- Archivo SQL en `prisma/migrations/YYYYMMDDHHMMSS_descripcion/migration.sql`
- Actualiza el cliente Prisma

**Paso 3 — Verificar migración**

```bash
npx prisma studio  # Abre interfaz web para ver la BD
```

**Paso 4 — Actualizar seed** (si necesario)

Editar `backend/prisma/seed.ts` con datos de ejemplo para los nuevos campos/tablas.

### Errores Comunes
- **"Database not accessible"**: PostgreSQL no está corriendo. Ejecuta `docker-compose up -d`
- **"Migration failed"**: Hay datos que violan la nueva restricción. Limpia la BD o haz la migración compatible.
- **"Drift detected"**: El schema cambió sin migración. Ejecuta `npx prisma migrate dev` para sincronizar.

---

## Skill 6: Crear Test Unitario

### Precondiciones
- Jest configurado (`backend/jest.config.js`)
- Módulo a testear existe

### Pasos

**Paso 1 — Crear directorio de tests** (si no existe)

```bash
mkdir -p backend/src/tests
```

**Paso 2 — Crear archivo de test**

Crear `backend/src/tests/validator.test.ts` (ejemplo para validaciones):

```typescript
import { validateCandidateData } from '../application/validator';

describe('validateCandidateData', () => {
    it('debería aceptar datos válidos de candidato', () => {
        const validData = {
            firstName: 'Juan',
            lastName: 'García',
            email: 'juan@example.com',
            phone: '612345678',
            address: 'Calle Mayor 1'
        };
        expect(() => validateCandidateData(validData)).not.toThrow();
    });

    it('debería rechazar un nombre vacío', () => {
        const invalidData = {
            firstName: '',
            lastName: 'García',
            email: 'juan@example.com'
        };
        expect(() => validateCandidateData(invalidData)).toThrow('Invalid name');
    });

    it('debería rechazar un email inválido', () => {
        const invalidData = {
            firstName: 'Juan',
            lastName: 'García',
            email: 'no-es-un-email'
        };
        expect(() => validateCandidateData(invalidData)).toThrow('Invalid email');
    });

    it('debería aceptar teléfono vacío (campo opcional)', () => {
        const validData = {
            firstName: 'Juan',
            lastName: 'García',
            email: 'juan@example.com'
        };
        expect(() => validateCandidateData(validData)).not.toThrow();
    });

    it('debería saltar validación si se proporciona id (edición)', () => {
        const editData = { id: 1 };
        expect(() => validateCandidateData(editData)).not.toThrow();
    });
});
```

**Paso 3 — Ejecutar tests**

```bash
cd backend
npm test
```

### Patrones de Testing

| Tipo | Qué testear | Mock necesario |
|------|-------------|----------------|
| Validación | Funciones de `validator.ts` | Ninguno |
| Servicio | Lógica de `services/*.ts` | PrismaClient |
| Controller | Manejo de request/response | Servicio + req/res |
| Integración | Endpoints completos | Base de datos de test |

---

## Skill 7: Debugging de Errores Comunes de Prisma

### Error: `P2002 — Unique constraint failed`
**Causa**: Intentas crear un registro con un valor que ya existe en un campo `@unique`.
**Solución**: Verificar que el valor no exista antes de crear, o manejar el error en el servicio:
```typescript
if (error.code === 'P2002') {
    throw new Error('El registro ya existe');
}
```

### Error: `P2025 — Record not found`
**Causa**: Intentas actualizar o eliminar un registro que no existe.
**Solución**: Verificar existencia antes de operar, o manejar el error.

### Error: `PrismaClientInitializationError`
**Causa**: No se puede conectar a la base de datos.
**Solución**:
1. Verificar que Docker esté corriendo: `docker-compose ps`
2. Verificar el puerto en `.env` (DB_PORT)
3. Verificar la URL en `schema.prisma`

### Error: `P2003 — Foreign key constraint failed`
**Causa**: Intentas crear un registro referenciando un ID que no existe en la tabla relacionada.
**Solución**: Verificar que el registro padre exista antes de crear el hijo.

### Error: `The table does not exist in the current database`
**Causa**: No se han aplicado las migraciones.
**Solución**:
```bash
cd backend
npx prisma migrate dev
npx prisma generate
```

### Error: `Drift detected`
**Causa**: El schema.prisma cambió pero no se generó migración.
**Solución**:
```bash
npx prisma migrate dev --name sync_schema
```
