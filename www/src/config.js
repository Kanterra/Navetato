// VALORES PARA AJUSTAR EL JUEGO
// Cambiá un número, guardá y recargá la página (F5).
// Distancias en píxeles (el ancho de la pantalla mide 720) y tiempos en segundos. Los porcentajes van como 0.12 = 12%.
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
  defensaMitad: 12,         // con esta defensa se recibe la mitad del daño. Vale para la nave y para los enemigos
  esquivaMax: 0.6,
  criticoMultiplica: 2,

  // ---------- OLEADAS ----------
  oleadas: {
    campana: 20,            // en esta aparece el jefe final
    dura: 60,
    capitanCada: 3, miniJefeCada: 5, entraCapitan: 12, entraMiniJefe: 22,
    miniJefe: { escala: 0.72, hp: 0.4 },          // el mini jefe es uno de los 4 jefes, más chico y con menos HP
    jefeFinal: { hp: 0.55, seDebilita: 90 },      // pasados esos segundos recibe cada vez más daño, para que la pelea no sea eterna
    // Cuánto crecen los enemigos: 1 + a × (oleada − 1) + b × (oleada − 1)²
    hp: { a: 0.14, b: 0.09 }, dano: { a: 0.07, b: 0.0075 },
    cada: { primera: 1.35, ultima: 0.52 },        // segundos entre enemigos al empezar la oleada 1 y la 20 (al final de cada una, 30% menos)
    infinito: { hp: 1.13, dano: 1.05 },           // después de la 20, cada oleada multiplica por esto
    maximoEnemigos: 45, maximoQuietos: 7
  },
  regreso: { espera: 2, aviso: 1.3, embestida: 0.7 },   // el que pasa de largo vuelve desde atrás

  // hp, dano y cada multiplican los del enemigo (cada: menos = más enemigos)
  dificultades: [
    { nombre: 'Normal',    texto: '8 tipos de enemigos',            color: 0x2f9e5f, hp: 1,    dano: 0.9,  cada: 1 },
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
  jefes: {
    emperatriz: { nombre: 'La Emperatriz', hp: 2300, dano: 1, defensa: 4, velocidad: 95, radio: 80, exp: 40, piezas: 25, pausa: 1.5, bala: 300, rayo: 2 },
    leviatan:   { nombre: 'Leviatán', hp: 2200, dano: 1, defensa: 3, velocidad: 130, radio: 70, exp: 40, piezas: 25, pausa: 1.4, bala: 270 },
    coloso:     { nombre: 'El Coloso', hp: 2700, dano: 1, defensa: 7, velocidad: 55, radio: 86, exp: 40, piezas: 25, pausa: 1.6, bala: 340, rayo: 2 },
    oraculo:    { nombre: 'El Oráculo', hp: 2000, dano: 1, defensa: 2, velocidad: 0, radio: 76, exp: 40, piezas: 25, pausa: 1.3, bala: 240, rayo: 2 }
  },
  rayoJefe: { aviso: 0.95, dura: 0.4, ancho: 96 },

  // ---------- TORRETAS ----------
  // cada = segundos entre disparos. familia: llevar 2 o más de la misma da un bonus.
  torretas: {
    basica:     { nombre: 'Básica',     familia: 'balistica', dano: 10, cada: 0.22, bala: 1050, precio: 18, texto: 'Tiro recto y muy rápido', color: 0x7fd8ff },
    pesada:     { nombre: 'Pesada',     familia: 'balistica', dano: 42, cada: 0.95, bala: 900,  precio: 23, texto: 'Golpe fuerte, tiro lento', color: 0x6f9cff },
    dispersion: { nombre: 'Dispersión', familia: 'balistica', dano: 8,  cada: 0.75, bala: 950,  precio: 21, texto: '6 balas de corto alcance', balas: 6, abre: 42, alcance: 0.38, color: 0xffb060 },
    laser:      { nombre: 'Láser',      familia: 'energia',   dano: 15, cada: 0.5,  bala: 1700, precio: 25, texto: 'Atraviesa a todos', perfora: 99, color: 0xb98aff },
    electrica:  { nombre: 'Eléctrica',  familia: 'energia',   dano: 13, cada: 0.6,  bala: 900,  precio: 24, texto: 'Salta a 3 enemigos más', salta: 3, color: 0xfff27a },
    buscadora:  { nombre: 'Buscadora',  familia: 'autonoma',  dano: 14, cada: 0.5,  bala: 620,  precio: 21, texto: 'Sus balas persiguen', giro: 7, color: 0x6ff0e4 },
    centinela:  { nombre: 'Centinela',  familia: 'autonoma',  dano: 17, cada: 0.45, bala: 950,  precio: 26, texto: 'Apunta sola, también atrás', apunta: true, color: 0x7dffb8 },
    misil:      { nombre: 'Misil',      familia: 'explosiva', dano: 28, cada: 1.35, bala: 520,  precio: 26, texto: 'Explota en área', giro: 2.5, explota: 95, color: 0xffa060 },
    minas:      { nombre: 'Minas',      familia: 'explosiva', dano: 40, cada: 1.7,              precio: 22, texto: 'Las deja detrás de la nave', mina: true, explota: 90, color: 0xe6f07a },
    armadura:   { nombre: 'Armadura',   familia: 'blindaje',  choque: 45, defensa: 4, hp: 2,    precio: 20, texto: 'No dispara: protege' },
    escudo:     { nombre: 'Escudo',     familia: 'blindaje',  escudo: 14, hp: 1,                precio: 24, texto: 'Frena un golpe y se recarga' },
    // Invocadoras: dano y hp son los de cada nave que lanzan; maximo = cuántas puede tener a la vez (+1 por nivel)
    lanzadera:  { nombre: 'Lanzadera',  familia: 'invocacion', invoca: 'choque', dano: 24, hp: 4, cada: 2.2, maximo: 3, precio: 24, texto: 'Lanza drones que chocan' },
    escuadron:  { nombre: 'Escuadrón',  familia: 'invocacion', invoca: 'tiro', dano: 8, hp: 2, cada: 3.6, maximo: 2, dispara: 0.6, bala: 850, precio: 27, texto: 'Lanza cazas que disparan' }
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
    invocacion: { nombre: 'Invocación', da: { invDano: 0.25, invHp: 0.25 } }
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

  // ---------- NAVES ----------
  // da = con qué empieza. regla = su mecánica única (está programada en el juego; acá se ajustan sus números).
  // pide = qué lograr en una partida para abrirla. Al ganar con una nave se suma a la tienda el item con su misma clase.
  clases: [
    { id: 'explorador', nombre: 'Explorador', color: 0x5ee0ff, torretas: ['basica'], da: {}, regla: 'versatil', dano: 0.07, cadencia: 0.05,
      reglas: ['+7% de daño y +5% de velocidad de ataque por cada familia distinta que lleves', 'La primera renovación de cada tienda es gratis'] },
    { id: 'tortuga', nombre: 'Tortuga', color: 0x8fe06a, torretas: ['basica', 'armadura'], da: { hp: 5, defensa: 2, cadencia: -0.1 }, regla: 'caparazon', dano: 0.015, onda: 25, ondaDefensa: 8,
      reglas: ['Cada punto de defensa da +1,5% de daño', 'Al recibir un golpe suelta una onda que daña alrededor', 'No puede esquivar'], pide: { hp: 40 } },
    { id: 'centella', nombre: 'Centella', color: 0xffe066, torretas: ['dispersion'], da: { cadencia: 0.1, hp: -2 }, regla: 'calentando', sube: 0.025, tope: 0.7,
      reglas: ['Mientras no la golpean gana +2,5% de velocidad de ataque por segundo, hasta +70%', 'Un golpe la enfría por completo'], pide: { cadencia: 0.6 } },
    { id: 'canonera', nombre: 'Cañonera', color: 0xff9a5c, torretas: ['misil', 'minas'], da: { tamano: 0.2 }, regla: 'cadena', parte: 0.4, radio: 85,
      reglas: ['Los enemigos destruidos explotan y dañan a los de al lado', 'Explosiones 20% más grandes'], pide: { tamano: 0.6 } },
    { id: 'fantasma', nombre: 'Fantasma', color: 0xc9b8ff, torretas: ['laser'], da: { esquiva: 0.2, hp: -3 }, regla: 'espectral', dura: 2.5, tope: 0.75,
      reglas: ['Al esquivar un golpe hace daño doble por 2,5 segundos', 'Puede llegar a 75% de esquiva (las demás, 60%)', 'Los aumentos de HP le rinden la mitad'], pide: { esquiva: 0.25 } },
    { id: 'chatarrera', nombre: 'Chatarrera', color: 0xe0b07a, torretas: ['basica'], da: { cosecha: 8, iman: 0.5 }, regla: 'chatarra', cadaPiezas: 8, tope: 1, misilCada: 12, misil: 30,
      reglas: ['+1% de daño por cada 8 piezas que tengas guardadas, hasta +100%', 'Cada 12 piezas recogidas lanza un misil', 'Reciclar devuelve todo el precio'], pide: { juntadas: 900 } },
    { id: 'cazadora', nombre: 'Cazadora', color: 0xff7f93, torretas: ['centinela'], da: { critico: 0.12, hp: -2 }, regla: 'trofeos', dano: 0.12,
      reglas: ['Cada capitán o jefe vencido da +12% de daño para siempre', 'Capitanes y jefes sueltan dos cajas', 'Sus críticos ignoran la defensa'], pide: { dificultad: 1 } },
    { id: 'arsenal', nombre: 'Arsenal', color: 0xf2f5ff, torretas: ['electrica', 'laser'], da: { dano: -0.2 }, regla: 'seis', precioItems: 1.25,
      reglas: ['Lleva 6 torretas en vez de 4', 'Los items le cuestan 25% más'], pide: { dificultad: 2 } },
    { id: 'nodriza', nombre: 'Nodriza', color: 0x5affd0, torretas: ['lanzadera', 'escuadron'], da: { invDano: 0.25, invHp: 0.25, invMax: 1 }, regla: 'madre', otras: 0.6,
      reglas: ['Sus invocaciones tienen +25% de daño y HP, y puede tener una más por torreta', 'Las torretas que no invocan hacen 40% menos de daño'], pide: { invocaciones: 8 } }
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
    suerte:   { nombre: 'Fortuna',      icono: 'amuleto',  valor: [0.1, 0.18, 0.26, 0.36] },
    iman:     { nombre: 'Imán',         icono: 'iman',     valor: [0.25, 0.4, 0.55, 0.75] },
    cosecha:  { nombre: 'Recolección',  icono: 'taller',   valor: [3, 5, 8, 12] },
    invDanoFijo: { nombre: 'Ojivas',    icono: 'ojiva',    valor: [2, 3, 5, 7], siInvoca: true },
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
    { id: 'ojiva',     nombre: 'Ojivas de dron',      rareza: 1, precio: 15, da: { invDanoFijo: 3 } },
    { id: 'propulsor', nombre: 'Propulsor auxiliar',  rareza: 1, precio: 12, da: { velocidad: 0.1 } },
    { id: 'soldador',  nombre: 'Soldador de chatarra', rareza: 1, precio: 15, da: {}, efecto: 'curaPieza', texto: '6% de curar 1 HP al recoger una pieza' },
    { id: 'pulso',     nombre: 'Pulso defensivo',     rareza: 1, precio: 16, da: {}, efecto: 'pulso', texto: 'Al recibir un golpe, explota alrededor' },
    { id: 'aleron',    nombre: 'Alerón ágil',         rareza: 2, precio: 25, da: { esquiva: 0.08, velocidad: 0.05 } },
    { id: 'nucleo',    nombre: 'Núcleo inestable',    rareza: 2, precio: 23, da: { dano: 0.22, hp: -2 } },
    { id: 'bobina',    nombre: 'Bobina parásita',     rareza: 2, precio: 26, da: { robo: 0.03 } },
    { id: 'cupon',     nombre: 'Contrabandista',      rareza: 2, precio: 24, da: { descuento: 0.1 } },
    { id: 'amuleto',   nombre: 'Amuleto oxidado',     rareza: 2, precio: 22, da: { suerte: 0.3 } },
    { id: 'puas',      nombre: 'Púas de casco',       rareza: 2, precio: 24, da: { choque: 30, defensa: 1 } },
    { id: 'turbina',   nombre: 'Turbina doble',       rareza: 2, precio: 26, da: { cadencia: 0.2, defensa: -1 } },
    { id: 'postquemador', nombre: 'Postquemador',     rareza: 2, precio: 23, da: { velocidad: 0.22, defensa: -1 } },
    { id: 'trofeo',    nombre: 'Cazajefes',           rareza: 2, precio: 24, da: { danoJefe: 0.25 } },
    { id: 'detonador', nombre: 'Detonador remoto',    rareza: 2, precio: 25, da: {}, efecto: 'detonador', texto: 'Tus naves invocadas explotan al caer' },
    { id: 'procesador', nombre: 'Procesador de tiro', rareza: 2, precio: 24, da: { invCadencia: 0.22 } },
    { id: 'banco',     nombre: 'Banco orbital',       rareza: 2, precio: 24, da: {}, efecto: 'banco', texto: 'Al terminar la oleada ganás 10% de tus piezas (hasta 20)' },
    { id: 'tesla',     nombre: 'Bobina de Tesla',     rareza: 2, precio: 26, da: {}, efecto: 'tesla', texto: 'Cada 10 destruidos, rayos sobre 5 enemigos' },
    { id: 'criogeno',  nombre: 'Criogenizador',       rareza: 2, precio: 25, da: {}, efecto: 'hielo', texto: '25% de congelar: el enemigo va a mitad de velocidad' },
    { id: 'napalm',    nombre: 'Combustible vivo',    rareza: 2, precio: 26, da: {}, efecto: 'fuego', texto: '20% de prender fuego: quema por 3 segundos' },
    { id: 'furia',     nombre: 'Motor de furia',      rareza: 2, precio: 24, da: {}, efecto: 'furia', texto: 'Con menos de la mitad del HP, +40% de vel. de ataque' },
    { id: 'ancla',     nombre: 'Ancla gravitatoria',  rareza: 2, precio: 23, da: {}, efecto: 'ancla', texto: 'Quieta, la nave hace +35% de daño' },
    { id: 'goma',      nombre: 'Balas de goma',       rareza: 2, precio: 25, da: {}, efecto: 'rebote', texto: 'Las balas rebotan una vez en los bordes' },
    { id: 'baliza',    nombre: 'Baliza pirata',       rareza: 2, precio: 20, da: { suerte: 0.1 }, efecto: 'baliza', texto: 'Salen 20% más enemigos (y más piezas)' },
    { id: 'diamante',  nombre: 'Punta de diamante',   rareza: 3, precio: 42, da: { perfora: 1, dano: -0.05 } },
    { id: 'reactor',   nombre: 'Reactor auxiliar',    rareza: 3, precio: 46, da: { dano: 0.15, cadencia: 0.15 } },
    { id: 'coraza',    nombre: 'Coraza pesada',       rareza: 3, precio: 42, da: { hp: 6, defensa: 3, cadencia: -0.08 } },
    { id: 'halcon',    nombre: 'Ojo de halcón',       rareza: 3, precio: 44, da: { critico: 0.15, tamano: 0.12 } },
    { id: 'nanobots',  nombre: 'Nanobots',            rareza: 3, precio: 42, da: { regen: 0.15, hp: 2 } },
    { id: 'pista',     nombre: 'Pista doble',         rareza: 3, precio: 44, da: { invMax: 1 } },
    { id: 'cerebro',   nombre: 'Cerebro de colmena',  rareza: 3, precio: 45, da: { invDano: 0.35, invHp: 0.35, dano: -0.05 } },
    { id: 'avispero',  nombre: 'Avispero',            rareza: 3, precio: 44, da: { invCadencia: 0.3, invDanoFijo: 2 } },
    { id: 'curvatura', nombre: 'Motor de curvatura',  rareza: 3, precio: 42, da: { velocidad: 0.28, esquiva: 0.05 } },
    { id: 'capsula',   nombre: 'Cápsula de escape',   rareza: 3, precio: 50, da: {}, efecto: 'capsula', unico: true, texto: 'Una vez por partida, al caer volvés con medio HP' },
    { id: 'espejo',    nombre: 'Cañón espejo',        rareza: 3, precio: 46, da: {}, efecto: 'espejo', texto: '15% de que cada disparo salga doble' },
    { id: 'satelite',  nombre: 'Satélite de combate', rareza: 3, precio: 45, da: {}, efecto: 'satelite', texto: 'Gira alrededor y corta lo que toca' },
    { id: 'estrella',  nombre: 'Corazón de estrella', rareza: 4, precio: 75, da: { dano: 0.35, critico: 0.1, hp: -3 } },
    { id: 'fortaleza', nombre: 'Fortaleza',           rareza: 4, precio: 75, da: { hp: 10, defensa: 5 } },
    { id: 'fabrica',   nombre: 'Fábrica orbital',     rareza: 4, precio: 70, da: { cosecha: 25, suerte: 0.3 } },
    { id: 'contrato',  nombre: 'Contrato maldito',    rareza: 4, precio: 72, da: { dano: 0.6, cadencia: 0.2 }, efecto: 'maldito', texto: 'Cada golpe que recibís saca 1 más' },
    { id: 'agujero',   nombre: 'Agujero de bolsillo', rareza: 4, precio: 80, da: {}, efecto: 'agujero', texto: 'Cada 9 segundos abre un agujero negro que atrae y daña' },
    // Estos aparecen en la tienda recién después de ganar con su nave.
    { id: 'brujula',   nombre: 'Brújula estelar',     rareza: 2, precio: 24, clase: 'explorador', da: { suerte: 0.2, iman: 0.3, exp: 0.1 } },
    { id: 'caparazon', nombre: 'Caparazón',           rareza: 3, precio: 44, clase: 'tortuga',    da: { defensa: 7, cadencia: -0.05 } },
    { id: 'tambor',    nombre: 'Tambor giratorio',    rareza: 3, precio: 44, clase: 'centella',   da: { cadencia: 0.32, dano: -0.08 } },
    { id: 'polvora',   nombre: 'Pólvora densa',       rareza: 3, precio: 44, clase: 'canonera',   da: { tamano: 0.35, dano: 0.1 } },
    { id: 'capa',      nombre: 'Capa de humo',        rareza: 3, precio: 45, clase: 'fantasma',   da: { esquiva: 0.16, hp: -2 } },
    { id: 'alcancia',  nombre: 'Alcancía',            rareza: 2, precio: 26, clase: 'chatarrera', da: { cosecha: 14, descuento: 0.05 } },
    { id: 'colmillo',  nombre: 'Colmillo de capitán', rareza: 3, precio: 46, clase: 'cazadora',   da: { critico: 0.12, robo: 0.03 } },
    { id: 'matriz',    nombre: 'Matriz de combate',   rareza: 4, precio: 78, clase: 'arsenal',    da: { dano: 0.2, cadencia: 0.2, perfora: 1 } },
    { id: 'reina',     nombre: 'Baliza reina',        rareza: 4, precio: 78, clase: 'nodriza',    da: { invMax: 1, invDano: 0.4, invHp: 0.2 } }
  ],
  // Números de los efectos de items
  efectos: { pulso: 60, tesla: 45, fuego: 8, satelite: 26, agujero: 40, detonador: 0.8 },   // daño base (crece con tu bonus de daño y la oleada)

  // El color "peligro" es solo para balas y ataques enemigos.
  color: {
    fondo: 0x070a16, peligro: 0xff3d71, vida: 0xe0394f, expBarra: 0x5fd35a, panel: 0x26304f, panelOscuro: 0x161d36, principal: 0x1fa2d6,
    bueno: '#8df07a', malo: '#ff8b7d', texto: '#f2f6ff', suave: '#a9b7da', oro: '#ffd84a'
  }
};
