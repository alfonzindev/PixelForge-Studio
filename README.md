# PixelForge Studio

Plataforma modular de optimización y procesamiento privado de imágenes compuesta por **dos aplicaciones completamente independientes**:

1. **`optimizer/`** — Aplicación pública (página oficial + espacio de trabajo con procesamiento 100% local en navegador).
2. **`admin/`** — Centro privado de administración (usuarios, clientes, publicidad, planes/suscripciones, analítica, auditoría, reportes, roles y configuración).

---

## Arquitectura del proyecto

```text
PixelForge-Studio/
├── optimizer/                  # Aplicación pública (ej. https://pixelforge.com)
│   ├── public/                 # Favicon, logotipo SVG, robots.txt
│   ├── src/
│   │   ├── app/                # App.tsx y AppContext (estado global e IndexedDB)
│   │   ├── modules/
│   │   │   ├── landing/        # Página oficial, formatos, ventajas, privacidad y FAQ
│   │   │   ├── auth/           # Inicio de sesión y registro de usuarios
│   │   │   ├── dashboard/      # Resumen de actividad, métricas y accesos rápidos
│   │   │   ├── image-optimizer/# Carga múltiple/carpetas, cola, progreso, comparador y ZIP
│   │   │   ├── image-converter/# Conversión JPG, JPEG, PNG, WebP y AVIF (detección nativa)
│   │   │   ├── image-resizer/  # Medidas personalizadas, escala % y presets
│   │   │   ├── image-compressor/# Perfiles para E-Commerce, Redes Sociales y Web
│   │   │   ├── image-editor/   # Recorte, rotación, flip, tamaño y ajustes de color
│   │   │   ├── batch-processing/# Lotes con renombrado prefijo/sufijo/secuencia y Web Worker
│   │   │   ├── history/        # Mis procesos (IndexedDB) con re-descarga local
│   │   │   ├── favorites/      # Herramientas y configuraciones favoritas
│   │   │   ├── preferences/    # Tema claro/oscuro, defaults y limpieza de datos locales
│   │   │   └── account/        # Datos de cuenta y separación estricta de privacidad
│   │   ├── components/         # Dropzone, CompareModal, ResultsTable, ConfirmDialog, Toasts
│   │   ├── layouts/            # WorkspaceLayout con barra lateral fija (100dvh)
│   │   ├── services/           # imageEngine, imageWorker, indexedDb, authService, adsService
│   │   ├── hooks/              # useAvifSupport
│   │   ├── types/              # Tipos TypeScript
│   │   ├── utils/              # Formateo, ZIP/descargas y lector recursivo de carpetas
│   │   └── styles/             # CSS modular con tokens claro/oscuro
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── admin/                      # Aplicación privada (ej. https://admin.pixelforge.com)
│   ├── public/                 # Favicon, logotipo SVG, robots.txt (Disallow: /)
│   ├── src/
│   │   ├── app/                # App.tsx y AdminContext
│   │   ├── modules/
│   │   │   ├── auth/           # Login exclusivo del centro de administración
│   │   │   ├── dashboard/      # KPIs, gráficos Recharts por periodo y auditoría reciente
│   │   │   ├── users/          # Listado, búsqueda, filtros, perfil, suspensión/restauración
│   │   │   ├── customers/      # Ficha de cliente, notas e historial administrativo
│   │   │   ├── advertisements/ # CRUD de anuncios, imagen, vigencia, ubicación y vista previa
│   │   │   ├── subscriptions/  # Planes Free/Pro/Enterprise y suscripciones (sin cobros falsos)
│   │   │   ├── analytics/      # Gráficos de crecimiento, formatos y distribución
│   │   │   ├── activity-logs/  # Bitácora de auditoría con filtros y exportación CSV
│   │   │   ├── reports/        # Exportación CSV y JSON
│   │   │   ├── roles-permissions/# Matriz RBAC (Superadmin, Admin, Moderador, Soporte)
│   │   │   └── settings/       # Dominios, políticas y checklist Firebase
│   │   ├── components/
│   │   ├── layouts/            # AdminLayout con barra lateral fija (100dvh)
│   │   ├── services/           # adminStore, permissions, firebaseConfig
│   │   ├── types/
│   │   ├── utils/
│   │   └── styles/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── firebase/
│   ├── firebase.json           # Plantilla multi-sitio Firebase Hosting + reglas
│   └── firestore.rules         # Reglas de seguridad Firestore con RBAC y bloqueo de suspendidos
├── .gitignore
└── README.md
```

---

## Principio de privacidad y procesamiento local

- Aunque `optimizer/` se despliegue en un dominio público (`https://pixelforge.com`), **las imágenes se procesan exclusivamente en el navegador del usuario** mediante `OffscreenCanvas` (en Web Workers) y `HTMLCanvasElement` (fallback automático).
- **Ninguna fotografía original o procesada se envía a Firebase ni a servidores externos.**
- El historial de procesos, las configuraciones favoritas y las preferencias persisten en **IndexedDB** (`pixelforge_local_v1`) y pueden borrarse completamente con un clic desde **Preferencias**.
- En producción, Firebase Authentication y Firestore gestionan **únicamente** cuentas, metadatos de perfil, planes, anuncios y registros administrativos.

---

## Requisitos previos

- **Node.js 22.12+** (o superior; verificado con Node 24).
- **npm 10+**.

---

## Instalación y ejecución local (desarrollo)

Cada aplicación se instala y ejecuta de manera independiente en su propia terminal:

### 1. Aplicación pública (`optimizer`)

```bash
cd optimizer
cp .env.example .env.local
npm install
npm run dev
```

Se abrirá en `http://localhost:5173`.

- **Cuenta demo:** `demo@pixelforge.app` (cualquier contraseña de 6+ caracteres) o crea una cuenta nueva en `/register`.

### 2. Centro de administración (`admin`)

```bash
cd admin
cp .env.example .env.local
npm install
npm run dev
```

Se abrirá en `http://localhost:5174`.

- **Cuentas demo por rol** (cualquier contraseña de 6+ caracteres):
  - Superadministrador: `superadmin@pixelforge.com`
  - Administrador: `admin@pixelforge.com`
  - Moderador: `moderador@pixelforge.com`
  - Soporte: `soporte@pixelforge.com`

---

## Compilación para producción

```bash
# Compilar optimizer
cd optimizer
npm run build
# Salida lista en optimizer/dist/

# Compilar admin
cd ../admin
npm run build
# Salida lista en admin/dist/
```

También puedes validar tipos TypeScript sin generar bundle:

```bash
npm run typecheck
```

---

## Despliegue en hosting con dominios propios

Las dos aplicaciones están diseñadas para publicarse como sitios independientes, por ejemplo:

- `https://pixelforge.com` → contenido de `optimizer/dist`
- `https://admin.pixelforge.com` → contenido de `admin/dist`

### Variables de entorno

Copia `.env.example` en cada aplicación o define las variables en tu proveedor de hosting (Firebase Hosting, Cloudflare Pages, Vercel, Netlify, Nginx, etc.):

- En `optimizer`: `VITE_APP_URL`, `VITE_BACKEND_MODE`, `VITE_FIREBASE_*`
- En `admin`: `VITE_ADMIN_APP_URL`, `VITE_PUBLIC_SITE_URL`, `VITE_BACKEND_MODE`, `VITE_ADMIN_API_URL`, `VITE_FIREBASE_*`

> **Seguridad:** nunca incluyas claves privadas (`serviceAccountKey.json`, secretos de pasarelas de pago o tokens de servidor) en variables `VITE_*`.

### Despliegue con Firebase Hosting multi-sitio (opcional)

El archivo `firebase/firebase.json` incluye la configuración preparada para dos targets (`optimizer` y `admin`) con encabezados de seguridad, `X-Robots-Tag: noindex, nofollow` para el panel administrativo y rewrites SPA, junto con `firebase/firestore.rules` para aplicar:

- Autorización mediante Custom Claims (`request.auth.token.role`).
- Restricción de escritura para cuentas suspendidas o desactivadas.
- Bitácora `auditLogs` inmutable.
- Separación estricta de colecciones administrativas frente a datos públicos.

---

## Alcance actual y transición a producción

Mientras `VITE_BACKEND_MODE=demo`, las cuentas, anuncios, planes y registros administrativos funcionan localmente en el navegador con etiquetas explícitas de **Modo Demostración**. Antes de operar con clientes reales en producción:

1. Activar Firebase Authentication y asignar Custom Claims de roles desde un backend seguro (Cloud Functions / Admin SDK).
2. Desplegar `firebase/firestore.rules`.
3. Implementar endpoints administrativos en Cloud Functions para revocar sesiones y deshabilitar usuarios suspendidos en Firebase Auth.
4. Conectar un proveedor de pagos real mediante webhooks del lado servidor si se habilitan suscripciones de pago.
