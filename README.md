# Copa Sabana

Votacion de platos por duelos (cuartos, semifinales, final) para el autoservicio.

- `index.html` + `img/`: la pagina (sin dependencias; JS minimo para celulares basicos). `?demo=cuartos|semis|final|campeon` la muestra sin guardar votos.
- `backend/Code.gs`: servicio de votos en Google Apps Script, ligado a la hoja de Google "Copa Sabana - Votos" (pestañas Votos, Respuestas, Rondas). Despliegue: aplicacion web, ejecutar como el dueno, acceso "Cualquiera". La URL de despliegue esta en `index.html` (variable `API`). Cambiar el codigo requiere una nueva implementacion para que la pagina lo use.
- Fechas de cada ronda: pestaña `Rondas` de la hoja (columnas inicio y fin, formato AAAA-MM-DD). Las rondas abren y cierran solas; el ganador de cada duelo pasa solo a la siguiente.
- Correos: `revisarCierres` corre cada hora y envia al dueno el resultado al cerrar cada ronda y el reporte final (campeon, frecuencia de almuerzo, sugerencias).
- `avisos/build.py`: genera los avisos impresos. `python3 build.py qr` (aviso con QR) y `python3 build.py campeon <id_plato>` (aviso del campeon; ids: chuleta, brosty, pastor, crispy, albondigas, pernil, naranja, espaguetis).
