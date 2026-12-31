<p align="center"><img src="iconos/icon-192.png" width="96" alt="Icono de soma"></p>

# soma

Tus chequeos de salud, tu agenda y tus metas en un solo lugar, simple y claro.

**Abrir la app:** https://virgiliosmith.github.io/soma/

## Qué hace

- **Hoy:** tu siguiente paso, el calendario del mes y las citas atrasadas.
- **Cuerpo:** 18 áreas con su último chequeo y la próxima visita, y un historial por año con tipo, diagnóstico breve, información de referencia e imágenes o PDF.
- **La vida que quiero:** tus metas, con el porqué de cada una.
- **Registrar:** un chequeo, una cita, una experiencia, una ayuda o una meta.

Funciona en teléfono y computadora, en claro y oscuro, y también sin internet. En el iPhone se instala desde Safari: *Compartir → Añadir a pantalla de inicio*.

## Tus datos

Sin conectar, todo se guarda solo en tu navegador, sin cifrar. Si borras los datos del navegador o quitas la app instalada, puedes perderlos.

**Con Vive:** en *Mi perfil → Conectar con Vive* entras con tu misma cuenta. Tus registros se guardan también en ella (tabla `soma_registros` de la base de Vive, visible solo con tu cuenta), tus dispositivos quedan al día y tu peso aparece en el balance anual de Vive. Las fotos y los PDF se quedan en cada dispositivo. soma nunca lee ni cambia tus finanzas.

soma organiza lo que anotas; no da diagnósticos ni sustituye a un profesional de la salud.

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | La app completa: estilos, pantallas y lógica |
| `sw.js` | Permite abrirla sin internet |
| `manifest.webmanifest` | Nombre, colores e iconos al instalarla |
| `iconos/` | Iconos de la app |
| `pruebas/regresion.js` | Pruebas automáticas en teléfono y computadora |
| `pruebas/conexion.js` | Pruebas de la conexión con Vive, con una base simulada |
| `CAMBIOS.md` | Qué cambió en cada etapa |
| `CERTIFICACION.md` | Revisión de calidad: resultados y reservas |

## Probar los cambios

Hace falta Node.js.

```bash
npm install
npx playwright install chromium
npm test
```

## Publicar

Lo que llega a `main` se publica solo en GitHub Pages. Cada cambio se prepara en una rama aparte, se prueba y luego se une a `main`.
