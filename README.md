# Splendor Beauty

Sitio híbrido para Splendor Beauty: interfaz pública en HTML, CSS y JavaScript nativo, más funciones serverless de Vercel para autenticación y administración de contenido.

## Desarrollo y validación

```bash
npm run build
npm run check
```

El administrador gestiona productos y resultados desde `/admin`, sin editar archivos ni volver a desplegar. El manifiesto generado desde `public/images/productos/` permanece únicamente como respaldo compatible con la versión anterior.

## Estructura

- `index.html`: inicio.
- `tratamientos.html`: tratamientos faciales y corporales.
- `productos.html`: catálogo generado y estado vacío.
- `paquetes.html`: paquetes actuales.
- `antes-despues.html`: resultados reales.
- `preguntas-frecuentes.html`: acordeón accesible.
- `contacto.html`: ubicación, horarios y modalidades.
- `reservacion.html`: formulario corto que prepara un mensaje de WhatsApp.
- `api/`: autenticación, CRUD, contenido público y páginas protegidas.
- `css/admin.css` y `js/admin.js`: interfaz administrativa.
- `scripts/generate-products.mjs`: catálogo estático de respaldo durante el build.
- `scripts/migrate.mjs`: migración idempotente de PostgreSQL.
- `css/styles.css` y `js/main.js`: sistema visual e interacciones.

## Deploy

Vercel ejecuta `npm run build` y sirve la raíz como sitio estático con URLs limpias.

## Configuración del administrador

El panel está disponible en `/admin`. Las páginas privadas y todas las rutas `/api/admin/*` verifican la sesión en el servidor. La sesión utiliza una cookie firmada con `HttpOnly`, `SameSite=Lax`, expiración de 10 horas y `Secure` en producción.

### Servicios persistentes

- **Base de datos:** PostgreSQL mediante `DATABASE_URL`. Guarda usuarios administrativos, metadata de productos y pares Antes/Después.
- **Imágenes:** Vercel Blob mediante `STORAGE_TOKEN`. Los archivos no se guardan en el filesystem efímero de Vercel.

La base de datos y el almacenamiento están desacoplados: PostgreSQL conserva metadata y URLs; Blob conserva los archivos.

### 1. Generar el hash de la contraseña

```bash
npm run admin:hash-password
```

El comando solicita la contraseña sin mostrarla y escribe únicamente un hash bcrypt. Copia ese resultado a `ADMIN_PASSWORD_HASH`. Nunca guardes la contraseña original en archivos o variables públicas.

### 2. Generar el secreto de sesión

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Copia el resultado a `SESSION_SECRET`. Debe ser único para este proyecto y tener al menos 32 caracteres.

### 3. Crear la configuración local

Copia `.env.example` a `.env.local` y completa:

```env
ADMIN_USERNAME=
ADMIN_PASSWORD_HASH=
SESSION_SECRET=
DATABASE_URL=
STORAGE_TOKEN=
```

Los archivos `.env`, `.env.local`, `.env.production` y `.env.*.local` están excluidos de Git. Ningún secreto utiliza prefijos públicos.

### 4. Preparar la base de datos

```bash
npm run db:migrate
```

Las funciones también ejecutan migraciones idempotentes al iniciar, pero se recomienda ejecutar el comando antes del primer acceso.

### 5. Configurar Vercel

En **Project Settings → Environment Variables**, configura al menos para **Production**:

```text
ADMIN_USERNAME
ADMIN_PASSWORD_HASH
SESSION_SECRET
DATABASE_URL
STORAGE_TOKEN
```

Replica las variables en Preview o Development solo cuando esos entornos necesiten un panel funcional. No uses `NEXT_PUBLIC_`, `VITE_` ni `PUBLIC_` para estos valores.

### 6. Acceder al panel

Después del despliegue abre `/admin`. La credencial del entorno funciona como bootstrap. Cuando se cambia la contraseña desde `/admin/configuracion`, el nuevo hash se guarda en `AdminUser` dentro de PostgreSQL y reemplaza la credencial bootstrap. El cambio incrementa la versión de sesión e invalida las sesiones anteriores.

## Operación del panel

- Los productos pueden crearse, editarse, eliminarse, publicarse y despublicarse.
- Los resultados administran fotografías separadas de Antes y Después.
- Todo contenido nuevo se guarda como `DRAFT`.
- Un resultado no puede publicarse sin ambas imágenes.
- Solo el contenido `PUBLISHED` aparece en las APIs públicas.
- Publicar o despublicar no requiere GitHub, commit ni redeploy.

## Comprobaciones

```bash
npm run build
npm run check
npm test
```
