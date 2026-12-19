# Arquitectura: monolito MVC

La plataforma es **un solo despliegue** (una app Next.js + una base PostgreSQL) organizado internamente con el patrón **Modelo–Vista–Controlador**. No hay microservicios: todas las capas viven en el mismo proceso y se comunican con llamadas a funciones. La separación es lógica y está **verificada por pruebas automáticas**.

```
                ┌──────────────────────────── Next.js (un proceso) ────────────────────────────┐
 Navegador ───► │  app/  (router)          páginas, layouts y rutas API: adaptadores delgados  │
 Meta (WA) ───► │    │                                                                         │
                │    ├──► views/           VISTA: componentes React (sin acceso a datos)       │
                │    ├──► actions/         adaptadores "use server": sesión + revalidación     │
                │    ▼                                                                         │
                │  controllers/            CONTROLADOR: casos de uso, autorización por rol     │
                │    │                                                                         │
                │    ├──► services/        integraciones: agente IA, WhatsApp, logística…      │
                │    ▼                                                                         │
                │  models/domain/          MODELO: reglas de negocio puras (zod, cálculos)     │
                │  models/repositories/    MODELO: acceso a datos (único lugar con Prisma)     │
                │    │                                                                         │
                │  lib/                    infraestructura: db, auth (cookie JWT), fechas, tel │
                └────┼─────────────────────────────────────────────────────────────────────────┘
                     ▼
                 PostgreSQL
```

## Capas y responsabilidades

| Capa | Carpeta | Hace | No hace |
|---|---|---|---|
| Router | `src/app/` | Lee `params`/`searchParams`, exige sesión (`requireUser`), llama a **un** controlador y pinta **una** vista. `notFound()` si el controlador devuelve `null`. | Consultas a BD, reglas de negocio, JSX extenso |
| Vista | `src/views/{public,admin,shared}/` | Presentación. Recibe un *view model* tipado (`HomeViewModel`, `RequestDetailViewModel`…). Los componentes cliente invocan *server actions*. | Importar Prisma, repositorios, servicios o controladores (solo `import type`) |
| Adaptadores | `src/actions/` | Server Actions: resuelven el usuario de la sesión, delegan en el controlador, `revalidatePath`, `after()` para trabajo en segundo plano. | Reglas de negocio, acceso a BD |
| Controlador | `src/controllers/` | Casos de uso (`crmController.changeStatus`, `quoteController.save`…). Reciben un `Actor` y llaman a `authorize()` (defensa en profundidad). Devuelven `ActionResult` o un *view model*. | Importar `next/*` o React: son funciones TypeScript puras y testeables |
| Servicios | `src/services/` | Integraciones y orquestación reutilizable: agente IA (Claude), WhatsApp Cloud API, bloqueo logístico, notificaciones, flujo automático de leads. | Conocer controladores o vistas |
| Modelo · dominio | `src/models/domain/` | Reglas puras: esquemas zod, cálculo de disponibilidad, presupuesto + IVA, ciclo de vida de estados, calendario, prompt del agente. | Tocar la BD, la red o el framework |
| Modelo · repositorios | `src/models/repositories/` | Todo el acceso a datos con Prisma, agrupado por agregado (`requestRepository`, `assetRepository`…). Transacciones (`replaceQuote`) y reintentos (ticket único). | Lógica de negocio |
| Infraestructura | `src/lib/` | Cliente Prisma, sesión JWT en cookie, utilidades de fecha (UTC−5) y teléfono (+593). | Depender de capas de la aplicación |

**Regla de dependencias:** `app → views | actions | controllers → services → models → lib`. Una capa nunca importa a una capa superior. La prueba `tests/architecture/layers.test.ts` analiza los imports de todo `src/` y falla si alguien rompe la regla. Por ejemplo, falla si una vista importa `@/lib/db` o si un controlador importa `next/navigation`.

### Ejemplo de flujo: confirmar una solicitud en el CRM

1. **Vista** `views/admin/crm/Kanban.tsx`: el usuario arrastra la tarjeta a *Confirmado* y se llama a `changeStatus(id, "CONFIRMADO")`.
2. **Adaptador** `actions/admin.actions.ts`: `requireUser("crm")`, luego `crmController.changeStatus(actor, …)`, luego `revalidatePath`.
3. **Controlador** `controllers/admin/crm.controller.ts`:
   - `authorize(actor, "crm")`.
   - `planStatusChange()` (dominio) decide reservar el inventario y pausar la IA.
   - `logisticsService.blockFor()` calcula montaje − traslado → desmontaje + traslado.
   - `checkAvailability()` y `shortageWarning()` (dominio) detectan sobre-reservas.
   - `requestRepository.update()` y `activityRepository.log()` guardan el cambio.
4. Vuelve un `ActionResult { ok, message }` y la vista muestra la advertencia si existe.

## Pruebas

```
            ▲   E2E (Playwright)            11  flujos reales en el navegador sobre el build de producción
           ▲▲▲  Integración (PostgreSQL)    13  controladores + repositorios contra una BD real
         ▲▲▲▲▲▲ Unitarias + arquitectura  139  dominio, controladores y servicios con dobles; regla de capas
```

| Suite | Comando | Qué cubre | Requiere |
|---|---|---|---|
| Unitarias | `npm run test:unit` | `tests/unit/domain`: reglas puras (disponibilidad, presupuesto, lead, estados, calendario, prompt IA). `tests/unit/controllers`: casos de uso con `vi.spyOn` sobre repositorios. `tests/unit/services`: WhatsApp, logística, agente, automatización. | Nada |
| Arquitectura | `npm run test:arch` | Regla de dependencias entre capas, componentes cliente sin módulos de servidor. | Nada |
| Cobertura | `npm run test:coverage` | Unitarias + arquitectura con umbrales mínimos (dominio ≥ 90 % de líneas). Reporte HTML en `coverage/`. | Nada |
| Integración | `npm run test:integration` | Flujo de lead completo, CRM con bloqueo logístico real, presupuesto transaccional, cruces de citas, inventario, configuración, usuarios y tablero. Cada prueba parte de tablas vacías. | PostgreSQL y una base `*_test` |
| E2E | `npm run test:e2e` | Landing, catálogo, wizard de 4 pasos hasta el ticket y el lead visible en el CRM, login y roles, recorrido del panel, menú móvil y API (health, feed, webhook). | `npm run build` y una base sembrada |

`npm test` ejecuta las suites rápidas (unitarias + arquitectura); `npm run check` añade lint y tipos.

### Ejecutar integración y E2E en local

```bash
docker compose up -d db   # o cualquier PostgreSQL local
psql -U gallardo -h localhost -c "CREATE DATABASE gallardo_test;" -c "CREATE DATABASE gallardo_e2e;"

npm run test:integration  # aplica migraciones (migrate deploy) en gallardo_test

DATABASE_URL=postgresql://gallardo:gallardo@localhost:5432/gallardo_e2e npx prisma migrate deploy
DATABASE_URL=postgresql://gallardo:gallardo@localhost:5432/gallardo_e2e npx prisma db seed
npm run build && npm run test:e2e   # levanta `next start` en :3300 contra gallardo_e2e
```

Variables: `TEST_DATABASE_URL` y `E2E_DATABASE_URL`. La suite de integración se niega a correr si el nombre de la base no contiene `test`, porque trunca tablas.

### Integración continua

`.github/workflows/produccionesgallardo-ci.yml` (en la raíz del repositorio):

1. **calidad**: lint, typecheck, unitarias + arquitectura con cobertura.
2. **integracion-e2e**: un servicio PostgreSQL 16, pruebas de integración, semilla, build y Playwright. El reporte se publica si algo falla.

## Decisiones

- **Monolito y no microservicios.** Un solo equipo, un dominio acotado y un despliegue en un solo servidor (Docker + Cloudflare Tunnel). Las capas MVC dan la separación necesaria sin el costo operativo de varios servicios.
- **Repositorios y servicios como objetos exportados** (`export const requestRepository = { … }`). Así las pruebas los sustituyen con `vi.spyOn` sin un contenedor de inyección de dependencias.
- **Controladores sin `next/*`.** El mismo caso de uso sirve a una página, una Server Action o una ruta API, y se prueba sin levantar Next.js.
- **Autorización en dos niveles.** El adaptador valida la sesión con `requireUser` y el controlador vuelve a validar el rol con `authorize`, porque las Server Actions se pueden invocar directamente.
