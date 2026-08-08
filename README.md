# Splendor Beauty

Sitio estático para Splendor Beauty, construido con HTML, CSS y JavaScript nativo. No requiere framework ni dependencias de producción.

## Desarrollo y validación

```bash
npm run build
npm run check
```

El build genera `js/products-data.js` a partir de las fotografías disponibles en el directorio de productos.

## Agregar un producto

1. Optimiza la fotografía. Se recomienda WebP o AVIF, encuadre vertical 4:5 y un peso razonable para web.
2. Guárdala en `public/images/productos/`.
3. Usa un nombre descriptivo, por ejemplo `serum-vitamina-c.webp`.
4. Ejecuta `npm run build` para comprobar el catálogo localmente.
5. Haz commit y push.
6. Durante el deploy, el build detectará la imagen y el producto aparecerá automáticamente en `/productos`.

El nombre visible se obtiene del archivo: `protector-solar-facial.webp` se convierte en `Protector Solar Facial`. No hace falta editar HTML ni JavaScript. Se aceptan `.avif`, `.webp`, `.jpg`, `.jpeg` y `.png`.

Mientras la carpeta no tenga imágenes, la página de productos muestra un estado vacío terminado y un acceso a WhatsApp.

## Estructura

- `index.html`: inicio.
- `tratamientos.html`: tratamientos faciales y corporales.
- `productos.html`: catálogo generado y estado vacío.
- `paquetes.html`: paquetes actuales.
- `antes-despues.html`: resultados reales.
- `preguntas-frecuentes.html`: acordeón accesible.
- `contacto.html`: ubicación, horarios y modalidades.
- `reservacion.html`: formulario corto que prepara un mensaje de WhatsApp.
- `scripts/generate-products.mjs`: detección de productos durante el build.
- `css/styles.css` y `js/main.js`: sistema visual e interacciones.

## Deploy

Vercel ejecuta `npm run build` y sirve la raíz como sitio estático con URLs limpias.
