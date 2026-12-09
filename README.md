# RGM Experiences

Sitio web de RGM: departamentos de alquiler temporario en Mendoza y experiencias (tours de bodegas, alta montaña, cabalgatas y paquetes). Español, inglés y portugués, con detección automática del idioma del dispositivo.

## Páginas
- `index.html`: home (hero con buscador, slider de departamentos, experiencias, testimonios, galería, contacto, FAQ).
- `propiedades/`: listado de departamentos (`?in=AAAA-MM-DD&out=AAAA-MM-DD&guests=N`).
- `experiencias/`: listado de todas las experiencias con filtros (día completo, medio día, paquetes; `?tipo=day|half|pack`).
- `experiencias/<slug>/`: ficha de cada experiencia (itinerario, qué incluye, info útil y consulta). El contenido está en `js/exp-detail.js`.
- `propiedades/<slug>/`: ficha de cada departamento (galería, descripción, comodidades, ubicación, reseñas y consulta). El contenido está en `js/detail.js`; para sumar un departamento agregalo en `js/data.js` y `js/detail.js` y corré `python3 src/build.py`.

## Precios y reservas online
- Los precios, las noches ocupadas y la estadía mínima salen de Beds24 (lo que se edita en Tarifas del PMS) y los precios de las experiencias del catálogo del PMS, por `GET /api/public/stays` (guardado un minuto en el CDN).
- Con las reservas online activas (PMS → Configuración → Reservas web), "Reservar" crea la reserva en Beds24 como pendiente (`POST /api/public/reserve`, código `WEB-XXXXXX`): bloquea las fechas, el huésped transfiere la seña (dólares o pesos al dólar del PMS) y manda el comprobante por WhatsApp. Al registrar la seña en el PMS queda confirmada; si no llega en el plazo, se cancela sola.
- Las experiencias quedan como ventas pendientes en el PMS: el cupo se confirma por WhatsApp antes de pagar.
- Sin reservas online (o un departamento sin precio en Beds24), el panel arma la consulta y la manda por WhatsApp al administrador, como antes (siempre en español, con el idioma del huésped indicado).
- Airbnb y Booking.com cobran un recargo sobre el precio de la web (20 %, decisión de RGM). Lo aplica Beds24 con el multiplicador de cada canal (`*1.2` en la configuración de Booking.com y de Airbnb de cada departamento); el PMS guarda el porcentaje en Configuración → Canales y lo usa para mostrar esos precios en Tarifas. Los precios se cambian sólo en el PMS: Booking y Airbnb no le devuelven cambios a Beds24.
- Cada departamento de `js/data.js` lleva `b24` (id de su habitación en Beds24) y cada experiencia `pms` (id en el catálogo del PMS).
- Prueba del servidor con Beds24 y Supabase simulados: `cd admin-src && node scripts/public-check.mjs`.

## Editar contenido
- `js/data.js`: número de WhatsApp del administrador, departamentos (capacidad, cochera, id de Beds24), extras, experiencias (id del PMS), testimonios, FAQ y galería.
- `js/i18n.js`: todos los textos en ES / EN / PT.
- `css/styles.css`: estilos base y componentes.
- `css/v2.css`: sistema visual editorial (tipografías, botones, hero, secciones). Va después de styles.css.

## Estructura de fuentes (HTML)
Las páginas (`index.html`, `propiedades/` y `propiedades/<slug>/` de cada departamento) se generan desde `src/`:
```
python3 src/build.py
```
Editá `src/content.html` (home y partes compartidas) o `src/props-main.html` (listado) y volvé a correr el script.

## Fuentes tipográficas
- Titulares: **Gambarino** · textos y etiquetas: **Supreme** (Fontshare, licencia ITF Free Font: uso comercial gratuito). Archivos en `fonts/`.
- El logo "RGM" del menú y del pie es el trazo vectorial del logo original (símbolo `#rgm-word` en `src/content.html`), no depende de ninguna fuente.

## Librerías (CDN)
GSAP 3.13 (ScrollTrigger, SplitText, Draggable, Inertia), Lenis, flatpickr.

## Fotos
Las fotos de `img/` son de muestra (Freepik, requieren atribución). Reemplazar por fotos propias de RGM.

## Publicar
Es un sitio estático: subir el contenido del repo (sin `src/`) a Hostinger, o activar GitHub Pages.
