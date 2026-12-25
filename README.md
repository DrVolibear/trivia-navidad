# Trivia de Navidad

Juego de preguntas para la familia, estilo concurso: una pantalla grande y cada quien responde desde su teléfono, aunque no estén en la misma red.

- **Compu o tele:** abran <https://drvolibear.github.io/trivia-navidad/> y sale el menú con el código QR.
- **Teléfonos:** escanean el QR, o entran al mismo enlace y escriben el código de la sala.
- **Otra casa:** abran la pantalla con el código al final (`pantalla.html#CODIGO`) para ver lo mismo.

La partida corre en la pantalla grande: si se cierra esa pestaña, se termina el juego.

## Archivos

- `pantalla.html`: pantalla grande.
- `index.html`: teléfono.
- `juego.js`: reglas, puntos y rondas.
- `red.js`: conexión cifrada por servidores MQTT públicos (EMQX y HiveMQ).
- `preguntas.json`: preguntas. La primera respuesta de cada una es la correcta.

Los videos, imágenes y sonidos se muestran desde sus sitios de origen (YouTube, Apple Music, Wikimedia, ESC-50, PokeAPI, flagcdn) y pertenecen a sus dueños. Generador de QR: qrcode-generator, de Kazuhiko Arase (MIT).

## Sonidos de animales

De Wikimedia Commons (autor y licencia en cada enlace):

- [Anser anser - Greylag Goose XC436358.mp3](https://commons.wikimedia.org/wiki/File:Anser_anser_-_Greylag_Goose_XC436358.mp3)
- [Guinea Pig Feeding Wheek.ogg](https://commons.wikimedia.org/wiki/File:Guinea_Pig_Feeding_Wheek.ogg)
- [Howler monkey.ogg](https://commons.wikimedia.org/wiki/File:Howler_monkey.ogg)
- [Humpbackwhale2.ogg](https://commons.wikimedia.org/wiki/File:Humpbackwhale2.ogg)
- [Keel-billed toucan.ogg](https://commons.wikimedia.org/wiki/File:Keel-billed_toucan.ogg)
- [LaughingKookaburra.ogg](https://commons.wikimedia.org/wiki/File:LaughingKookaburra.ogg)
- [Lionroar.wav](https://commons.wikimedia.org/wiki/File:Lionroar.wav)
- [MalePeacockCall.ogg](https://commons.wikimedia.org/wiki/File:MalePeacockCall.ogg)
- [Meleagris gallopavo - Wild Turkey XC136045.ogg](https://commons.wikimedia.org/wiki/File:Meleagris_gallopavo_-_Wild_Turkey_XC136045.ogg)
- [Pant-hoot call made by a male chimpanzee.ogg](https://commons.wikimedia.org/wiki/File:Pant-hoot_call_made_by_a_male_chimpanzee.ogg)
- [Purring cat.oga](https://commons.wikimedia.org/wiki/File:Purring_cat.oga)
- [Rattlesnake.ogg](https://commons.wikimedia.org/wiki/File:Rattlesnake.ogg)
- [Spotted Hyaena (Crocuta crocuta) (W1CDR0000381 BD12).ogg](https://commons.wikimedia.org/wiki/File:Spotted_Hyaena_%28Crocuta_crocuta%29_%28W1CDR0000381_BD12%29.ogg)
- [Wiehern.ogg](https://commons.wikimedia.org/wiki/File:Wiehern.ogg)
- [Wolf howls.ogg](https://commons.wikimedia.org/wiki/File:Wolf_howls.ogg)

Oveja, chancho y gallina: [ESC-50](https://github.com/karolpiczak/ESC-50), CC BY-NC.
