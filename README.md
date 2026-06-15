# yachay-dashboard 📊

> Panel interno de gestión de solicitudes de Proyección Social — UNCP.
> Parte del sistema Yachay · **Hackatón Transformagob 2026**


---

## ¿Qué hace este repo?

Es la interfaz interna que usa la secretaría de Proyección Social de la UNCP. Permite revisar, gestionar y hacer seguimiento de todas las solicitudes que llegan por WhatsApp, asignar responsables, cambiar estados y notificar al solicitante automáticamente.

Acceso protegido con **Clerk** (solo personal autorizado).

---

## Estructura

```
yachay-dashboard/
├── app/
│   ├── lib/
│   │   └── turso.server.ts   ← cliente Turso (libSQL)
│   ├── routes/
│   │   ├── dashboard.tsx     ← panel principal (loader + action + UI completa)
│   │   ├── sign-in.tsx       ← login institucional con Clerk
│   │   ├── sign-up.tsx       ← registro
│   │   └── home.tsx          ← redirect a dashboard
│   ├── routes.ts             ← definición de rutas
│   ├── root.tsx              ← layout raíz
│   └── app.css               ← estilos globales
└── .env                      ← variables de entorno (no subir al repo)
```

---

## Stack

| | |
|---|---|
| Framework | Remix (React Router v7) |
| Auth | Clerk |
| Base de datos | Turso (libSQL) vía `@libsql/client` |
| Notificaciones | `POST /notificar` al backend (yachay-app) |
| Deploy | Vercel |
| Estilos | CSS-in-JS inline (sin dependencias de UI) |
| Responsive | Desktop 1920×1080 + móvil (iPhone 14) |

---

## Funcionalidades

### Pestaña Gestión

- Tabla (desktop) / tarjetas (móvil) con todas las solicitudes, ordenadas por prioridad
- Filtro por estado y por periodo de convocatoria
- **Modal "Gestionar"** al hacer clic en cada solicitud:
  - Ver datos completos del solicitante (nombre, DNI, comunidad, descripción)
  - Ver sugerencia de la IA (facultad + términos clave)
  - Cambiar estado: `recibida → derivada → observada → evaluada → admitido / rechazado`
  - Campo de observación (obligatorio cuando estado = `observada`)
  - Asignar valencia: `monovalente` o `polivalente`
  - Asignar facultad responsable
  - **Asignar encargado / responsable** (docente, coordinador, etc.)
  - Al guardar: notifica automáticamente al solicitante por WhatsApp

### Pestaña Analítica

- KPIs: tiempo promedio de atención, tasa de admisión
- Gráfica de dona: distribución por estados
- Barras: demanda por facultad y por comunidad
- Exportar a Excel por periodo

### Pestaña Convocatorias

- Crear y editar periodos de convocatoria (fecha de apertura y cierre)
- El bot lee esta tabla en tiempo real para decidir si registrar como `convocatoria` o `voluntariado`

### Indicadores de gestión

- Días en estado actual y días totales por solicitud
- Alerta visual de solicitudes "estancadas" (más de 5 días sin movimiento)
- Banner con cuenta regresiva al cierre de la convocatoria activa

---

## Estados del flujo

```
recibida → derivada → observada → evaluada → admitido
                                           → rechazado
```

Cada cambio de estado genera:
1. `UPDATE solicitudes` en Turso
2. `INSERT historial_estados` con comentario
3. `POST /notificar` al backend → WhatsApp al solicitante

---

## Variables de entorno

Crear `.env` en la raíz del repo:

```env
# Turso (misma base que los otros repos)
TURSO_DATABASE_URL=libsql://yachay-uncp-<usuario>.aws-us-east-1.turso.io
TURSO_AUTH_TOKEN=<token>

# Backend (para enviar notificaciones)
BACKEND_URL=https://<yachay-app-publica>

# Clerk
CLERK_PUBLISHABLE_KEY=pk_live_...
CLERK_SECRET_KEY=sk_live_...
```

> **Importante:** la URL de Turso debe reemplazar `libsql://` → `https://` en el cliente (ya está aplicado en `turso.server.ts`).

---

## Correr en local

```bash
# Instalar dependencias
npm install

# Arrancar en modo desarrollo
npm run dev
# → http://localhost:5173
```

Para que las notificaciones funcionen en local, el `BACKEND_URL` debe apuntar a la URL pública de ngrok del backend (`yachay-app`).

---

## Despliegue en Vercel

```bash
# 1. Push al repo de GitHub
git push origin main

# 2. En Vercel: importar el repo, framework Remix/Vite
# 3. Agregar variables de entorno:
#    TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, BACKEND_URL
#    CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY
# 4. Deploy
```

Después del deploy, en el panel de Clerk:
- Agregar el dominio de Vercel a los dominios permitidos
- Configurar la URL de redirect post-login a `/dashboard`

---

## Repos relacionados

| Repo | Descripción |
|---|---|
| [`yachay-app`](https://github.com/devchuz/yachay-app) | Backend Python (FastAPI + LangGraph + clasificador) |
| [`yachay-seguimiento`](https://github.com/devchuz/yachay-seguimiento) | Página pública de seguimiento para el comunero (Remix) |

Los 3 repos comparten la misma base Turso (`TURSO_DATABASE_URL`).