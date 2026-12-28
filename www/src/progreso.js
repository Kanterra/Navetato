// Lo que se conserva entre partidas: naves, dificultades e items abiertos, récords y opciones. Se guarda en este navegador.
window.Progreso = {
  clases: ['explorador'],
  superada: 0,          // cuántas dificultades se superaron, en orden
  victorias: {},        // clase → dificultad más alta ganada (1, 2 o 3)
  cuentas: {},          // lo que se cuenta sumando todas las partidas: banqueros, emboscadas, sombras y furiosos vencidos
  ultima: null,         // última nave que pasó la oleada 20, con sus torretas y mejoras
  marcas: {},           // mejor valor logrado de cada dato que pide una nave
  records: {},          // clase → oleada más alta en modo infinito
  clase: 'explorador', dificultad: 0, infinito: false,   // última elección
  musica: 6, efectos: 5, disparos: 3,                    // volumen, de 0 a 10
  calidad: 'alta', idioma: 'en',
  CLAVES: ['clases', 'superada', 'victorias', 'marcas', 'cuentas', 'ultima', 'records', 'clase', 'dificultad', 'infinito', 'musica', 'efectos', 'disparos', 'calidad', 'idioma'],

  cargar() {
    try {
      const d = JSON.parse(localStorage.getItem('navetato') || '{}');
      if (d.efectos !== undefined && d.disparos === undefined) d.efectos = Math.min(5, d.efectos);   // partidas guardadas antes de separar los disparos
      for (const k of this.CLAVES) if (d[k] !== undefined) this[k] = d[k];
    } catch (e) { /* sin guardado: se juega igual */ }
    if (!this.claseAbierta(this.clase)) this.clase = 'explorador';
    if (!this.dificultadAbierta(this.dificultad)) this.dificultad = 0;
  },
  ensayo: false,        // durante la carga se prueba una pelea sin guardar nada
  guardar() {
    if (this.ensayo) return;
    try { const d = {}; for (const k of this.CLAVES) d[k] = this[k]; localStorage.setItem('navetato', JSON.stringify(d)); } catch (e) { /* el navegador no deja guardar */ }
  },

  // ---- Partida en curso ----
  guardarPartida(p, donde, extra) { if (this.ensayo) return; try { localStorage.setItem('navetato_partida', JSON.stringify(p.exportar(donde, extra))); } catch (e) { /* el navegador no deja guardar */ } },
  // Al caer se borra la partida; si revive, vuelve la guardada de esa oleada, ya sin otra oportunidad de revivir.
  sacarPartida() { let d = null; try { d = localStorage.getItem('navetato_partida'); } catch (e) { /* sin guardado */ } this.borrarPartida(); return d; },
  devolverPartida(d) { try { if (d) localStorage.setItem('navetato_partida', JSON.stringify({ ...JSON.parse(d), revivida: true })); } catch (e) { /* sin guardado */ } },
  borrarPartida() { try { localStorage.removeItem('navetato_partida'); } catch (e) { /* nada que borrar */ } },
  leerPartida() {   // datos guardados, o null si no hay o no sirven
    try { const d = JSON.parse(localStorage.getItem('navetato_partida')); if (!d || !(d.version <= 2)) return null; Partida.importar(d); return d; } catch (e) { return null; }
  },

  claseAbierta(id) { return CFG.desbloquearTodo || this.clases.includes(id); },
  dificultadAbierta(i) { return CFG.desbloquearTodo || i <= this.superada; },
  itemAbierto(i) { return !i.clase || CFG.desbloquearTodo || !!this.victorias[i.clase]; },

  CUENTAS: ['banqueros', 'emboscadas', 'sombras', 'furiosos'],
  ENTEROS: ['hp', 'defensa', 'juntadas', 'invocaciones', 'bajas', 'nivel', 'items', 'oleada', 'suerte', 'sinGolpes', 'velocidad', 'regen', 'jefes', 'nivelTorreta', 'naves'],
  contar(dato) { if (!this.ensayo) this.cuentas[dato] = (this.cuentas[dato] || 0) + 1; },
  recordar(p) {
    if (this.ensayo) return;
    const t = p.total, ef = {}; for (const k of ['rebote', 'espejo', 'hielo', 'satelite']) if (p.tiene(k)) ef[k] = p.tiene(k);
    this.ultima = { clase: p.clase.id, torretas: p.torretas.map(x => x ? { tipo: x.tipo, nivel: x.nivel } : null), efectos: ef, defensa: p.defensa, esquiva: p.esquiva, critico: t.critico, ritmo: p.ritmo, poder: p.poder, velocidad: p.velocidad / CFG.nave.velocidad, tamano: p.tamano, regen: t.regen, robo: t.robo };
  },
  valor(p, dato) { if (this.CUENTAS.includes(dato)) return this.cuentas[dato] || 0; return { hp: p.hpMax, defensa: p.defensa, juntadas: p.juntadas, invocaciones: p.maxInvocadas, bajas: p.bajas, nivel: p.nivel, items: p.items.length, oleada: p.oleada, sinGolpes: p.sinGolpes,
    velocidad: Math.round(p.velocidad / CFG.nave.velocidad * 100), regen: Math.round(p.total.regen * 60), jefes: p.vencidos, nivelTorreta: Math.max(0, ...p.torretas.map(t => t ? t.nivel : 0)), naves: Object.keys(this.victorias).length }[dato] ?? p.total[dato]; },

  // Anota las mejores marcas y devuelve las naves que se acaban de abrir.
  revisar(p) {
    const nuevas = [];
    if (this.ensayo) return nuevas;
    for (const c of CFG.clases) {
      if (!c.pide || this.clases.includes(c.id)) continue;
      const dato = Object.keys(c.pide)[0];
      if (dato === 'dificultad') { if (this.superada >= c.pide.dificultad) nuevas.push(c); continue; }
      const v = this.valor(p, dato);
      if (v > (this.marcas[dato] || 0)) this.marcas[dato] = v;
      if (v >= c.pide[dato] - 1e-9) nuevas.push(c);
    }
    if (nuevas.length) { this.clases.push(...nuevas.map(c => c.id)); this.guardar(); }
    return nuevas;
  },

  // Al vencer al jefe de la oleada 20. Devuelve lo que se abrió: textos y naves.
  ganar(p) {
    const t = [], d = p.dificultad + 1, item = CFG.items.find(i => i.clase === p.clase.id);
    if (item && !this.victorias[p.clase.id]) t.push(T('Item nuevo en la tienda: {0}', item.nombre));
    this.victorias[p.clase.id] = Math.max(d, this.victorias[p.clase.id] || 0);
    if (d > this.superada) {
      this.superada = d;
      if (CFG.dificultades[d]) t.push(T('Dificultad nueva: {0}', CFG.dificultades[d].nombre));
    }
    t.push(...this.revisar(p));
    this.guardar();
    return t;
  },
  // Devuelve true si es récord.
  anotarInfinito(p) {
    if (!p.infinito || p.oleada <= (this.records[p.clase.id] || 0)) return false;
    this.records[p.clase.id] = p.oleada; return true;
  },

  comoSeAbre(c) {
    const k0 = Object.keys(c.pide)[0], n0 = c.pide[k0];
    if (this.CUENTAS.includes(k0)) return [T({ banqueros: 'Destruí {0} banqueros', emboscadas: 'Vencé {0} emboscadas', sombras: 'Vencé a la sombra de tu última nave', furiosos: 'Vencé a {0} capitanes o jefes en modo ataque' }[k0], n0), T('Llevás {0} de {1}, sumando todas tus partidas', this.cuentas[k0] || 0, n0)];
    const k = Object.keys(c.pide)[0], v = c.pide[k], q = x => Math.round(x * 100) + '%', m = this.marcas[k] || 0;
    if (k === 'dificultad') return [T('Superá la dificultad {0} con cualquier nave', CFG.dificultades[v - 1].nombre), ''];
    const nombre = { hp: T('Llegá a {0} de HP máximo en una partida', v), defensa: T('Llegá a {0} de defensa en una partida', v), cadencia: T('Llegá a +{0} de velocidad de ataque en una partida', q(v)), tamano: T('Llegá a +{0} de tamaño de ataque en una partida', q(v)),
      dano: T('Llegá a +{0} de daño en una partida', q(v)), critico: T('Llegá a {0} de crítico en una partida', q(v)), esquiva: T('Llegá a {0} de esquiva en una partida', q(v)), juntadas: T('Juntá {0} piezas en una partida', v), invocaciones: T('Tené {0} naves invocadas a la vez en una partida', v),
      bajas: T('Destruí {0} enemigos en una partida', v), nivel: T('Llegá al nivel {0} en una partida', v), items: T('Juntá {0} items en una partida', v), oleada: T('Llegá a la oleada {0}', v), suerte: T('Llegá a {0} de suerte en una partida', v), sinGolpes: T('Superá {0} oleadas sin recibir daño en una partida', v),
      velocidad: T('Llegá a {0} de velocidad de movimiento en una partida', v), regen: T('Llegá a recuperar {0} HP por minuto en una partida', v), jefes: T('Vencé a {0} capitanes o jefes en una partida', v), nivelTorreta: T('Subí una torreta a nivel {0}', v), naves: T('Ganá la campaña con {0} naves distintas', v) }[k];
    const num = this.ENTEROS.includes(k);
    return [nombre, T('Tu mejor marca: {0}', num ? Math.floor(m) : q(m))];
  }
};
Progreso.cargar();
