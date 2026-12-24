# Chongqing Drive

Mi portafolio como un mundo abierto: manejas por Chongqing y Guilin, chocas cosas y descubres mis proyectos, experiencia y certificados.

**[Entrar a la página](https://kelvinhe04.github.io/chongqing-drive/)**

![Un McLaren 765LT frente a las letras KELVIN HE en la plaza](public/img/portada.jpg)

La idea y el estilo vienen del portafolio de [Bruno Simon](https://bruno-simon.com/). Los árboles, los objetos de la calle y parte de las fórmulas de luz salen de su código abierto, [folio-2025](https://github.com/brunosimon/folio-2025). La ciudad, el manejo y la radio son propios.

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

Hecho con [three.js](https://threejs.org), [Rapier](https://rapier.rs), [postprocessing](https://github.com/pmndrs/postprocessing) y Vite. Los modelos originales no están en el repositorio: `tools/convert.mjs` (carros) y `tools/world.mjs` (edificios y objetos) los convierten a partir de los archivos descargados.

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
| [Nissan Skyline GT-R R34](https://sketchfab.com/3d-models/r34-ff8fb2251dfa4bb9979e7022c5a6666c) | Lexyc16 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Toyota Sprinter Trueno AE86](https://sketchfab.com/3d-models/ae86-fe02fba6302e450ea8424591493341ea) | Lexyc16 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [BYD Yangwang U8](https://sketchfab.com/3d-models/u8-a4990ac098274cb0ae1bc4ddcb977950) | ddiaz-design | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| [Toyota Land Cruiser 200](https://sketchfab.com/3d-models/lc200-374e85a6e18743429f6d9c0e7bbffb3c) | David_Holiday | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Toyota Hilux](https://sketchfab.com/3d-models/hilux-0234ebed01ee4b87affed0e58673247e) | David_Holiday | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

Los modelos con licencia BY-NC-SA, y sus versiones modificadas de esta carpeta, solo se pueden usar sin fines comerciales y con la misma licencia. Las marcas y los diseños pertenecen a sus fabricantes.

## Modelos del mundo

Edificios de artistas de Sketchfab, todos con licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Están modificados: menos polígonos, otro tamaño y colores ajustados.

| Edificio | Autor |
| --- | --- |
| [Tower](https://sketchfab.com/3d-models/tower-14ea9837d5654dfca6961414a8ebc936) | Hansalex |
| [Old Hong Kong Buildings](https://sketchfab.com/3d-models/old-hong-kong-buildings-64cc0ef924ca4650b0978f8945929510) | kaine027 |
| [Shipwrecked Chinese Supply Store](https://sketchfab.com/3d-models/shipwrecked-chinese-supply-store-af2da248227c4dac96fc2570e58e26da) | kennethtzh |
| [Old Chinese Rice Wine Brewery](https://sketchfab.com/3d-models/old-chinese-rice-wine-brewery-d531e13126e5420e84ec499aa57209de) | SeppeHauspie |
| [Xiao's Jade Shop](https://sketchfab.com/3d-models/xiaos-jade-shop-4c45e18ea8064558afa6715a0614f168) | JordyConaert |
| [Oriental Building](https://sketchfab.com/3d-models/oriental-building-f44115f33e954c75828d09cce03a729a) | N01506 |
| [The Fan Maker](https://sketchfab.com/3d-models/the-fan-maker-7def7cbe0ce042a2b72782be9d68e9ae) | Mondpanther |
| [Ancient Chinese Pottery](https://sketchfab.com/3d-models/ancient-chinese-pottery-04337ff5619b435eaeb606a563e9b481) | JoanTieu |
| [Chinese Painter's Little House](https://sketchfab.com/3d-models/chinese-painters-little-house-8766d27434a34a238f0f99a325fb6b45) | LobkeVGH |
| [Chinese Scroll Store](https://sketchfab.com/3d-models/chinese-scroll-store-5d6ca21b23e742e0bb7dfb969f3a0a5d) | NgKachung |
| [Chinese Fireworks Shop](https://sketchfab.com/3d-models/chinese-fireworks-shop-8acedb4adb1841979de9031e369c9072) | Salome_Vandereyt |
| [DAE Village Bank](https://sketchfab.com/3d-models/dae-village-bank-b18a9946f1fe4dccbe2cc65f8808eced) | kidney_02 |
| [Japan stylized house](https://sketchfab.com/3d-models/japan-stylized-house-9e2c3a6dc2b741d6b4d18800b7caaf73) | Sobolev_Maxim |

Árboles, objetos de la calle, texturas de hojas y losas: [folio-2025](https://github.com/brunosimon/folio-2025) de Bruno Simon, licencia MIT ([texto completo](public/licencias.txt)).

Fuentes: Overpass, Bungee, Noto Sans SC y Ma Shan Zheng (SIL Open Font License).
