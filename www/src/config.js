// VALORES PARA AJUSTAR EL JUEGO
// Cambiá un número, guardá y recargá la página (F5).
// Distancias en píxeles (en la pelea, el ancho de la pantalla mide lo que dice 'mundo') y tiempos en segundos. Los porcentajes van como 0.12 = 12%.
window.CFG = {
  desbloquearTodo: false,   // true = todas las naves, objetos y dificultades abiertos, para probar

  nave: {
    hp: 10, defensa: 0,
    velocidad: 700,         // tope al moverse, en cualquier dirección (se muestra como 100; las mejoras lo suben)
    velocidadTope: 2,       // hasta cuánto se puede multiplicar
    arrastre: 1.3,          // cuánto se mueve la nave respecto del dedo
    radio: 13,              // zona que recibe daño (el dibujo de la nave está hecho a esta medida)
    invulnerable: 0.5,      // tras recibir un golpe
    iman: 100               // distancia a la que se atraen las piezas
  },
  mundo: 640,               // ancho de lo que se ve en la pelea. Menos = todo más grande (los menús miden siempre 720)
  defensaMitad: 12,         // con esta defensa se recibe la mitad del daño. Vale para la nave y para los enemigos
  esquivaMax: 0.6,
  criticoMultiplica: 2,

  // ---------- OLEADAS ----------
  oleadas: {
    campana: 20,            // en esta aparece el jefe final
    dura: 60,
    capitanCada: 3, miniJefeCada: 5, entraCapitan: 9, entraMiniJefe: 19, 
    hpCapitan: [0.54, 1.08],                      // multiplica el HP de los capitanes: en la oleada 3 y de la 15 en adelante
    miniJefe: { escala: 0.72, hp: [0.24, 0.41] },         // el mini jefe es uno de los 4 jefes, más chico y con menos HP
    jefeFinal: { hp: 0.6, seDebilita: 80 },      // pasados esos segundos recibe cada vez más daño, para que la pelea no sea eterna
    // Cuánto crecen los enemigos: 1 + a × (oleada − 1) + b × (oleada − 1)²
    hp: { a: 0.13, b: 0.07 }, dano: { a: 0.07, b: 0.0075 },
    cada: { primera: 1.5, ultima: 0.53 },        // segundos entre enemigos al empezar la oleada 1 y la 20 (al final de cada una, 30% menos)
    infinito: { hp: 1.13, dano: 1.05 },           // después de la 20, cada oleada multiplica por esto
    maximoEnemigos: 45, maximoQuietos: 7,
    // Emboscada: en cualquier oleada, un capitán rápido llega desde atrás con refuerzos. azar = probabilidad; entre = en qué segundo; refuerzos = cuántos y cuántos más cada 4 oleadas; hp = como hpCapitan; suave = en las primeras 5 oleadas descansan más entre ataques
    emboscada: { azar: 0.05, entre: [10, 26], refuerzos: 3, crece: 1, dura: 3.4, hp: [0.55, 1.05], suave: 1.5 }
  },
  // Sucesos por oleada. azar = probabilidad base; suerte = cuánto suma cada punto de suerte; tope = máximo; entre = en qué segundo.
  sucesos: {
    banquero: { azar: 0.01, suerte: 0.005, tope: 0.2, entre: [8, 28], queda: 24 },            // queda = segundos hasta que escapa
    lluvia:   { azar: 0.01, suerte: 0.005, tope: 0.2, entre: [6, 40], dura: 6, piezas: 24, crece: 1.5, cae: 250 },
    sombra:   { azar: 0.01, suerte: 0, tope: 0.01, entre: [10, 26] },                          // tu última nave que pasó la oleada 20
    // desde = primera oleada en la que puede salir; enFinal: false = no sale contra el jefe final. dura = segundos. Se programan en sucesos.js
    refuerzos:  { azar: 0.05, suerte: 0, tope: 0.05, entre: [8, 34], desde: 1, dura: 20, cuantos: 3, hp: 10, dano: 2.6, dispara: 0.42, bala: 900 },                // dano: por disparo, crece con el HP enemigo
    carguero:   { azar: 0.04, suerte: 0, tope: 0.04, entre: [8, 32], desde: 1, enFinal: false, dura: 14, hp: 50, enemigos: 5 },                                   // hp: cuántos golpes aguanta, de los que lo persiguen y de lo que haya en el camino
    sobrecarga: { azar: 0.03, suerte: 0, tope: 0.03, entre: [8, 40], desde: 1, dura: 10, cadencia: 2 },
    meteoritos: { azar: 0.05, suerte: 0, tope: 0.05, entre: [8, 38], desde: 2, dura: 10, cada: 0.5, aviso: 0.9, velocidad: 470, radio: [24, 44], dano: 42, danoJefe: 16, golpe: 1.5 },
    apagon:     { azar: 0.03, suerte: 0, tope: 0.03, entre: [8, 34], desde: 3, enFinal: false, dura: 12 },
    recompensa: { azar: 0.04, suerte: 0, tope: 0.04, entre: [6, 34], desde: 2, enFinal: false, dura: 15, hp: 3.2, crece: 0.5, piezas: 4, sube: 0.35 },
    portal:     { azar: 0.03, suerte: 0, tope: 0.03, entre: [8, 34], desde: 3, enFinal: false, dura: 8, enemigos: 6 },
    tregua:     { azar: 0.02, suerte: 0, tope: 0.02, entre: [8, 34], desde: 3, enFinal: false, dura: 12, cada: 4, golpe: 0.17 }
  },
  regreso: { espera: 2, aviso: 1.3, embestida: 0.7 },   // el que pasa de largo vuelve desde atrás

  // hp, dano y cada multiplican los del enemigo (cada: menos = más enemigos)
  dificultades: [
    { nombre: 'Normal',    texto: '8 tipos de enemigos',            color: 0x2f9e5f, hp: 1,    dano: 0.85, cada: 1 },
    { nombre: 'Difícil',   texto: 'Más fuertes y 2 enemigos nuevos', color: 0xd08a1e, hp: 1.25, dano: 1.25, cada: 0.9 },
    { nombre: 'Pesadilla', texto: 'Jefes furiosos y 4 nuevos',      color: 0xc02f55, hp: 1.6,  dano: 1.55, cada: 0.82, furia: true }
  ],

  // ---------- ENEMIGOS ----------
  // desde = oleada en la que empiezan a salir; peso = qué tan seguido; dif = dificultad mínima (1 = Difícil, 2 = Pesadilla).
  // quieto = se queda arriba. piezas con decimales = probabilidad de soltar una.
  enemigos: {
    perseguidor:   { hp: 28, dano: 1, defensa: 0, velocidad: 200, radio: 24, exp: 2, piezas: 1, desde: 1, peso: 6 },
    enjambre:      { hp: 9,  dano: 1, defensa: 0, velocidad: 290, radio: 15, exp: 1, piezas: 0.4, grupo: 5, noVuelve: true, desde: 1, peso: 1.6 },
    tirador:       { hp: 42, dano: 1, defensa: 0, velocidad: 130, radio: 24, exp: 3, piezas: 2, quieto: true, dispara: 2.2, aviso: 0.45, bala: 330, desde: 1, peso: 1.6 },
    minero:        { hp: 50, dano: 1, defensa: 0, velocidad: 150, radio: 26, exp: 4, piezas: 2, quieto: true, mina: 1.9, danoMina: 2, desde: 3, peso: 1 },
    embestidor:    { hp: 80, dano: 2, defensa: 3, velocidad: 150, radio: 30, exp: 5, piezas: 3, aviso: 0.75, embestida: 1050, desde: 4, peso: 1.8 },
    artillero:     { hp: 62, dano: 1, defensa: 1, velocidad: 90,  radio: 29, exp: 4, piezas: 3, quieto: true, dispara: 2.9, aviso: 0.6, bala: 290, balas: 3, desde: 6, peso: 1.2 },
    blindado:      { hp: 120, dano: 2, defensa: 9, velocidad: 85, radio: 34, exp: 6, piezas: 4, desde: 7, peso: 1.6 },
    reparador:     { hp: 46, dano: 1, defensa: 0, velocidad: 100, radio: 24, exp: 4, piezas: 3, quieto: true, cura: 0.09, alcance: 240, desde: 8, peso: 0.8 },
    francotirador: { hp: 48, dano: 3, defensa: 0, velocidad: 110, radio: 25, exp: 6, piezas: 3, quieto: true, dispara: 3.2, aviso: 1.05, bala: 1500, laser: true, dif: 1, desde: 3, peso: 1 },
    divisor:       { hp: 90, dano: 2, defensa: 1, velocidad: 120, radio: 29, exp: 5, piezas: 2, divide: 3, dif: 1, desde: 5, peso: 1.3 },
    kamikaze:      { hp: 55, dano: 2, defensa: 0, velocidad: 230, radio: 24, exp: 5, piezas: 3, mecha: 0.55, balas: 10, bala: 300, dif: 2, desde: 2, peso: 1.3 },
    espectro:      { hp: 70, dano: 2, defensa: 0, velocidad: 210, radio: 25, exp: 6, piezas: 3, visible: 2, oculto: 1.3, dif: 2, desde: 4, peso: 1.3 }
  },
  // Su HP también crece con la oleada. Se eligen al azar, sin repetir hasta usar los cuatro.
  capitanes: {
    capitan: { nombre: 'Capitán Ráfaga', hp: 530, dano: 1, defensa: 3, velocidad: 110, radio: 52, exp: 20, piezas: 12, pausa: 1.6, bala: 330 },
    espina:  { nombre: 'Capitana Espina', hp: 580, dano: 1, defensa: 4, velocidad: 90, radio: 50, exp: 20, piezas: 12, pausa: 1.4, bala: 250 },
    ariete:  { nombre: 'Capitán Ariete', hp: 640, dano: 3, defensa: 7, velocidad: 190, radio: 50, exp: 20, piezas: 12, pausa: 1.5, bala: 260, embestida: 1250, aviso: 0.8 },
    prisma:  { nombre: 'Capitana Prisma', hp: 510, dano: 1, defensa: 2, velocidad: 80, radio: 48, exp: 20, piezas: 12, pausa: 1.5, bala: 320, rayo: 2 }
  },
  // Solo aparecen en las emboscadas. Se mueven sin parar y sus ataques te sacan del lugar cómodo.
  emboscadores: {
    vibora: { nombre: 'Capitana Víbora', hp: 470, dano: 1, defensa: 2, velocidad: 330, radio: 46, exp: 22, piezas: 14, pausa: 1.3, bala: 300, zona: 66 },
    trueno: { nombre: 'Capitán Trueno', hp: 470, dano: 1, defensa: 3, velocidad: 300, radio: 48, exp: 22, piezas: 14, pausa: 1.3, bala: 330, rayo: 2 },
    arana:  { nombre: 'Capitana Araña', hp: 460, dano: 1, defensa: 2, velocidad: 310, radio: 46, exp: 22, piezas: 14, pausa: 1.4, bala: 280 },
    azor:   { nombre: 'Capitán Azor', hp: 500, dano: 2, defensa: 3, velocidad: 380, radio: 46, exp: 22, piezas: 14, pausa: 1.5, bala: 270, picada: 1250, apunta: 0.75 }
  },
  // No ataca: recorre toda la pantalla y se corre de las balas. esquiva = segundos entre un quiebre y otro; corre y frena = segundos que corre y que se queda casi quieto, que es cuando se le pega. Si lo destruís deja una caja.
  banqueros: { banquero: { nombre: 'Banquero', hp: 190, dano: 1, defensa: 4, velocidad: 480, radio: 25, zoom: 0.52, esquiva: 1.8, corre: [0.6, 1.1], frena: 0.95, exp: 22, piezas: 14 } },
  // La nave, las torretas y las mejoras las pone juego.llamarSombra
  sombras: { sombra: { nombre: 'Sombra', hp: 470, dano: 1, defensa: 0, velocidad: 270, radio: 34, zoom: 1.9, exp: 24, piezas: 16, bala: 320 } },
  jefes: {
    emperatriz: { nombre: 'La Emperatriz', hp: 2300, dano: 1, defensa: 4, velocidad: 95, radio: 80, exp: 40, piezas: 25, pausa: 1.5, bala: 300, rayo: 2 },
    leviatan:   { nombre: 'Leviatán', hp: 2200, dano: 1, defensa: 3, velocidad: 130, radio: 70, exp: 40, piezas: 25, pausa: 1.4, bala: 270 },
    coloso:     { nombre: 'El Coloso', hp: 2700, dano: 1, defensa: 7, velocidad: 55, radio: 86, exp: 40, piezas: 25, pausa: 1.6, bala: 340, rayo: 2 },
    oraculo:    { nombre: 'El Oráculo', hp: 2000, dano: 1, defensa: 2, velocidad: 0, radio: 76, exp: 40, piezas: 25, pausa: 1.3, bala: 240, rayo: 2 }
  },
  // Antes de que aparezcan ya caen sus ataques. Entran por un lugar al azar y, hasta llegar a su puesto, reciben solo una parte del daño.
  llegada: { dura: 4, cada: 0.85, blindaje: 0.2 },
  // Aguante: segundos que como mínimo tardan en caer. Lo que pasa de ese ritmo de daño les hace solo 'resto'. A las naves flojas no las afecta.
  aguante: { capitan: 12, emboscada: 11, mini: 14, final: 36, banquero: 3, sombra: 12, resto: 0.06 },
  // Blindaje: si un capitán o jefe pierde la mitad del HP en 'antes' segundos o menos, recibe 'menos' de daño durante 'dura'. extra = lo que puede alargarse la oleada para terminar de vencerlo.
  blindaje: { antes: 20, menos: 0.7, dura: 20, extra: 15 },
  ataque: { dano: 1.5 },                   // si en esos 'antes' segundos no perdió la mitad del HP, entra en modo ataque: multiplica su daño
  rayoJefe: { aviso: 0.95, dura: 0.4, ancho: 96 },
  zonaJefe: { aviso: 1, dura: 2.8 },      // charcos que queman
  topes: { hielo: 4, fuego: 5, rebote: 3, espejo: 7, reflejo: 5, satelite: 5, capsula: 1, oro: 6, sigilo: 3 },     // efectos que dejan de sumar: al llegar a esa cantidad, el item no aparece más

  // ---------- TORRETAS ----------
  // cada = segundos entre disparos. familia: llevar 2 o más de la misma da un bonus.
  torretas: {
    basica:     { nombre: 'Básica',     familia: 'balistica', dano: 10, cada: 0.22, bala: 1050, precio: 18, texto: 'Tiro recto y muy rápido', color: 0x7fd8ff },
    pesada:     { nombre: 'Pesada',     familia: 'balistica', dano: 42, cada: 0.95, bala: 900,  precio: 23, texto: 'Golpe fuerte, tiro lento', color: 0x6f9cff },
    dispersion: { nombre: 'Dispersión', familia: 'balistica', dano: 8,  cada: 0.75, bala: 950,  precio: 21, texto: '6 balas de corto alcance', balas: 6, abre: 42, alcance: 0.38, color: 0xffb060 },
    laser:      { nombre: 'Láser',      familia: 'energia',   dano: 15, cada: 0.5,  bala: 1700, precio: 25, texto: 'Atraviesa a todos', perfora: 99, color: 0xb98aff },
    electrica:  { nombre: 'Eléctrica',  familia: 'energia',   dano: 13, cada: 0.6,  bala: 900,  precio: 24, texto: 'Salta a 3 enemigos más', salta: 3, color: 0xfff27a },
    criogenica: { nombre: 'Criogénica', familia: 'energia',   dano: 15, cada: 0.8,  bala: 760,  precio: 24, texto: 'Estalla en hielo y frena', explota: 72, hiela: 1.6, color: 0x9fe8ff },
    buscadora:  { nombre: 'Buscadora',  familia: 'autonoma',  dano: 14, cada: 0.5,  bala: 620,  precio: 21, texto: 'Sus balas persiguen', giro: 7, color: 0x6ff0e4 },
    centinela:  { nombre: 'Centinela',  familia: 'autonoma',  dano: 17, cada: 0.45, bala: 950,  precio: 26, texto: 'Apunta sola, también atrás', apunta: true, color: 0x7dffb8 },
    bumeran:    { nombre: 'Búmeran',    familia: 'autonoma',  dano: 19, cada: 1.15, bala: 900,  precio: 25, texto: 'Va, corta a todos y vuelve', apunta: true, perfora: 99, vuelve: 0.55, color: 0xd6ff6a },
    misil:      { nombre: 'Misil',      familia: 'explosiva', dano: 28, cada: 1.35, bala: 520,  precio: 26, texto: 'Explota en área', giro: 2.5, explota: 95, color: 0xffa060 },
    lanzallamas: { nombre: 'Lanzallamas', familia: 'explosiva', dano: 5, cada: 0.12, bala: 640,  precio: 24, texto: 'Fuego corto que quema a todos', perfora: 99, llama: true, abre: 26, alcance: 0.46, quema: 0.12, color: 0xff8a2a },
    minas:      { nombre: 'Minas',      familia: 'explosiva', dano: 40, cada: 1.7,              precio: 22, texto: 'Las deja detrás de la nave', mina: true, explota: 90, color: 0xe6f07a },
    armadura:   { nombre: 'Armadura',   familia: 'blindaje',  choque: 45, defensa: 4, hp: 2,    precio: 20, texto: 'No dispara: protege' },
    escudo:     { nombre: 'Escudo',     familia: 'blindaje',  escudo: 14, hp: 1,                precio: 24, texto: 'Frena un golpe y se recarga' },
    // Invocadoras: dano y hp son los de cada nave que lanzan; maximo = cuántas puede tener a la vez (+1 desde el nivel 3)
    lanzadera:  { nombre: 'Lanzadera',  familia: 'invocacion', invoca: 'choque', dano: 14, hp: 3, cada: 2.4, maximo: 2, precio: 24, texto: 'Lanza drones que chocan' },
    escuadron:  { nombre: 'Escuadrón',  familia: 'invocacion', invoca: 'tiro', dano: 6, hp: 2, cada: 3.2, maximo: 2, dispara: 0.6, bala: 850, precio: 27, texto: 'Lanza cazas que disparan' }
  },
  nivelMax: 4,
  porNivel: [1, 1.8, 3.2, 5.6],          // cuánto multiplica cada nivel de torreta
  precioNivel: [1, 1.9, 3.6, 6.8],
  familias: {
    balistica:  { nombre: 'Balística',  da: { dano: 0.1 } },
    energia:    { nombre: 'Energía',    da: { cadencia: 0.1 } },
    autonoma:   { nombre: 'Autónoma',   da: { critico: 0.08 } },
    explosiva:  { nombre: 'Explosiva',  da: { tamano: 0.2 } },
    blindaje:   { nombre: 'Blindaje',   da: { defensa: 2 } },
    invocacion: { nombre: 'Invocación', da: { invDano: 0.12, invHp: 0.12 } }
  },
  // Lugares de las torretas en la nave. angulo = desvío del disparo en grados (0 = recto hacia arriba).
  lugares: [
    { nombre: 'Frente izq.', x: -9,  y: -8, angulo: 0 },
    { nombre: 'Frente der.', x: 9,   y: -8, angulo: 0 },
    { nombre: 'Lado izq.',   x: -17, y: 8,  angulo: -20 },
    { nombre: 'Lado der.',   x: 17,  y: 8,  angulo: 20 }
  ],
  lugares6: [   // solo la nave Arsenal
    { nombre: 'Frente izq.', x: -7.5, y: -14, angulo: 0 },
    { nombre: 'Frente der.', x: 7.5,  y: -14, angulo: 0 },
    { nombre: 'Lado izq.',   x: -18, y: -2, angulo: -20 },
    { nombre: 'Lado der.',   x: 18,  y: -2, angulo: 20 },
    { nombre: 'Atrás izq.',  x: -13, y: 14, angulo: -10 },
    { nombre: 'Atrás der.',  x: 13,  y: 14, angulo: 10 }
  ],

  lugares2: [   // solo la nave Duelista
    { nombre: 'Izquierda', x: -13, y: -2, angulo: 0 },
    { nombre: 'Derecha',   x: 13,  y: -2, angulo: 0 }
  ],

  // ---------- MÓDULOS ----------
  // Lo que se le ve a la nave según los items comprados: con 1, 2 y 4 items que den alguno de esos datos, el módulo crece.
  modulos: {
    aleta: ['esquiva'], placa: ['defensa', 'choque'], motor: ['velocidad'], oro: ['suerte', 'cosecha', 'iman', 'descuento', 'exp'], tanque: ['hp', 'regen', 'robo'],
    antena: ['invMax', 'invDano', 'invHp', 'invCadencia', 'invDanoFijo', 'invHpFijo'], bobina: ['cadencia'], canon: ['dano', 'danoFijo', 'danoJefe', 'perfora', 'tamano'], mira: ['critico']
  },
  moduloCrece: [1, 2, 4],
  // Los items con un efecto propio agregan una luz de su color, en estos lugares (hasta 6 distintas)
  nucleos: [[-12.5, 0], [12.5, 0], [-24, 12], [24, 12], [-7, 17], [7, 17]],
  colorEfecto: { curaPieza: 0x7dff8a, pulso: 0xffb070, detonador: 0xff7a3a, banco: 0xffd84a, tesla: 0x7fd8ff, hielo: 0x9fe8ff, fuego: 0xff6a2a, furia: 0xff3a4a, ancla: 0x6f9cff, rebote: 0xff8ad8, baliza: 0xffa0a0, capsula: 0xffffff, espejo: 0x7ff0d8, satelite: 0x5aa8ff,
    maldito: 0xb03aff, agujero: 0x8f5aff, impulso: 0x59e0c8, reflejo: 0xc8d8ff, remate: 0xa05cff, cabeza: 0x5fd86a, oro: 0xffc93a, sigilo: 0x9cff5a },

  // ---------- NAVES ----------
  // da = con qué empieza (se suma con las mejoras). por = desventaja que recorta el total durante toda la partida: { dano: 0.8 } = 20% menos siempre.
  // regla = su mecánica única (está programada en el juego; acá se ajustan sus números).
  // pide = qué lograr en una partida para abrirla. Al ganar con una nave se suma a la tienda el item con su misma clase.
  clases: [
    { id: 'explorador', nombre: 'Explorador', color: 0x5ee0ff, torretas: ['basica'], da: {}, regla: 'versatil', dano: 0.07, cadencia: 0.05,
      reglas: ['+7% de daño y +5% de velocidad de ataque por cada familia distinta que lleves', 'La primera renovación de cada tienda es gratis'] },
    { id: 'tortuga', nombre: 'Tortuga', color: 0x8fe06a, torretas: ['basica', 'armadura'], da: { hp: 5, defensa: 2, velocidad: -0.15 }, por: { cadencia: 0.85 }, regla: 'caparazon', dano: 0.015, onda: 25, ondaDefensa: 8,
      reglas: ['Cada punto de defensa da +1,5% de daño', 'Al recibir un golpe suelta una onda que daña alrededor', 'No puede esquivar'], pide: { hp: 40 } },
    { id: 'centella', nombre: 'Centella', color: 0xffe066, torretas: ['dispersion'], da: { cadencia: 0.1, hp: -1 }, regla: 'calentando', sube: 0.025, tope: 0.7,
      reglas: ['Mientras no la golpean gana +2,5% de velocidad de ataque por segundo, hasta +70%', 'Cada golpe le quita la mitad de lo ganado'], pide: { cadencia: 0.6 } },
    { id: 'canonera', nombre: 'Cañonera', color: 0xff9a5c, torretas: ['misil', 'minas'], da: { tamano: 0.2, velocidad: -0.15 }, regla: 'cadena', parte: 0.5, radio: 85,
      reglas: ['Los enemigos destruidos explotan y dañan a los de al lado', 'Explosiones 20% más grandes'], pide: { tamano: 0.6 } },
    { id: 'fantasma', nombre: 'Fantasma', color: 0xc9b8ff, torretas: ['laser'], da: { esquiva: 0.25, hp: -3 }, regla: 'espectral', dura: 2.5, tope: 0.75,
      reglas: ['Al esquivar un golpe hace daño doble por 2,5 segundos', 'Puede llegar a 75% de esquiva (las demás, 60%)', 'Los aumentos de HP le rinden la mitad'], pide: { esquiva: 0.2 } },
    { id: 'chatarrera', nombre: 'Chatarrera', color: 0xe0b07a, torretas: ['basica'], da: { cosecha: 8, iman: 0.5 }, por: { dano: 0.92 }, regla: 'chatarra', cadaPiezas: 8, tope: 1, misilCada: 12, misil: 30,
      reglas: ['+1% de daño por cada 8 piezas que tengas guardadas, hasta +100%', 'Cada 12 piezas recogidas lanza un misil', 'Reciclar devuelve todo el precio'], pide: { juntadas: 900 } },
    { id: 'cazadora', nombre: 'Cazadora', color: 0xff7f93, torretas: ['centinela'], da: { critico: 0.12 }, por: { hp: 0.85 }, regla: 'trofeos', dano: 0.1,
      reglas: ['Cada capitán o jefe vencido da +10% de daño para siempre', 'Capitanes y jefes sueltan dos cajas', 'Sus críticos ignoran la defensa'], pide: { dificultad: 1 } },
    { id: 'arsenal', nombre: 'Arsenal', color: 0xf2f5ff, torretas: ['electrica', 'laser'], da: {}, por: { dano: 0.82 }, regla: 'seis', precioItems: 1.25,
      reglas: ['Lleva 6 torretas en vez de 4', 'Los items le cuestan 25% más'], pide: { dificultad: 2 } },
    { id: 'nodriza', nombre: 'Nodriza', color: 0x5affd0, torretas: ['lanzadera', 'escuadron', 'basica'], da: { hp: 2, invHp: 0.25, velocidad: -0.15, defensa: -2 }, regla: 'madre', otras: 0.6,
      reglas: ['Puede tener una nave invocada más por cada torreta', 'Las torretas que no invocan hacen 40% menos de daño'], pide: { invocaciones: 8 } },
    { id: 'mercader', nombre: 'Mercader', color: 0xffd23f, torretas: ['basica'], da: { descuento: 0.15 }, por: { dano: 0.82 }, regla: 'mercader', piezas: 25,
      reglas: ['Empieza con 25 piezas en vez de 5', 'Todo le cuesta 15% menos'], pide: { items: 12 } },
    { id: 'vampira', nombre: 'Vampira', color: 0xff4f6e, torretas: ['laser'], da: { robo: 0.02 }, por: { hp: 0.7 }, regla: 'vampira', cada: 20,
      reglas: ['Cada 20 enemigos destruidos recupera 1 HP'], pide: { bajas: 400 } },
    { id: 'glacial', nombre: 'Glacial', color: 0x9fe8ff, torretas: ['electrica', 'basica'], da: {}, por: { cadencia: 0.8 }, regla: 'glacial', efectos: { hielo: 0.8 }, dano: 0.3,
      reglas: ['Sus golpes tienen 20% de congelar', 'Hace +30% de daño a los congelados'], pide: { nivel: 12 } },
    { id: 'furiosa', nombre: 'Furiosa', color: 0xff6a3a, torretas: ['basica'], da: { hp: 4, defensa: -5 }, regla: 'furiosa', tope: 1,
      reglas: ['Cuanto menos HP le queda, más daño hace: hasta +100%'], pide: { oleada: 8 } },
    { id: 'aguja', nombre: 'Aguja', color: 0x8fd0ff, torretas: ['pesada'], da: { critico: 0.1 }, regla: 'lejania', cerca: 0.75, lejos: 1.6,
      reglas: ['Hace hasta +60% de daño a los enemigos lejanos', 'Hace hasta 25% menos a los que tiene encima'], pide: { critico: 0.3 } },
    { id: 'rompehielos', nombre: 'Rompehielos', color: 0xb8c8e0, torretas: ['basica', 'armadura'], da: { choque: 50, velocidad: 0.1 }, por: { dano: 0.88 }, regla: 'embiste', recibe: 0.5, crece: 0.12,
      reglas: ['Embiste: su daño al chocar crece con cada oleada', 'Los choques le hacen la mitad de daño'], pide: { defensa: 15 } },
    { id: 'trebol', nombre: 'Trébol', color: 0x6fe07a, torretas: ['buscadora'], da: { suerte: 8 }, por: { hp: 0.8 }, regla: 'trebol', dano: 0.01,
      reglas: ['Cada punto de suerte da +1% de daño'], pide: { suerte: 8 } },
    { id: 'ignea', nombre: 'Ígnea', color: 0xff9040, torretas: ['dispersion', 'basica'], da: { defensa: -3 }, por: { hp: 0.85 }, regla: 'ignea', efectos: { fuego: 1.5 }, radio: 130,
      reglas: ['Sus golpes tienen 30% de prender fuego', 'Los que caen en llamas contagian a los de al lado'], pide: { dano: 0.6 } },
    { id: 'tormenta', nombre: 'Tormenta', color: 0xb48aff, torretas: ['electrica'], da: { hp: -2 }, regla: 'tormenta', cada: 3, rayos: 3,
      reglas: ['Cada 3 segundos le caen rayos a los 3 enemigos más cercanos'], pide: { bajas: 1200 } },
    { id: 'geminis', nombre: 'Géminis', color: 0x7ff0d8, torretas: ['basica', 'basica'], da: {}, por: { dano: 0.78 }, regla: 'geminis', efectos: { espejo: 1.67 },
      reglas: ['Cada disparo tiene 25% de salir doble'], pide: { cadencia: 1 } },
    { id: 'cronos', nombre: 'Cronos', color: 0xd9c27a, torretas: ['centinela'], da: { velocidad: -0.25, hp: 2 }, regla: 'cronos', balas: 0.8, lento: 2, freno: 0.4,
      reglas: ['Las balas enemigas van 20% más lentas', 'Al recibir un golpe frena el tiempo por 2 segundos'], pide: { sinGolpes: 3 } },
    { id: 'ingeniera', nombre: 'Ingeniera', color: 0xf2a65a, torretas: ['centinela', 'minas', 'basica'], da: {}, por: { cadencia: 0.95 }, regla: 'ingeniera', cada: 2,
      reglas: ['Cada 2 oleadas arma un item gratis'], pide: { nivel: 25 } },
    { id: 'coleccionista', nombre: 'Coleccionista', color: 0xe08aff, torretas: ['basica'], da: { hp: -1 }, regla: 'coleccion', dano: 0.03, precioArmas: 1.25,
      reglas: ['Cada item distinto da +3% de daño', 'Las torretas le cuestan 25% más'], pide: { items: 35 } },
    { id: 'cristal', nombre: 'Cristal', color: 0xffa8e8, torretas: ['laser', 'basica'], da: { dano: 0.8 }, regla: 'cristal', tope: 6,
      reglas: ['Frena el primer golpe de cada oleada', 'Nunca puede tener más de 6 de HP'], pide: { sinGolpes: 6 } },
    { id: 'singular', nombre: 'Singular', color: 0x8f6bff, torretas: ['buscadora', 'electrica'], da: { velocidad: -0.25 }, por: { dano: 0.88, hp: 0.85 }, regla: 'singular', efectos: { agujero: 0.75 },
      reglas: ['Cada 12 segundos abre un agujero negro que atrae y daña'], pide: { dificultad: 3 } },
    { id: 'cometa', nombre: 'Cometa', color: 0x59e0c8, torretas: ['basica', 'lanzallamas'], da: { velocidad: 0.2 }, por: { hp: 0.85 }, regla: 'cometa', quieta: 0.7, tope: 1.5,
      reglas: ['En movimiento hace hasta +50% de daño', 'Si se queda quieta hace 30% menos'], pide: { velocidad: 150 } },
    { id: 'eco', nombre: 'Eco', color: 0xc8d8ff, torretas: ['electrica', 'basica'], da: { defensa: 1 }, por: { dano: 0.9 }, regla: 'eco', efectos: { reflejo: 2 },
      reglas: ['Devuelve 40% de las balas que la tocan, sin recibir daño'], pide: { oleada: 15 } },
    { id: 'tahur', nombre: 'Tahúr', color: 0xff5fa8, torretas: ['dispersion', 'basica'], da: { suerte: 4 }, por: { hp: 0.9 }, regla: 'tahur', dado: [-0.2, -0.1, 0.1, 0.25, 0.45, 0.7], precios: [0.6, 1.3],
      reglas: ['Cada oleada tira un dado: su daño va de −20% a +70%', 'En la tienda cada precio sale al azar: de −40% a +30%'], pide: { suerte: 15 } },
    { id: 'serafin', nombre: 'Serafín', color: 0xfff0b0, torretas: ['laser'], da: { regen: 0.15 }, por: { dano: 0.85 }, regla: 'serafin', pulso: 31, radio: 230,
      reglas: ['Cada HP que recupera suelta un pulso que daña alrededor', 'También cuenta lo que se cura con el HP lleno'], pide: { regen: 30 } },
    { id: 'titan', nombre: 'Titán', color: 0xa8b4c8, torretas: ['pesada', 'basica'], da: { hp: 6, velocidad: -0.2 }, regla: 'titan', dano: 0.02 / 3, grande: 1.35,
      reglas: ['Cada 3 puntos de HP máximo dan +2% de daño', 'Es más grande: es más fácil que la golpeen'], pide: { hp: 60 } },
    { id: 'parca', nombre: 'Parca', color: 0x9a5cff, torretas: ['bumeran', 'basica'], da: {}, por: { hp: 0.85 }, regla: 'parca', efectos: { remate: 2 }, jefes: 0.06,
      reglas: ['Destruye al instante a los enemigos con menos de 24% de HP', 'A capitanes y jefes, con menos de 6%'], pide: { jefes: 8 } },
    { id: 'duelista', nombre: 'Duelista', color: 0xff9f6a, torretas: ['basica', 'pesada'], da: { critico: 0.08 }, regla: 'duelo', poder: 1.5,
      reglas: ['Lleva solo 2 torretas, pero hacen 50% más de daño'], pide: { nivelTorreta: 4 } },
    { id: 'hidra', nombre: 'Hidra', color: 0x5fd86a, torretas: ['basica', 'criogenica'], da: {}, por: { dano: 0.85 }, regla: 'hidra', efectos: { cabeza: 3 }, crece: 5,
      reglas: ['Tiene 3 cabezas que muerden a los que se acercan', 'Le crece otra cabeza cada 5 oleadas'], pide: { naves: 5 } },
    { id: 'boveda', nombre: 'Bóveda', color: 0x6fe0a0, torretas: ['basica', 'centinela'], da: { hp: 3, velocidad: -0.1 }, por: { dano: 0.85 }, regla: 'boveda', interes: 0.15, tope: 30, atrae: 2,
      reglas: ['Al terminar cada oleada gana 15% de sus piezas, hasta 30', 'El doble de probabilidad de banqueros y lluvias de piezas'], pide: { banqueros: 5 } },
    { id: 'acecho', nombre: 'Acecho', color: 0x9cff5a, torretas: ['laser', 'basica'], da: { critico: 0.05 }, por: { hp: 0.75 }, regla: 'acecho', cada: 12, dura: 3,
      reglas: ['Cada 12 segundos desaparece por 3: nada la golpea', 'Mientras está oculta hace daño doble'], pide: { emboscadas: 3 } },
    { id: 'sombra', nombre: 'Sombra', color: 0xc4d4ff, torretas: ['basica', 'buscadora'], da: {}, por: { dano: 0.82 }, regla: 'sombra', atraso: 0.5, parte: 0.45,
      reglas: ['La sigue una sombra que repite sus disparos con 45% del daño'], pide: { sombras: 1 } },
    { id: 'berserker', nombre: 'Colérica', color: 0xff4a5a, torretas: ['dispersion', 'basica'], da: { defensa: -3 }, regla: 'berserk', cada: 18, dura: 6, dano: 0.6, cadencia: 0.4,
      reglas: ['Cada 18 segundos entra en modo ataque por 6', 'En modo ataque: +60% de daño y +40% de velocidad de ataque'], pide: { furiosos: 5 } }
  ],

  // ---------- EXPERIENCIA, PIEZAS Y TIENDA ----------
  exp: { primera: 18, suma: 15, hp: 1 },     // experiencia para el nivel 2, cuánto más pide cada nivel, y HP máximo que da cada uno
  piezas: { caida: 95, inicio: 5 },
  renovarNivel: { cuesta: 3, suma: 1 },      // cambiar las 4 mejoras al subir de nivel; vuelve a este precio en cada oleada
  tienda: { renovar: 2, renovarOleada: 0.7, renovarSuma: 1, subaPrecio: 0.17, venta: 0.4, armas: 0.42 },

  revivir: { hp: 1, invulnerable: 3 },       // al mirar un anuncio, una vez por partida: parte del HP que recupera y segundos sin recibir daño

  // Rarezas de items, mejoras y torretas (en las torretas, la rareza es el nivel).
  rarezas: [
    { nombre: 'Común',      color: 0xb4bfd6, fondo: 0x34405f },
    { nombre: 'Raro',       color: 0x4fb0ff, fondo: 0x1c4a7d },
    { nombre: 'Épico',      color: 0xc27bff, fondo: 0x4c2c8a },
    { nombre: 'Legendario', color: 0xffa53a, fondo: 0x7d4212 }
  ],

  // Probabilidad de cada rareza: base + sube × (oleada − desde), hasta tope. Cada punto de suerte la multiplica por 1 + suerte.
  // Las de arriba ganan más con la suerte. Vale para la tienda, las cajas y las mejoras de nivel.
  azar: [
    { base: 0.07,  sube: 0.014,  desde: 1, tope: 0.35, suerte: 0.04 },    // raro
    { base: 0,     sube: 0.0055, desde: 2, tope: 0.1,  suerte: 0.07 },    // épico
    { base: 0,     sube: 0.0016, desde: 6, tope: 0.025, suerte: 0.1 }     // legendario
  ],

  // Al subir de nivel salen 4 al azar. Un valor por rareza.
  nivel: {
    hp:       { nombre: 'Casco',        icono: 'tanque',   valor: [1, 2, 3, 4] },
    defensa:  { nombre: 'Blindaje',     icono: 'placa',    valor: [1, 2, 3, 4] },
    danoFijo: { nombre: 'Munición',     icono: 'municion', valor: [1, 2, 3, 4] },
    dano:     { nombre: 'Potencia',     icono: 'reactor',  valor: [0.05, 0.08, 0.12, 0.18] },
    cadencia: { nombre: 'Gatillo',      icono: 'gatillo',  valor: [0.06, 0.1, 0.15, 0.22] },
    tamano:   { nombre: 'Calibre',      icono: 'lente',    valor: [0.1, 0.16, 0.23, 0.32] },
    critico:  { nombre: 'Puntería',     icono: 'mira',     valor: [0.04, 0.07, 0.1, 0.14] },
    regen:    { nombre: 'Taller',       icono: 'parche',   valor: [0.04, 0.07, 0.1, 0.15] },
    robo:     { nombre: 'Parásito',     icono: 'bobina',   valor: [0.01, 0.02, 0.03, 0.04] },
    esquiva:  { nombre: 'Reflejos',     icono: 'aleron',   valor: [0.03, 0.05, 0.07, 0.1] },
    velocidad: { nombre: 'Propulsores', icono: 'propulsor', valor: [0.06, 0.1, 0.15, 0.21] },
    suerte:   { nombre: 'Fortuna',      icono: 'amuleto',  valor: [1, 2, 3, 5] },
    iman:     { nombre: 'Imán',         icono: 'iman',     valor: [0.25, 0.4, 0.55, 0.75] },
    cosecha:  { nombre: 'Recolección',  icono: 'taller',   valor: [3, 5, 8, 12] },
    invDanoFijo: { nombre: 'Ojivas',    icono: 'ojiva',    valor: [1, 2, 3, 4], siInvoca: true },
    invHpFijo:   { nombre: 'Chasis',    icono: 'chasis',   valor: [1, 2, 3, 4], siInvoca: true },
    invCadencia: { nombre: 'Procesador', icono: 'procesador', valor: [0.1, 0.16, 0.24, 0.34], siInvoca: true }
  },

  // ITEMS. da = qué suma o resta. efecto = una mecánica propia; texto la explica; unico = solo se puede tener uno.
  // danoFijo, invDanoFijo e invHpFijo se suman al valor base de cada torreta o nave invocada (y crecen con su nivel).
  // hp, defensa, choque y cosecha son números; regen es HP por segundo; perfora, enemigos extra que atraviesa cada bala.
  items: [
    { id: 'tanque',    nombre: 'Tanque extra',        rareza: 1, precio: 14, da: { hp: 3 } },
    { id: 'placa',     nombre: 'Placa de acero',      rareza: 1, precio: 15, da: { defensa: 2 } },
    { id: 'municion',  nombre: 'Munición gruesa',     rareza: 1, precio: 14, da: { danoFijo: 1 } },
    { id: 'gatillo',   nombre: 'Gatillo liviano',     rareza: 1, precio: 13, da: { cadencia: 0.1 } },
    { id: 'iman',      nombre: 'Imán de feria',       rareza: 1, precio: 9,  da: { iman: 0.5 } },
    { id: 'mira',      nombre: 'Mira rayada',         rareza: 1, precio: 14, da: { critico: 0.07 } },
    { id: 'taller',    nombre: 'Taller de bolsillo',  rareza: 1, precio: 13, da: { cosecha: 6 } },
    { id: 'parche',    nombre: 'Kit de parches',      rareza: 1, precio: 13, da: { regen: 0.05 } },
    { id: 'manual',    nombre: 'Manual de vuelo',     rareza: 1, precio: 11, da: { exp: 0.15 } },
    { id: 'lente',     nombre: 'Lente ancha',         rareza: 1, precio: 12, da: { tamano: 0.15 } },
    { id: 'chasis',    nombre: 'Chasis reforzado',    rareza: 1, precio: 14, da: { invHpFijo: 1 } },
    { id: 'ojiva',     nombre: 'Ojivas de dron',      rareza: 1, precio: 15, da: { invDanoFijo: 2 } },
    { id: 'propulsor', nombre: 'Propulsor auxiliar',  rareza: 1, precio: 12, da: { velocidad: 0.1 } },
    { id: 'soldador',  nombre: 'Soldador de chatarra', rareza: 1, precio: 15, da: {}, efecto: 'curaPieza', texto: '6% de curar 1 HP al recoger una pieza' },
    { id: 'pulso',     nombre: 'Pulso defensivo',     rareza: 1, precio: 16, da: {}, efecto: 'pulso', texto: 'Al recibir un golpe, explota alrededor' },
    { id: 'marcada',   nombre: 'Bala marcada',        rareza: 1, precio: 13, da: { danoJefe: 0.03 } },
    { id: 'aleron',    nombre: 'Alerón ágil',         rareza: 2, precio: 25, da: { esquiva: 0.08, velocidad: 0.05 } },
    { id: 'nucleo',    nombre: 'Núcleo inestable',    rareza: 2, precio: 23, da: { dano: 0.22, hp: -2 } },
    { id: 'bobina',    nombre: 'Bobina parásita',     rareza: 2, precio: 26, da: { robo: 0.03 } },
    { id: 'cupon',     nombre: 'Contrabandista',      rareza: 2, precio: 24, da: { descuento: 0.1 } },
    { id: 'amuleto',   nombre: 'Amuleto oxidado',     rareza: 2, precio: 22, da: { suerte: 4 } },
    { id: 'puas',      nombre: 'Púas de casco',       rareza: 2, precio: 24, da: { choque: 30, defensa: 1 } },
    { id: 'turbina',   nombre: 'Turbina doble',       rareza: 2, precio: 26, da: { cadencia: 0.2, defensa: -1 } },
    { id: 'postquemador', nombre: 'Postquemador',     rareza: 2, precio: 23, da: { velocidad: 0.22, defensa: -1 } },
    { id: 'trofeo',    nombre: 'Cazajefes',           rareza: 2, precio: 24, da: { danoJefe: 0.05 } },
    { id: 'detonador', nombre: 'Detonador remoto',    rareza: 2, precio: 25, da: {}, efecto: 'detonador', texto: 'Tus naves invocadas explotan al caer' },
    { id: 'procesador', nombre: 'Procesador de tiro', rareza: 2, precio: 24, da: { invCadencia: 0.22 } },
    { id: 'banco',     nombre: 'Banco orbital',       rareza: 2, precio: 24, da: {}, efecto: 'banco', texto: 'Al terminar la oleada ganás 10% de tus piezas (hasta 20)' },
    { id: 'tesla',     nombre: 'Bobina de Tesla',     rareza: 2, precio: 26, da: {}, efecto: 'tesla', texto: 'Cada 10 destruidos, rayos sobre 5 enemigos' },
    { id: 'criogeno',  nombre: 'Criogenizador',       rareza: 2, precio: 25, da: {}, efecto: 'hielo', texto: '25% de congelar: el enemigo va a mitad de velocidad' },
    { id: 'napalm',    nombre: 'Combustible vivo',    rareza: 2, precio: 26, da: {}, efecto: 'fuego', texto: '20% de prender fuego: quema por 3 segundos' },
    { id: 'furia',     nombre: 'Motor de furia',      rareza: 2, precio: 24, da: {}, efecto: 'furia', texto: 'Con menos de la mitad del HP, +40% de vel. de ataque' },
    { id: 'ancla',     nombre: 'Ancla gravitatoria',  rareza: 2, precio: 23, da: {}, efecto: 'ancla', texto: 'Quieta, la nave hace +35% de daño' },
    { id: 'goma',      nombre: 'Balas de goma',       rareza: 2, precio: 25, da: {}, efecto: 'rebote', texto: 'Las balas rebotan 1 vez más en los bordes' },
    { id: 'baliza',    nombre: 'Baliza pirata',       rareza: 2, precio: 20, da: { suerte: 1 }, efecto: 'baliza', texto: 'Salen 20% más enemigos (y más piezas)' },
    { id: 'diamante',  nombre: 'Punta de diamante',   rareza: 3, precio: 42, da: { perfora: 1, dano: -0.05 } },
    { id: 'reactor',   nombre: 'Reactor auxiliar',    rareza: 3, precio: 46, da: { dano: 0.15, cadencia: 0.15 } },
    { id: 'coraza',    nombre: 'Coraza pesada',       rareza: 3, precio: 42, da: { hp: 6, defensa: 3, cadencia: -0.08 } },
    { id: 'halcon',    nombre: 'Ojo de halcón',       rareza: 3, precio: 44, da: { critico: 0.15, tamano: 0.12 } },
    { id: 'nanobots',  nombre: 'Nanobots',            rareza: 3, precio: 42, da: { regen: 0.15, hp: 2 } },
    { id: 'pista',     nombre: 'Pista doble',         rareza: 3, precio: 44, da: { invMax: 1 } },
    { id: 'cerebro',   nombre: 'Cerebro de colmena',  rareza: 3, precio: 45, da: { invDano: 0.25, invHp: 0.25, dano: -0.05 } },
    { id: 'avispero',  nombre: 'Avispero',            rareza: 3, precio: 44, da: { invCadencia: 0.25, invDanoFijo: 1 } },
    { id: 'curvatura', nombre: 'Motor de curvatura',  rareza: 3, precio: 42, da: { velocidad: 0.28, esquiva: 0.05 } },
    { id: 'capsula',   nombre: 'Cápsula de escape',   rareza: 3, precio: 50, da: {}, efecto: 'capsula', texto: 'Una vez por partida, al caer volvés con medio HP' },
    { id: 'espejo',    nombre: 'Cañón espejo',        rareza: 3, precio: 46, da: {}, efecto: 'espejo', texto: '15% de que cada disparo salga doble' },
    { id: 'satelite',  nombre: 'Satélite de combate', rareza: 3, precio: 45, da: {}, efecto: 'satelite', texto: 'Gira alrededor y corta lo que toca' },
    { id: 'arpon',     nombre: 'Arpón de caza',       rareza: 3, precio: 42, da: { danoJefe: 0.1 } },
    { id: 'estrella',  nombre: 'Corazón de estrella', rareza: 4, precio: 75, da: { dano: 0.35, critico: 0.1, hp: -3 } },
    { id: 'fortaleza', nombre: 'Fortaleza',           rareza: 4, precio: 75, da: { hp: 10, defensa: 5 } },
    { id: 'fabrica',   nombre: 'Fábrica orbital',     rareza: 4, precio: 70, da: { cosecha: 25, suerte: 5 } },
    { id: 'contrato',  nombre: 'Contrato maldito',    rareza: 4, precio: 72, da: { dano: 0.6, cadencia: 0.2 }, efecto: 'maldito', texto: 'Cada golpe que recibís saca 1 más' },
    { id: 'agujero',   nombre: 'Agujero de bolsillo', rareza: 4, precio: 80, da: {}, efecto: 'agujero', texto: 'Cada 9 segundos abre un agujero negro que atrae y daña' },
    { id: 'craneo',    nombre: 'Cráneo de jefe',      rareza: 4, precio: 72, da: { danoJefe: 0.2 } },
    // Estos aparecen en la tienda recién después de ganar con su nave.
    { id: 'brujula',   nombre: 'Brújula estelar',     rareza: 2, precio: 24, clase: 'explorador', da: { suerte: 3, iman: 0.3, exp: 0.1 } },
    { id: 'caparazon', nombre: 'Caparazón',           rareza: 3, precio: 44, clase: 'tortuga',    da: { defensa: 7, cadencia: -0.05 } },
    { id: 'tambor',    nombre: 'Tambor giratorio',    rareza: 3, precio: 44, clase: 'centella',   da: { cadencia: 0.32, dano: -0.08 } },
    { id: 'polvora',   nombre: 'Pólvora densa',       rareza: 3, precio: 44, clase: 'canonera',   da: { tamano: 0.35, dano: 0.1 } },
    { id: 'capa',      nombre: 'Capa de humo',        rareza: 3, precio: 45, clase: 'fantasma',   da: { esquiva: 0.16, hp: -2 } },
    { id: 'alcancia',  nombre: 'Alcancía',            rareza: 2, precio: 26, clase: 'chatarrera', da: { cosecha: 14, descuento: 0.05 } },
    { id: 'colmillo',  nombre: 'Colmillo de capitán', rareza: 3, precio: 46, clase: 'cazadora',   da: { critico: 0.12, robo: 0.03 } },
    { id: 'matriz',    nombre: 'Matriz de combate',   rareza: 4, precio: 78, clase: 'arsenal',    da: { dano: 0.2, cadencia: 0.2, perfora: 1 } },
    { id: 'reina',     nombre: 'Baliza reina',        rareza: 4, precio: 78, clase: 'nodriza',    da: { invMax: 1, invDano: 0.2, invHp: 0.2 } },
    { id: 'licencia',  nombre: 'Licencia comercial',  rareza: 2, precio: 26, clase: 'mercader',   da: { descuento: 0.08, cosecha: 5 } },
    { id: 'caliz',     nombre: 'Cáliz carmesí',       rareza: 3, precio: 45, clase: 'vampira',    da: { robo: 0.04, hp: 2 } },
    { id: 'helado',    nombre: 'Núcleo helado',       rareza: 3, precio: 44, clase: 'glacial',    da: { defensa: 2 }, efecto: 'hielo', texto: '25% de congelar: el enemigo va a mitad de velocidad' },
    { id: 'adrenalina', nombre: 'Adrenalina',         rareza: 3, precio: 43, clase: 'furiosa',    da: { cadencia: 0.1 }, efecto: 'furia', texto: 'Con menos de la mitad del HP, +40% de vel. de ataque' },
    { id: 'telescopio', nombre: 'Mira telescópica',   rareza: 3, precio: 45, clase: 'aguja',      da: { critico: 0.1, danoJefe: 0.08 } },
    { id: 'proa',      nombre: 'Proa reforzada',      rareza: 3, precio: 44, clase: 'rompehielos', da: { choque: 50, defensa: 3 } },
    { id: 'trebolito', nombre: 'Trébol de acero',     rareza: 3, precio: 40, clase: 'trebol',     da: { suerte: 8 } },
    { id: 'antorcha',  nombre: 'Antorcha solar',      rareza: 3, precio: 45, clase: 'ignea',      da: { dano: 0.1 }, efecto: 'fuego', texto: '20% de prender fuego: quema por 3 segundos' },
    { id: 'pararrayos', nombre: 'Pararrayos',         rareza: 3, precio: 45, clase: 'tormenta',   da: { dano: 0.08 }, efecto: 'tesla', texto: 'Cada 10 destruidos, rayos sobre 5 enemigos' },
    { id: 'gemelo',    nombre: 'Cañón gemelo',        rareza: 4, precio: 76, clase: 'geminis',    da: { cadencia: 0.2 }, efecto: 'espejo', texto: '15% de que cada disparo salga doble' },
    { id: 'reloj',     nombre: 'Reloj de arena',      rareza: 3, precio: 45, clase: 'cronos',     da: { cadencia: 0.14, esquiva: 0.07 } },
    { id: 'herramientas', nombre: 'Caja de herramientas', rareza: 2, precio: 26, clase: 'ingeniera', da: { danoFijo: 1, hp: 2, defensa: 1 } },
    { id: 'vitrina',   nombre: 'Vitrina',             rareza: 4, precio: 76, clase: 'coleccionista', da: { danoFijo: 3, hp: 5, suerte: 4 } },
    { id: 'prisma',    nombre: 'Prisma puro',         rareza: 4, precio: 78, clase: 'cristal',    da: { dano: 0.5, hp: -4 } },
    { id: 'gravedad',  nombre: 'Lente gravitacional', rareza: 3, precio: 44, clase: 'singular',   da: { tamano: 0.25, iman: 1 } },
    { id: 'colacometa', nombre: 'Cola de cometa',     rareza: 3, precio: 44, clase: 'cometa',     da: { velocidad: 0.1 }, efecto: 'impulso', texto: 'En movimiento, la nave hace +25% de daño' },
    { id: 'espejado',  nombre: 'Casco espejado',      rareza: 3, precio: 46, clase: 'eco',        da: {}, efecto: 'reflejo', texto: '20% de devolver las balas que te tocan' },
    { id: 'dado',      nombre: 'Dado cargado',        rareza: 2, precio: 26, clase: 'tahur',      da: { suerte: 4, critico: 0.05 } },
    { id: 'halo',      nombre: 'Halo',                rareza: 3, precio: 44, clase: 'serafin',    da: { regen: 0.15, robo: 0.02 } },
    { id: 'corazontitan', nombre: 'Corazón de titán', rareza: 3, precio: 44, clase: 'titan',      da: { hp: 9, velocidad: -0.06 } },
    { id: 'guadana',   nombre: 'Guadaña',             rareza: 3, precio: 46, clase: 'parca',      da: { critico: 0.05 }, efecto: 'remate', texto: 'Destruye al instante a los enemigos con menos de 12% de HP' },
    { id: 'guante',    nombre: 'Guante de duelo',     rareza: 3, precio: 45, clase: 'duelista',   da: { dano: 0.12, critico: 0.12 } },
    { id: 'escama',    nombre: 'Huevo de hidra',      rareza: 3, precio: 45, clase: 'hidra',      da: { hp: 2 }, efecto: 'cabeza', texto: 'Suma una cabeza que muerde a los que se acercan' },
    { id: 'cajafuerte', nombre: 'Caja fuerte',        rareza: 3, precio: 44, clase: 'boveda',     da: { cosecha: 8 }, efecto: 'oro', texto: '+3% de probabilidad de banqueros y lluvias de piezas' },
    { id: 'manto',     nombre: 'Manto de sigilo',     rareza: 3, precio: 45, clase: 'acecho',     da: { esquiva: 0.05 }, efecto: 'sigilo', texto: 'Después de un golpe, medio segundo más sin recibir daño' },
    { id: 'negativo',  nombre: 'Negativo',            rareza: 3, precio: 45, clase: 'sombra',     da: { cadencia: 0.15, critico: 0.1 } },
    { id: 'ira',       nombre: 'Ira embotellada',     rareza: 3, precio: 45, clase: 'berserker',  da: { dano: 0.28, defensa: -2 } }
  ],
  // Números de los efectos de items
  efectos: { pulso: 60, tesla: 45, tormenta: 26, fuego: 8, satelite: 26, agujero: 40, detonador: 0.8, reflejo: 34, mordida: 17 },   // daño base (crece con tu bonus de daño y la oleada)
  porEfecto: { espejo: 0.15, furia: 0.4, ancla: 0.35, impulso: 0.25 },      // cuánto da cada item con ese efecto (si lo cambiás, cambiá también su texto)
  remate: 0.12,             // parte de HP a la que se destruye de un golpe, por cada item o efecto 'remate'

  // El color "peligro" es solo para balas y ataques enemigos.
  color: {
    fondo: 0x070a16, peligro: 0xff3d71, vida: 0xe0394f, expBarra: 0x5fd35a, panel: 0x26304f, panelOscuro: 0x161d36, principal: 0x1fa2d6,
    bueno: '#8df07a', malo: '#ff8b7d', texto: '#f2f6ff', suave: '#a9b7da', oro: '#ffd84a'
  }
};
