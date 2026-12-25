# Villa & Garage

## 🌐 [Ver la web en directo](https://diker2.github.io/villa-garaje/)

Galería web de villas de arquitectura contemporánea, cada una con su fachada delantera, su parte trasera y los coches de su garaje.

## Qué puedes hacer

- Filtrar las villas por país y por estilo.
- Cambiar entre la fachada y la parte trasera.
- Abrir una ficha con la descripción y la lista de coches.
- Añadir una villa desde un formulario, iniciando sesión con una cuenta autorizada.
- Ver fotos de interior.
- Exportar los datos para guardarlos en `js/data.js`.

## Tecnologías

HTML, CSS, JavaScript sin frameworks y Tailwind CSS (por CDN).

## Estructura

```
index.html              estructura de la página
css/styles.css          estilos propios
js/tailwind-config.js   colores y fuentes
js/data.js              datos de las villas
js/app.js               filtros, tarjetas y ventanas
img/                    fotos
```

## Cómo verlo

Descarga el proyecto y abre `index.html` en el navegador. No hay que instalar nada, pero sí necesitas conexión a internet para Tailwind y las fuentes.

## Base de datos

Las villas se guardan en Firebase (Firestore). Solo las cuentas autorizadas pueden editarlas.

Última actualización: 25 de diciembre de 2026.
