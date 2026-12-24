# Chongqing Drive

Mi portafolio como un mundo abierto: manejas por Chongqing y Guilin, chocas cosas y descubres mis proyectos, experiencia y certificados.

**[Entrar a la página](https://kelvinhe04.github.io/chongqing-drive/)**

![Un McLaren 765LT frente a las letras KELVIN HE en la plaza](public/img/portada.jpg)

La idea viene del portafolio de [Bruno Simon](https://bruno-simon.com/). El código, la ciudad y la radio son propios.

## Controles

| Tecla | Acción |
| --- | --- |
| W A S D o flechas | Manejar |
| Shift | Nitro |
| Espacio | Saltar |
| Ctrl o X | Derrapar |
| F | Habilidad del carro |
| E | Entrar o ver un proyecto |
| G / M | Garaje / Mapa |
| C / T | Cambiar cámara / Cambiar la hora |
| R | Volver a la vía |

También funciona con mando y en celular. Si no quieres manejar, el botón «Portafolio» muestra todo en una lista.

## Qué hay

- Carros con motor, manejo y habilidad propios, con colores y neón intercambiables.
- Minimapa circular, mapa con viaje rápido, contrarreloj, 16 linternas escondidas y 16 logros.
- Tráfico, monorriel, teleférico, barcos y ciclo de día y noche.
- Reproductor que abre tu carpeta de música en tu propio equipo, sin subir nada, y una radio generada en vivo.
- Español e inglés.

## Desarrollo

```bash
npm install
npm run dev
npm run build
```

Hecho con [three.js](https://threejs.org), [Rapier](https://rapier.rs), [postprocessing](https://github.com/pmndrs/postprocessing) y Vite. Los modelos originales no están en el repositorio: `tools/convert.mjs` los convierte a partir de los archivos descargados.

## Modelos de los carros

Los hicieron artistas de Sketchfab. Están modificados: menos polígonos, ruedas separadas y colores intercambiables. El SU7 Ultra lleva franjas y el número 01 añadidos.

| Carro | Autor | Licencia |
| --- | --- | --- |
| [McLaren 765LT](https://sketchfab.com/3d-models/765lt-7c1940823fe94e05b7ced7de8ff9fe48) | ddiaz-design | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [Lamborghini Revuelto](https://sketchfab.com/3d-models/revuelto-9128ccf717f641b9bcdaa5f06a613f01) | ddiaz-design | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [Xiaomi SU7 Ultra](https://sketchfab.com/3d-models/su7-5fd4113db0a846a4884f575de60b298e) | ddiaz-design | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [BYD Yangwang U9](https://sketchfab.com/3d-models/u9-9f9d82e405ca4382a1c9ff442f5862c2) | ddiaz-design | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [Ferrari SF90 XX Stradale](https://sketchfab.com/3d-models/sf90-2c80c667232544649328cf3589921bcd) | ddiaz-design | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Porsche 911 GT3 RS](https://sketchfab.com/3d-models/gt3rs-f17a982d5d8a4d97baef4b00b51a4e9a) | ddiaz-design | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [Bugatti Chiron Super Sport](https://sketchfab.com/3d-models/chiron-6a7520f6853f433eb200ed10fef96f94) | ddiaz-design | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [BYD Yangwang U8](https://sketchfab.com/3d-models/u8-a4990ac098274cb0ae1bc4ddcb977950) | ddiaz-design | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |

Los modelos con licencia BY-NC-SA, y sus versiones modificadas de esta carpeta, solo se pueden usar sin fines comerciales y con la misma licencia. Las marcas y los diseños pertenecen a sus fabricantes.

Fuentes: Overpass, Bungee, Noto Sans SC y Ma Shan Zheng (SIL Open Font License).
