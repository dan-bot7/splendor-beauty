# Splendor Beauty

Sitio web estatico para Splendor Beauty, creado con HTML, CSS y JavaScript separados.

## Sitio publicado

Produccion en Vercel:

https://splendor-beauty.vercel.app

## Estructura

- `index.html`: pagina de inicio.
- `tratamientos.html`: tratamientos corporales y faciales.
- `paquetes.html`: paquetes sugeridos.
- `antes-despues.html`: galeria de resultados.
- `preguntas-frecuentes.html`: preguntas frecuentes.
- `contacto.html`: contacto, horarios y mapa.
- `reservacion.html`: formulario que prepara el mensaje de WhatsApp.
- `css/styles.css`: estilos del sitio.
- `js/main.js`: menu movil, animaciones, FAQ, seleccion de tratamientos y mensaje de WhatsApp.
- `assets/images/`: imagenes del sitio.

## Deploy en Vercel

El proyecto esta preparado como sitio estatico.

Configuracion recomendada en Vercel:

- Framework Preset: `Other`
- Root Directory: raiz del proyecto
- Build Command: vacio
- Output Directory: `.`
- Install Command: vacio

Tambien se puede subir con Vercel CLI:

```bash
vercel
vercel --prod
```

`vercel.json` activa URLs limpias, evita slash final y agrega headers basicos.

## Nota sobre folios

El folio no se muestra al cliente. Se genera al enviar el formulario y se agrega solo al mensaje de WhatsApp.

Para garantizar folios unicos de forma centralizada entre todos los usuarios, se necesitara un backend con base de datos. Ver `NOTAS_DESPLIEGUE.md`.
