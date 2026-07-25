# Notas de despliegue

## Vercel ahora

El sitio puede desplegarse en Vercel como proyecto estatico.

Deploy actual:

- Proyecto: `splendor-beauty`
- Produccion: https://splendor-beauty.vercel.app

Pasos recomendados:

1. Subir el proyecto a GitHub.
2. Importar el repositorio en Vercel.
3. Elegir `Other` como framework.
4. Dejar vacios `Build Command` e `Install Command`.
5. Usar `.` como `Output Directory`.

No se requieren variables de entorno para la version actual.

## Railway despues

Railway necesita que el proyecto levante un proceso web escuchando el puerto asignado en `PORT`. Cuando se vaya a pagar/usar Railway, hay que elegir una de estas opciones:

Opcion A: Node + serve

```json
{
  "scripts": {
    "start": "serve . -l tcp://0.0.0.0:$PORT"
  },
  "dependencies": {
    "serve": "^14.2.4"
  }
}
```

Opcion B: Docker/Nginx

- Crear un `Dockerfile`.
- Copiar los archivos estaticos al contenedor.
- Exponer el puerto que Railway asigne con `PORT`.

## Pendiente importante para folios globales

El folio actual se genera en el navegador con fecha precisa y UUID, y no se muestra al cliente. Es muy poco probable que se repita, pero al ser sitio estatico no existe una base central para reservar folios.

Si se necesita garantia total entre todos los usuarios, hay que agregar backend:

- Vercel Functions o Railway API.
- Base de datos pequeña.
- Endpoint para crear folio unico antes de abrir WhatsApp.
- Guardar folio, fecha, nombre, telefono y tratamientos solicitados.

## Recomendacion futura

Cuando el negocio empiece a recibir mas citas, conviene mover el formulario a un backend para guardar solicitudes, evitar duplicados y tener historial interno.
