# Trivia de Navidad

Juego de preguntas para la familia, estilo concurso: una pantalla grande y cada quien responde desde su teléfono, aunque no estén en la misma red.

- **Pantalla grande (compu o tele):** <https://drvolibear.github.io/trivia-navidad/pantalla.html>
- **Teléfonos:** escanean el código QR o entran a <https://drvolibear.github.io/trivia-navidad/> y escriben el código de la sala.
- **Otra casa:** abran la pantalla con el código al final (`pantalla.html#CODIGO`) para ver lo mismo.

La partida corre en la pantalla grande: si se cierra esa pestaña, se termina el juego.

## Archivos

- `pantalla.html`: pantalla grande.
- `index.html`: teléfono.
- `juego.js`: reglas, puntos y rondas.
- `red.js`: conexión cifrada por servidores MQTT públicos (EMQX y HiveMQ).
- `preguntas.json`: preguntas. La primera respuesta de cada una es la correcta.

Los videos, imágenes y sonidos se muestran desde sus sitios de origen (YouTube, Wikimedia, PokeAPI, flagcdn) y pertenecen a sus dueños. Generador de QR: qrcode-generator, de Kazuhiko Arase (MIT).
