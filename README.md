# SHOTTER DE BARRIO — Operación Arena

![CI](https://img.shields.io/badge/tests-103%2F103%20passing-brightgreen)
![Three.js](https://img.shields.io/badge/three.js-r170-orange)
![License](https://img.shields.io/badge/license-MIT-blue)

FPS arcade por oleadas hecho con **Three.js r170**. Sin dependencias más allá del propio Three.js
(vendido local en `vendor/`). Los **modelos 3D heroicos** (armas, granada, botín y soldados) están
**modelados en Blender** y exportados como GLB; el suelo, las calles y las aceras llevan **texturas
PBR CC0 de Poly Haven** (asfalto, adoquín, tierra y estuco, en WebP locales) que se cargan de forma
asíncrona sobre los canvas procedurales de respaldo en calidades alta/extrema con GPU real, así que
el juego funciona sin conexión y en cualquier gama.

![Combate](docs/screenshots/combate.png)

| Menú | Móvil |
|---|---|
| ![Menú](docs/screenshots/menu.png) | ![Móvil](docs/screenshots/movil.png) |

## Cómo ejecutarlo

Cualquier servidor estático sirve (módulos ES ⇒ no vale `file://`):

```sh
cd shotter
python3 -m http.server 8877
# abrir http://127.0.0.1:8877
```

En el móvil: abre `http://IP-DE-TU-PC:8877` desde la misma red.

## Características

### Mapa
- **Plaza central con fuente (v1.97)**: slab de pavimento con bordillo, fuente de
  piedra con agua, bancos de madera, setos como cobertura, farolas y papeleras —
  punto de referencia en el barrio.
- **Rincón de mercado (v1.97)**: cuatro puestos con toldos a rayas junto a la
  tienda, con mercancía y cajas apiladas (cobertura baja interesante).
- **Cachés de suministros (v1.97)**: ocho crates militares repartidos por el
  barrio (tienda, búnker, plaza, callejones y esquinas) que surten **botiquines,
  cartuchos y placas de blindaje**. Al recogerlos se vacían y reaparecen a los
  45 s (anillo tenue en el suelo mientras tanto): planifica rutas de supply.

### Combate
- **Menú cinematográfico**: el barrio se ve en vivo detrás del menú con un fly-by
  a nivel de calle por la avenida principal.
- **Soldados con carácter**: cara descubierta (ojos, cejas, nariz y boca), tonos
  de piel y de uniforme irrepetibles, texturas de tejido y nylon en Blender,
  estatura y ritmo propios, cabeza que sigue con retardo, ojeo en reposo,
  pisadas audibles, gruñidos, culatazazo a quemarropa y aturdimiento por headshot.
- **Cinco armas** con modelos 3D en primera persona: rifle AR-15 «Víbora» (automático, 30+100),
  escopeta M-870 «Demónio» (8 perdigones, letal de cerca), SMG «Vespa» (26+90, cadencia
  brutal), el francotirador SR-9 «Cuévano» (cerrojo de 5, daño 95 y headshot ×3) y la
  ametralladora M-249 «Toro» (caja de 75, sostén largo). Cambio con animación (`Q`/`X`/`1`…`5` o botón ARMA en móvil).
- **Granadas de fragmentación** (`G` o botón GRENA): física con rebotes, mecha de 1.6 s, daño por
  área con caída, bola de fuego, onda de choque, luz dinámica y sacudida de cámara. +1 por oleada.
- Headshots ×2.2, **vida autorregenerante**, caída de daño con la distancia, dispersión dinámica, **ADS con mira de punto rojo
  y zoom de FOV**, recoil con recuperación, casquillos con física, **impactos de sangre** y
  **balanceo del arma con la mirada**.
- **Feedback de disparo v1.82**: trazadoras que **vuelan** del cañón al impacto (~340 m/s,
  no una línea estática), **destello de luz dinámica** en cada impacto (lee en zonas
  oscuras), polvo y sangre en **dos capas**, agujeros de bala con **tamaño aleatorio** que
  se desvanecen al reciclarse (ya no desaparecen de golpe) y humo pólvora en la boca del
  cañón.
- **Cuerpo a cuerpo** (`V`/`F` o botón CUCHILLO en móvil): tajada animada con alcance real,
  muerte instantánea y decal de sangre.
- **Deslizamiento táctico**: agacharse en pleno esprint lanza una embestida baja y rápida
  (cámara inclinada, polvareda y sonido propios); atraviesa fuego cruzado y esquiva ráfagas.
- **Placas de blindaje** (máx. 50): botín de escudo azul que absorbe daño antes que la vida;
  al romperse suena el plomo al suelo y salta el aviso en el HUD. Los élités y los bots
  blindados las sueltan con más frecuencia.
- **Recarga con carga eyeectada**: el cargador vacío cae al suelo con física, rebota y queda;
  la carga nueva aparece a mitad de la animación.
- **Botín** con cajas y botiquines modelados en 3D; suministro garantizado entre oleadas.
- **Barriles explosivos** por el mapa: un par de disparos los revienta, dañan a
  enemigos y jugador, dejan quemadura y **detonan a los barriles vecinos** (efecto cadena).

### Enemigos (4 clases + perro + jefe)
- Soldados **modelados en Blender** con equipo táctil detallado: casco balístico con raíles,
  shroud de NVG y bolsa trasera, gafas con correa, headset con micrófono, chaleco de placas
  modulares con webbing MOLLE, bolsas de cargador y granadas, botiquín IFAK, mochila con rollo,
  radio con LED, capucha, rodilleras y botas con cordones. **Codos y rodillas articulados**: la
  marcha flexa la rodilla en la fase de recojo, los codos sostienen el rifle delante del pecho y
  el torso contra-rota al caminar.
- **Camuflaje por capas**: el uniforme base se tiñe por enemigo y dos tonos de parche (claro y
  oscuro) reciben variantes del mismo color — nada de bloques pastosos. De noche el uniforme
  lleva un **emisivo tenue** que lo mantiene legible en la oscuridad.
- **Rifle**: equilibrado, avanza y hostiga en strafe.
- **Agresivo** (rojo): rápido, baja vida, entra a quemarropa con ráfagas largas.
- **Tirador** (verde): lento, precisión alta, dispara a 80 m, daño pesado.
- **Escopetero** (ocre): desde la oleada 5 avanza a media carga y abre un abanico de
  perdigones demoledor a quemarropa.
- Línea de visión real contra el escenario, barras de vida, animación de marcha, **camuflaje que
  cambia por oleada**, retroceso de arma en las ráfagas, sacudida al impactar y cabeza que sigue
  al jugador.
- **Muerte pseudo-rágalido**: el cuerpo se tumba en dirección aleatoria mientras las extremidades
  se relajan, levanta polvo al golpear el suelo y suena un golpe sordo.
- **Perros de guerra** desde la oleada 6: galopan en zigzag hasta el jugador
  y muerden de cerca con embestida animada; poca vida, muchos dolores.
- **Élites dorados** desde la oleada 8: uniforme dorado, 2,4× vida, mejor puntería,
  botín garantizado y puntos dobles.

### Presentación
- **Ventanas que se encienden** al caer la tarde, **luna con halo y crateres**, farolas con
  **cono de luz volumétrica** de noche, mapas de normales procedurales en asfalto y aceras,
  aberración cromática sutil y curva de contraste en el post-procesado.
- **Clima dinámico**: chaparrones ocasionales desde la oleada 3 — gotas, **suelo mojado que
  brilla y se oscurece**, salpicaduras, **relámpagos con trueno retardado** y niebla más densa.
- **Sonido táctil**: la bala silba al rozar la cabeza (con panorámica) y los élités estallan
  en polvo dorado al caer.
- Glare de sol con fantasmas, viento en la hierba y las palmeras, balizas rojas en las
  antenas de los edificios altos.
- **Fachadas nivel captura**: bajantes con codos y abrazaderas, clones de aire acondicionado
  con rejilla, suciedad y goteo en la base y **escaleras de incendios** completas en las
  fachadas altas — en ambas paredes visibles de cada esquina.
- **Atmósfera urbana**: vapor que sube de arquetas y rejillas de conducto (más denso de
  noche), y **linternas nocturnas en los enemigos**: haz visible y foco real en los tres
  más cercanos.
- Cielo procedural con **nubes FBM animadas** y entorno PBR derivado del cielo (PMREM).
- Mapa detallado: aceras, pasos de peatones, sumideros, farolas **con cables tendidos**, palmeras,
  coches, sacos de arena, conos, hidrantes, manchas de aceite, cajas estenciladas, **carteles y
  propaganda en fachadas**, edificios con cornisa, toldos, marquesinas y antenas, una **tienda
  entrable** y un **garaje-taller entrable** con fluorescentes parpadeantes, banco de trabajo,
  estantería, neumáticos y bidés.
- **Escenario de combate**: vallas de hormigón jersey, nidos de sacos, vallas de malla con
  pulgueras y palets como cobertura real (con colisión), más basura callejera — contenedores,
  bolsas, cartones y papeles — pegada a las aceras.
- **Props del barrio en Blender (v1.84)**: seis modelos GLB headless con textura y tinte
  horneados — **puesto de mercado** con toldo a rayas, fruta y saco de patatas, **contenedor
  de basura** con tapa entornada y ruedas, **caja de military** con listones y estencil,
  **aire acondicionado de ventana** orientado a la fachada, **barril** con aros y tapones y
  **contenedor marítimo** corrugado con barras de cierre — que sustituyen a la geometría
  procedural en aceras, azoteas y avenidas (todos con colisión y apuntables por disparos).
- Post-procesado: bloom, MSAA 4×, SMAA y **gradado cinematográfico** (viñeta + grano + split-toning).
- Polvo ambiental, polvo al esprintar, humo de disparo, trazadoras, decals, hitmarkers.
- **HUD táctico**: radar que **rota con el jugador y atenúa a los enemigos tras muros**
  (línea de visión), **brújula** con ticks y cardinales, indicador de dirección de daño,
  FOV dinámico al esprintar, roll al strafear y respiración del arma.
- **Audio 100% procedural** (WebAudio) con **espacialización HRTF (v1.87)**: los disparos
  enemigos, los pasos, las explosiones, los maullidos y las palomas se emiten desde su
  posición real de mundo mediante `PannerNode` HRTF, y el oyente sigue a la cámara cada
  frame (posición y orientación) — los sonidos se perciben con dirección y altura reales,
  con atenuación por distancia. En v1.88 se espacializan también las **voces de combate**
  (gritos de avistamiento y acometida), los aullidos y mordiscos de los perros, la caída
  del cuerpo y el gemido del perro al morir.
- Indicador de **dirección de daño**, FOV dinámico al esprintar, roll al strafear, respiración del arma.

### Móvil
- **Apaisado obligatorio (v1.85)**: en vertical la partida se pausa y aparece un aviso
  animado pidiendo girar el dispositivo (en Android se intenta además bloquear la
  orientación con la Screen Orientation API).
- **Pantalla de carga con calidad (v1.96)**: logo con brillo pulsante, barra de
  progreso con **porcentaje real** de los modelos GLB cargados, fases
  («Cargando modelos 3D» → «Construyendo el barrio» → «Preparando el operativo»),
  destello animado y fundido de salida. Las animaciones corren en el compositor
  aunque el hilo principal esté bloqueado.
- **PWA instalable (v1.85, v1.88)**: `manifest.webmanifest` con iconos (incluido maskable) y
  service worker que precachea el shell y rellena la caché al vuelo — tras una primera
  partida el juego va **sin conexión**. Botón ⬇ INSTALAR en el menú: en Chrome/Android
  dispara el prompt nativo (`beforeinstallprompt`); en iOS muestra las instrucciones de
  Compartir → Añadir a pantalla de inicio. Si la app **ya está instalada** el botón no
  vuelve a salir (v1.93: detección por `display-mode` fullscreen/standalone y
  `navigator.standalone`; antes solo se miraba `standalone` y en Android el botón seguía
  apareciendo dentro de la propia app instalada). Si el navegador no permite identificarlo,
  la opción de instalar se mueve a **Ajustes**. La app instalada abre a pantalla completa
  (`display: fullscreen`). El menú inicial muestra la **versión actual en una esquina**
  (v1.93) y en pantallas de poca altura (móvil apaisado) se compacta para caber
  **entero sin desplazamiento** (v1.94).
- **Pantalla completa en móvil (v1.88)**: al pulsar JUGAR se pide pantalla completa y
  orientación apaisada (el gesto de pulsar habilita la API en Android); en la pausa hay
  un botón ⛶ para entrar/salir. En iPhone la API no existe para páginas — ahí manda el
  modo instalable de arriba.
- Joystick (fijo o dinámico) + zona de mirada + 9 botones: DISPARAR, APUNTAR, SALTAR, RECARGA,
  AGACHAR, ESPRINT, ARMA, GRENA, CUCHILLO.
- **Disposición táctil (v1.89)**: los botones se apoyan abajo pegados al borde derecho
  (DISPARAR bajo el pulgar), munición + arma arriba a la izquierda sobre la vida en
  formato compacto, radar reducido a 96 px, granadas arriba a la derecha y brújula
  oculta; el layout de escritorio no cambia.
- **Háptica (v1.87)**: vibración háptica al pulsar botones, impactar un enemigo (toque seco,
  más fuerte al abatir), recibir daño (doble pulso; metálico si absorbe la placa) y al caer.
  Se activa o desactiva en Ajustes → **Vibración (háptica)**; en escritorio sin motor de
  vibración es un no-op silencioso.
- **Editor de controles completo**: arrastra cada botón, cambia tamaño y opacidad, ocúltalos.
  Modo zurdo (espeja el layout), joystick fijo/dinámico, **sensibilidad táctil con boost ×3
  (v1.92)** —un solo deslizamiento gira ~180°; antes la mirada táctil usaba la sensibilidad de
  ratón y el deslizador no se aplicaba—, asistencia de apuntado y **campo de visión ajustable
  (60–100°)**. Todo persiste en `localStorage`.

### Dificultad
Tres niveles seleccionables en Ajustes (persisten):
- **Fácil**: los bots golpean al 55 %, fallan más, van más lentos y disparan menos;
  oleadas más cortas; regeneración más rápida (3 s, 40/s). Puntos ×0,75.
- **Normal**: el equilibrio original. Puntos ×1.
- **Difícil**: bots al 145 % de daño, más precisos, rápidos y con oleadas un 40 %
  más grandes; regeneración lenta. Puntos ×1,4.

### Carrera persistente (XP y rangos)
- Cada baja da XP (el headshot y las rachas pagan más; los élités x2) y cada oleada
  superada da un bono. El **rango** (RECLUTA → SOLDADO → … → LEYENDA, 10 niveles)
  se guarda entre partidas junto con las estadísticas de por vida.
- El HUD muestra el rango y una **barra de XP** bajo la puntuación; al subir de rango
  suena un arpegio y salta un banner. El resumen de fin de partida incluye el XP de
  la partida, el progreso al siguiente rango y el registro de vida (partidas, bajas,
  headshots, mejor oleada).

### Jefe: COLOSUS (cada 5 oleadas)
- Un gigante carmesí de 2,7 m con **barra de vida propia** en el HUD, que entra
  rugiendo entre polvo mientras su escolta te rodea.
- **Pisotón**: si te acercas a 5 m levanta el pie y golpea el suelo — onda de choque
  que te daña y empuja.
- **Furia**: por debajo del 30 % de vida arde en rojo, carga un 50 % más rápido y
  dispara ráfagas más largas.
- Al caer: onda de choque final, XP gordo (+1200) y botín garantizado.

### Oleadas especiales, potenciadores y música adaptativa
- **Rajada de ataque aéreo**: cada 30 bajas se arma; con un grupo denso
  entra un jet con estela y bombardea la zona (onda, daño de área, sacudida).
- **Tormenta de arena**: modificador de oleada con banco de granos ocre,
  niebla densa y sol atenuado por el polvo.
- **Oleadas especiales** (desde la 3, sin jefe): noche cerrada, tormenta, banco de
  niebla, tormenta de arena, escuadrón de tiradores o presa rápida (más bots, más
  veloces). Banner de aviso al empezar.
- **Objetivos de oleada v1.83** (desde la 2, nunca en oleada de jefe): misiones
  bonus que se superponen a la oleada normal, con panel de icono, barra de
  progreso y distancia al punto — **🛡 DEFENDE LA ZONA** (un anillo verde sobre
  la calzada: los enemigos que entran la rompen y si cae la integridad, fallo;
  si aguanta hasta despejar la oleada, cumplido), **🎯 BLANCO PRIORITARIO** (un
  élite dorado marcado con el doble de vida: la oleada no termina hasta que
  cae) y **🆘 RESCATA AL CIVIL** (acércate 2,5 s para liberarlo y escórtalo
  hasta el punto de extracción en el extremo opuesto de la calzada). Cumplirlo
  da puntos extra, XP y un suministro de munición/botiquín sobre el punto del
  objetivo; fallarlo no resta, solo pierdes el bonus.
- **Oleadas BLINDADOS y VETERANOS**: los BLINDADOS llegan con tinte azul-acero y
  +40 % de vida (soltan placas al caer); los VETERANOS despliegan más élités y
  todos se mueven más rápido.
- **IA táctica**: parte de la escuadra flanquea en vez de cargar en línea recta y
  otros se repliegan a cobertura tras recibir fuego; los agresivos te lanzan
  **granadas** en arco (con aviso en pantalla y fuego amigo entre bots). Bajo el
  banco de niebla apenas se comprometen a distancia.
- **Voces de combate**: aviso al descubrirte, grito de acometida del escopetero a
  quemarropa, gruñidos al recibir impactos y grito ahogado al caer.
- **Barrio vivo**: tres gatos callejeros con pelaje procedural atigrado, orejas
  con interior rosa, ojos con pupila vertical y cola en rizo (v1.86; antes salían
  blancos por un índice de capa perdido), que huyen al acercarse y espantan
  palomas; palomas que despegan a tiro limpia, puestos de mercado, sacos de arena
  como cobertura, papeles que
  arrastra el viento, fuegos lejanos que arden tras los bloques, helicóptero que
  sobrevuela de vez en cuando, letreros de neón que titilan de noche y alarmas de
  coche cuando revienta algo cerca.
- **Detalles de combate**: mecha de granada cocinada con barra en el HUD, cuenta
  atrás «siguiente oleada», marcador táctil en móviles y fogonazos con tamaño por
  arma (la M-249 truena más).
- **Potenciadores** que sueltan los élités y el jefe: cristal rojo de **daño ×2**
  (15 s) y cristal cian de **cadencia rápida** (10 s), con cuenta atrás en el HUD.
- **Skins de armas** desbloqueables por rango (Desierto, Lobo urbano, Carmesí, Oro)
  con candado en Ajustes.
- **Música adaptativa** procedural de **4 capas (v1.87)**: dron grave, pad de tensión que
  entra al 40 % de peligro, pulso de tambor que acelera y sube con la intensidad, y
  estocadas de alerta en peligro extremo — todo sigue a la tensión (bots vivos, jefe
  presente, vida baja).
- **Cámara de muerte** cinematográfica: órbita lenta alrededor del caer.

### Calidad gráfica
Perfiles *automática / baja / media / alta / extrema* (sombras 1–4K, bloom, MSAA, SMAA, resolución
50–150 % ajustable). La automática elige según hardware.
**Optimización v1.87–v1.88**: el decorado estático se **fusiona en lotes** al construir el
mundo — fachadas (escaleras de incendios y bajantes), trastos de calle, cables y troncos de
palmera (v1.87), y los **clones GLB** de cajas, aires, contenedores, puestos, barriles y
basureros con sus bolsas y cartones (v1.88): de ~3.360 a ~1.900 mallas en el menú
(**−43 % de draw calls**) con **idéntico aspecto** — misma geometría y mismos materiales,
transformaciones horneadas. Los clones GLB se fusionan **en celdas de rejilla de 24 m**
para no perder el frustum culling (un lote único de la ciudad obligaba a procesar toda la
geometría cada frame); los blancos de bala (`rayTargets`) se redirigen a las mallas
fusionadas.
**Optimización v1.90–v1.91**: matrices congeladas en los ~2.500 nodos estáticos
(`matrixAutoUpdate = false`, con whitelist `userData.dyn` para cámara, sol, farolas,
bisagras y bandadas); culling de sombras por distancia en enemigos (sin `castShadow`
más allá de 60 m); carga de GLB en dos tandas (10 bloqueantes al arrancar, 5 en
segundo plano al pulsar JUGAR, con respaldo procedural); farolas fundidas poste + brazo
(4 hijas por farola, derribo y raycast intactos); `preload` de los GLB de la primera
tanda para que empiecen a bajar junto con los módulos JS; radar redibujado a 20 Hz en
vez de por frame; y límite de voces de audio posicionales: al saturar se descartan
primero las ambientales (pasos, aves, gatos, alarmas, impactos lejanos) mientras
disparos y explosiones suenan siempre.

**Auditoría v1.99**: cambios de calidad 100 % en vivo (la niebla ya sigue al
perfil nuevo sin recargar) y sin fuga de VRAM al reconstruir el composer
(bloom/SMAA/grade/FXAA se liberan antes); **PWA arrancable sin conexión desde
la instalación** (todos los módulos JS se precachean; los GLB no, y caen a
geometría procedural si no llegan); accesibilidad `prefers-reduced-motion`
(sin sacudida de cámara ni animaciones decorativas); y micro-ahorros: brújula
a 30 Hz, tick de la pantalla de carga cancelado al terminar y bucle del fly-by
del menú parado durante la partida.

## Modelos 3D (Blender)

Los GLB de `assets/` se generan con un script headless de Blender 5.x:

```sh
blender --background --python tools_blender_models.py
# solo los props del barrio (v1.84):
SHOTTER_ONLY=stall,dumpster,crate,ac,barrel,container \
  blender --background --python tools_blender_models.py
```

Genera `rifle.glb`, `shotgun.glb`, `grenade.glb`, `ammo.glb`, `medkit.glb`, `soldier.glb`
y los props del barrio `stall.glb`, `dumpster.glb`, `crate.glb`, `ac.glb`, `barrel.glb` y
`container.glb` (convención: metros, cañón hacia −Z, +Y arriba; los props llevan textura
procedural de óxido/madera/lona horneada en el GLB). El juego los carga con `GLTFLoader`
(`src/models.js`) y **si un GLB falta cae a geometría procedural** sin errores.
`tools_modelview.html?m=<nombre>&a=<ángulo>` sirve de visor para comprobación visual.

## Controles

### Teclado y ratón
| Acción | Tecla |
|---|---|
| Moverse / Esprintar | WASD / Shift |
| Disparar / Apuntar | Clic izq. / Clic der. |
| Saltar / Agacharse | Espacio / C o Ctrl |
| Recargar | R |
| Cambiar arma | Q, X, 1, 2, 3, 4 |
| Granada | G |
| Cuchillo | V o F |
| Inspeccionar arma | I |
| Pausa | Esc |

### Mando (gamepad, v1.95)
Mapeo estándar (Xbox/PS), conectado en caliente con aviso en pantalla:

| Acción | Botón |
|---|---|
| Mover / Esprintar a tope | Stick izquierdo |
| Mirar (con curva fina) | Stick derecho |
| Disparar / Apuntar | RT / LT |
| Saltar / Agacharse | A / B |
| Recargar / Cambiar arma | X / LB |
| Granada / Cuchillo | RB / Y |

Además, **los menús se navegan con el mando** (v1.98): stick/dpad mueve el foco
(resalte dorado), **A confirma**, **B vuelve**; los deslizadores de ajustes se
ajustan con izquierda/derecha y los checkboxes se conmutan. UX de consola
completa sin soltar el mando.

### Móvil
Joystick izquierdo, arrastre derecho para mirar y botones táctiles personalizables: cluster en
abanico estilo CODM/PUBG (disparo 1.6× el resto), iconos SVG nítidos, vidrio esmerilado con
profundidad y feedback de pulsación. En **Ajustes → ✥ MOVER BOTONES TÁCTILES** se edita todo:
arrastre libre o deslizadores de **posición X/Y**, tamaño y opacidad por botón, ocultar botones,
**RESTAURAR** los valores por defecto y panel plegable para no tapar la pantalla en apaisado.
El layout se guarda en `localStorage` y sobrevive recargas.

## Pruebas

`tools_test.py` (Playwright + Chromium, funciona con render por software) cubre **113 verificaciones**:
carga, menús, movimiento, cadencia, recarga, **cambio de armas**, **granadas**, oleadas, kills,
puntuación, **objetivos de oleada (defensa, blanco, rescate)**, **carrera (XP y rango)**, daño,
pausa, game over, ajustes, calidad, **presupuesto de meshes fusionados, rayTargets vivos,
vibración háptica y botón de pantalla completa**,
y en móvil emulado: los 9 botones, joystick, mirada por
arrastre, editor de layout, persistencia, **botón de instalación PWA,
manifiesto, service worker y aviso de orientación**. CI en GitHub Actions incluida.

```sh
pip install playwright && python -m playwright install chromium
python -m http.server 8877 &
python tools_test.py
```

Estado: **113/113 en verde**, 0 errores de consola.

## Estructura

```
index.html               interfaz, menús y HUD
style.css                estilos
assets/                  GLB modelados en Blender (armas, granada, botín, soldado)
assets/textures/         PBR CC0 de Poly Haven en WebP (asfalto, adoquín, tierra, estuco)
src/main.js              bucle, oleadas, menús, calidad, post-procesado
src/models.js            carga de GLB con respaldo procedural
src/sky.js               cielo procedural con nubes + entorno PBR
src/player.js            movimiento, colisiones, cámara, vida
src/weapons.js           rifle + escopeta, hitscan, ADS, WeaponManager
src/grenades.js          granadas con física y explosión
src/enemies.js           4 clases de bots con IA + perro y jefe (cuerpos GLB)
src/objectives.js        objetivos de oleada: defensa, blanco prioritario, rescate
src/pickups.js           botín (munición / vida)
src/world.js             mapa procedural detallado
src/fx.js                partículas, explosiones, polvo, casquillos
src/touch.js             controles táctiles personalizables + editor
src/hud.js               radar, killfeed, dirección de daño, banners
src/audio.js             sonido procedural espacializado
src/settings.js          ajustes persistentes y perfiles de calidad
vendor/                  three.js r170 + addons
tools_blender_models.py  generador headless de los GLB (Blender 4.3)
tools_modelview.html     visor de los GLB para comprobación visual
tools_test.py            batería de pruebas Playwright (103 checks)
.github/workflows/       CI de pruebas
```

## Licencia

MIT — ver [LICENSE](LICENSE). Three.js es MIT © sus autores.
Las texturas PBR de `assets/textures/` son **CC0 © [Poly Haven](https://polyhaven.com)**
(sin atribución requerida): `asphalt_02`, `brick_pavement_03`, `damaged_plaster` y `dirt`.