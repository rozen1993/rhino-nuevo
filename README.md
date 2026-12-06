# Rhino Audiovisuales · nueva web (avance)

Avance de la nueva web de Rhino Audiovisuales, hecho con [Astro](https://astro.build). Desde el 01-12-2026, Vercel compila la **versión de lanzamiento** (`vercel.json`) para el dominio `https://rhinoaudiovisuales.com`: 24 páginas indexables, sitemap y redirecciones de la web antigua. En local, `npm run build` genera la versión de revisión, con todo en `noindex` y las páginas pendientes «en construcción».

## Verla en tu computadora

Necesitas Node.js 24.14.1 o superior (lo exige `package.json`).

```bash
npm ci
npm run dev       # modo desarrollo en http://127.0.0.1:4323
```

Para ver la versión compilada, tal como quedaría publicada:

```bash
npm run build
npx astro preview --host 127.0.0.1 --port 4400   # http://127.0.0.1:4400
```

## Qué incluye este avance

Actualizado el 01-12-2026.

- **Home** (`/`). La sección «Servicios para tu proyecto» muestra tres escenas vivas: Cobertura, Streaming y Catering, cada una con su foto y su efecto animado. El panel elegido se abre como escena.
- **18 páginas de servicios con el diseño «escena»:** cada una abre con una cabecera a pantalla completa con animación propia sobre la foto, como luces, haces, pantallas LED, vapor, flashes, ondas de sonido, confeti o formas de motion graphics. Cada una tiene además al menos un bloque animado propio de su servicio:
  - **índice de servicios** (`/servicios/`): visor de cámara de fotos;
  - **cobertura de eventos:** visor y fotogramas de cámara;
  - **streaming y podcast:** visor «en vivo»;
  - **catering:** momentos de la jornada;
  - **organización de eventos:** escaleta;
  - **producción audiovisual:** línea de tiempo de edición;
  - **video corporativo:** claquetas;
  - **bodas:** álbum que se revela;
  - **spots:** del boceto a la toma;
  - **drones:** vista que gana altura al bajar;
  - **inmobiliaria:** plano con recorrido;
  - **sonido y proyectores:** imagen que se enfoca y ecualizador;
  - **activaciones BTL:** ráfaga de confeti;
  - **maestro de ceremonias:** tarjeta del conductor;
  - **fotografía publicitaria:** vista general, detalle y composición;
  - **redes sociales:** calendario de contenidos;
  - **animación y motion graphics** (nueva): muestras animadas en vivo, editor de curvas y formatos;
  - **estudio fotográfico** (nueva): selector de sesiones con flash y hoja de contactos.
- **Show infantil navideño:** telón animado.
- **Menú orbital:** al pulsar «Servicios» o «Portafolio», esa opción pasa al centro y la rodean sus páginas. En Portafolio aparecen los seis proyectos de la home, y cada uno abre su video dentro de la página.
- **Barra fija de redes** (WhatsApp, Facebook, Instagram) en el borde derecho, con las cuentas reales de Rhino.
- **Cortina de marca** al pasar de una página a otra. No bloquea el scroll.
- **Movimiento reducido:** si el sistema pide reducir el movimiento, todo se ve quieto y completo. Las animaciones se detienen fuera de pantalla.
- **Portafolio de la home:** seis proyectos en mosaico de tres columnas, entre ellos Kusi Warma (Redinter) y Perspectivas 2025 (Gestión). Al pulsar play, el video se abre dentro de la página (YouTube sin cookies) y se cierra con la X, Escape o un clic fuera.
- **Nosotros:** versión sin nombres ni rostros, con una tira de cinco planos que enlaza a cada línea de servicio.
- **Contacto:** horario, teléfono, WhatsApp y correo de Rhino. El formulario solo aparece cuando se publique la Política de privacidad.
- **Páginas que se publican (opción A):** en un build de producción solo se generan y enlazan las páginas aprobadas; las demás (Pantallas LED, Fiesta de fin de año, Portafolio y casos, Privacidad) no existen ni se enlazan. En esta versión de revisión siguen visibles con el aviso «en construcción».
- **Vercel:** `vercel.json` con las redirecciones de `/index.html` y `/show.html`, y la función `api/consulta.js`, preparada para enviar el formulario a info@ (necesita las variables `RHINO_SMTP_*`; sin ellas no envía nada).

## Avisos para revisar

- **Fotos:**
  - Las fotos de cabecera y de los bloques son **ilustraciones creadas con IA**, sin rostros reconocibles ni textos.
  - Sirven para el diseño y se sustituirán por fotos propias antes del lanzamiento.
  - No representan eventos, clientes ni instalaciones reales de Rhino.
- **Contenido aprobado por Rhino** (30-11-2026): Nosotros, Contacto, Estudio fotográfico, Animación, Fotos corporativas y Desarrollo web. Está en `src/data/paginas-extra.json` (`contenido`). Si alguna vez se marca una página como `temporal`, no se puede aprobar para publicar.
- **Proyectos y logos de clientes:** permisos confirmados por Rhino el 01-12-2026.
- **Datos pendientes:**
  - siguen sin confirmar los precios, las capacidades y algunos textos;
  - por eso hay secciones que todavía no aparecen.

## Estructura

| Carpeta o archivo | Contenido |
| --- | --- |
| `src/pages/` | Rutas: la home, la plantilla de páginas interiores (`[...slug].astro`) y la 404. |
| `src/components/v4/` | Diseño de las páginas de servicios. |
| `src/components/OrbitalMenu.astro` y `src/scripts/navigation.ts` | Menú orbital. |
| `src/data/` | Registro de páginas, textos de cada página y mapa de secciones (`maquetas-v4.json`). |
| `src/styles/` | Estilos. |
| `src/scripts/` | Comportamiento. |
| `public/media/` | Imágenes. |

## Comprobaciones

```bash
npm run check                  # revisa el build: un H1, noindex, recursos locales, sin rastreo
node scripts/test-seo.mjs      # pruebas SEO (incluye que el contenido temporal no llegue a producción)
```

Una de las pruebas SEO lee el paquete del plan SEO, que no se incluye en este repositorio, y fallará sin él.
