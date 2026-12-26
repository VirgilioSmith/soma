# Certificación de calidad V1.0

**Resultado: aprobada, con las reservas que se indican abajo.**

| | |
| --- | --- |
| Aplicación | soma |
| Fecha | 26 de diciembre de 2026 |
| Archivo revisado | `index.html` |
| Huella SHA-256 | `b744293e5bae2648f4c676658e267732f2af7758263f37035ea855222b03937e` |
| Entorno | Chromium, simulando iPhone 13 y computadora |

Es una revisión técnica interna, hecha con ayuda de IA. No es una certificación oficial, ni médica, ni de una entidad independiente. Vale solo para el archivo con esa huella: si `index.html` cambia, hay que repetirla.

## Resultados

| Área | Qué se comprobó | Resultado |
| --- | --- | --- |
| Funciones | 204 pruebas automáticas de registros, citas, chequeos, metas, calendario y navegación | 204 pasan |
| Uso al azar | 1,336 acciones seguidas en teléfono y computadora | Sin errores ni bloqueos |
| Accesibilidad | Reglas automáticas WCAG 2.2 A y AA (axe), en claro y oscuro | Sin incidencias |
| Pantallas | De 320 a 1,920 px de ancho | Nada se sale de la pantalla |
| Carga | Internet y procesador lentos simulados | Contenido visible en 2.1 s (límite: 2.5) |
| Estabilidad al cargar | Saltos de la pantalla (CLS) | 0 (límite: 0.1) |
| Sin internet | Abrir, guardar un chequeo y volver a abrir | Funciona |
| Volumen | 1,500 chequeos y 1,500 citas | Guarda y dibuja en 23 ms |
| Seguridad | Código malicioso escrito en los campos | No se ejecuta |
| Privacidad | Conexiones a otros sitios y cookies durante el uso | Ninguna |

La única salida de datos es voluntaria: elegir «Google Calendar» al poner un aviso envía el nombre, la fecha y el lugar de esa cita a Google.

## Corregido durante la certificación

- La pantalla daba un salto al cargar con internet lento.
- El texto de una respuesta en el detalle de una meta tenía poco contraste.
- Dos títulos del detalle de una meta no seguían el orden que esperan los lectores de pantalla.

## Reservas

- **iPhone real:** falta probarla en un iPhone físico con Safari. La simulación no reproduce Safari.
- **Otros navegadores:** no se probó en Firefox ni en Safari para Mac.
- **Lectores de pantalla:** las reglas automáticas no sustituyen una prueba con VoiceOver y una persona.
- **Copia de seguridad:** no hay. Si se borran los datos del navegador, se pierden los registros.
- **Cifrado:** los datos se guardan sin cifrar en el dispositivo.

## Prueba en iPhone para levantar la primera reserva

- [ ] Abrir soma desde el icono de inicio
- [ ] Registrar un chequeo, cerrar la app y comprobar que sigue ahí
- [ ] Reprogramar una cita y tocar «Deshacer»
- [ ] Volver atrás con el gesto desde la ficha de una zona
- [ ] Abrirla en modo avión
- [ ] Girar el teléfono y revisar que nada quede tapado
