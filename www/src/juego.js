class Juego extends Phaser.Scene {
  constructor() { super('Juego'); }

  // d.guardada = datos de una partida para retomar
  create(d) {
    d = d || {};
    const g = d.guardada;
    if (g) d = { clase: g.clase, dificultad: g.dificultad, infinito: g.infinito };
    this.eleccion = { clase: d.clase || Progreso.clase, dificultad: d.dificultad ?? Progreso.dificultad, infinito: d.infinito ?? Progreso.infinito };
    // La pelea se ve más de cerca que los menús: el mundo mide CFG.mundo de ancho. El tablero (hud) sigue midiendo 720.
    Pantalla.poner(this); this.k = CFG.mundo / Pantalla.W;
    this.W = CFG.mundo; this.H = Math.round(Pantalla.H * this.k); this.cameras.main.setZoom(Pantalla.R / this.k);
    const { W, H } = this;
    this.p = g ? Partida.importar(g) : new Partida(this.eleccion.clase, this.eleccion.dificultad, this.eleccion.infinito);
    this.novedades = []; this.vencido = null; this.zona = null; this.lentos = 0;
    this.libres = {};   // imágenes que se reutilizan, para no trabar celulares modestos
    this.noche = null; this.oscuro = 0; this.meteoros = []; this.carga = null; this.reloj = {};
    for (const l of ['balas', 'balasEnemigas', 'enemigos', 'piezas', 'rayosActivos', 'numeros', 'minas', 'minasEnemigas', 'cofres', 'chispazos', 'regresos', 'aliados', 'pendientes', 'agujeros', 'llegadas', 'zonas', 'rastro']) this[l] = [];

    this.crearFondo();
    this.avisos = this.add.graphics().setDepth(1);
    this.trazos = this.add.graphics().setDepth(11).setBlendMode(Phaser.BlendModes.ADD);
    this.barras = this.add.graphics().setDepth(12);
    this.hud = this.add.container(0, 0).setScale(this.k).setDepth(21);
    this.crearParticulas();

    this.halo = Arte.imagen(this, 0, 0, 'brillo').setDepth(4).setBlendMode(1).setTint(this.p.clase.color);
    // Cada motor: llama del color de la nave y, encima, el centro blanco
    this.fuegos = [-7, 7, -7, 7].map((x, i) => Arte.imagen(this, 0, 0, 'fuego').setDepth(4).setBlendMode(1).setOrigin(0.06, 0.5).setRotation(Math.PI / 2).setTint(i < 2 ? this.p.clase.color : 0xffffff).setData({ x, z: i < 2 ? 1 : 0.5 }));
    this.nave = Arte.imagen(this, W / 2, H - 260, 'nave_' + this.p.clase.id).setDepth(5);
    this.sombra = this.p.regla === 'sombra' ? Arte.imagen(this, W / 2, H - 260, 'nave_sombra').setDepth(3).setTint(0x8fa8ff).setAlpha(0.35) : null;
    this.armas = this.p.lugares.map(l => Arte.imagen(this, 0, 0, 't_basica', 0.5).setDepth(6).setRotation((l.angulo - 90) * Math.PI / 180));
    this.grande = this.p.clase.grande || 1;     // la Titán es más grande: el dibujo, los lugares de las torretas y la zona que recibe daño
    this.burbuja = Arte.imagen(this, 0, 0, 'onda', 0.34).setDepth(7).setBlendMode(1).setTint(0x6fc8ff).setVisible(false);
    this.destino = { x: this.nave.x, y: this.nave.y }; this.vel = 0; this.inclina = 0;
    this.cuadroNave = -1; this.caida = false; this.invulnerable = 0; this.pausado = false; this.dedo = null;
    this.calor = 0; this.doble = 0; this.quieta = 0; this.cuentaTesla = 0; this.cuentaMisil = 0; this.relojAgujero = 5;
    this.satelites = []; this.modulos = []; this.giroSat = 0; this.impetu = 0; this.pulsos = 0; this.relojPulso = 0; this.cabezas = []; this.cuellos = [];

    this.crearControles();
    this.crearInterfaz();
    if (g && g.donde === 'tienda') { this.estado = 'tienda'; this.vestirNave(); this.cambiarZona(this.p.oleada); this.refrescar(); this.irATienda(g.extra); }
    else this.empezarOleada();
    this.cameras.main.fadeIn(300, 7, 10, 22);
  }

  // ---------- Oleadas ----------
  empezarOleada() {
    const p = this.p, cara = p.tirarDado();
    Progreso.guardarPartida(p, 'pelea');       // si salís en medio de la oleada, volvés a su comienzo
    const o = this.ola = Oleadas.crear(p);
    this.estado = 'pelea';           // pelea → cierre → tienda → pelea … ; botin y fin al vencer al jefe
    this.queda = o.dura; this.pasado = 0; this.extra = 0; this.proximo = o.final ? 4.5 : 0.8;
    this.recargas = p.lugares.map((_, i) => 0.2 + i * 0.1); this.escudos = p.lugares.map(() => 0);
    this.dedo = null; this.quieta = 0; this.golpeado = false; this.cristal = p.regla === 'cristal'; this.lento = 0; this.relojRayos = 2; this.lluvia = 0; this.oculta = 0; this.ira = 0; this.limpiarSucesos(); this.relojPropio = 5; this.helada = 0; this.rastro.length = 0; this.ubicarNave();
    p.hp = p.hpMax; p.curando = 0; this.refrescar();     // cada oleada empieza con todo el HP, la nave y sus drones
    this.vestirNave(); this.repararAliados(); this.cambiarZona(o.n);
    this.tOleada.setText(T('Oleada {0}', o.n) + (p.infinito ? ' ∞' : ''));
    Sonido.atenuar(false); Sonido.musica(o.final ? 'jefe' : o.n > 10 ? 'pelea2' : 'pelea');
    if (o.final) this.llegaGrande(o.jefe, 'jefes', 1); else this.cartel(T('Oleada {0}', o.n), null, o.capitan || o.mini ? T('Viene un {0}', [o.mini && T('mini jefe'), o.capitan && T('capitán')].filter(x => x).join(T(' y un '))) : '');
    if (cara) { this.cartel(T('Oleada {0}', o.n), null, T('Dado: {0} · {1} de daño', cara, (p.dado > 0 ? '+' : '−') + Math.round(Math.abs(p.dado) * 100) + '%')); Sonido.tocar('dado'); }
    this.refrescar();
  }

  ubicarNave() {   // cada oleada arranca en el centro, abajo, con los drones alrededor
    const x = this.W / 2, y = this.H - 260;
    this.nave.setPosition(x, y); this.destino.x = x; this.destino.y = y; this.inclina = 0;
    for (const a of this.aliados) { const q = Math.random() * 6.28; a.x = x + Math.cos(q) * 70; a.y = y + Math.sin(q) * 50; a.vx = a.vy = 0; }
  }

  // Un capitán o jefe se anuncia con sus ataques y recién después aparece.
  llegaGrande(id, grupo, escala) {
    const c = CFG[grupo][id];
    this.llegadas.push({ id, grupo, escala, c, t: CFG.llegada.dura, golpe: 0.9, n: 0 });
    this.cartel(c.nombre, '#ff8fab', grupo === 'capitanes' ? 'Capitán' : grupo === 'sombras' ? '' : escala < 1 ? 'Mini jefe' : 'Jefe final');
    Sonido.tocar('alarma'); Sonido.musica('jefe'); this.temblar(0.004, 500);
  }
  // Emboscada: el capitán sube por el costado más lejano a la nave y con él llegan refuerzos por la espalda.
  emboscar(id) {
    const c = CFG.emboscadores[id], q = CFG.oleadas.emboscada, W = this.W, x = this.nave.x < W / 2 ? W - 100 : 100;
    this.llegadas.push({ id, grupo: 'emboscadores', escala: 1, c, t: q.dura, golpe: 0.9, n: 0, x });
    this.cartel('¡Emboscada!', '#ff5a6a', c.nombre); Sonido.tocar('alarma'); Sonido.musica('jefe'); this.temblar(0.006, 600);
    const suben = this.ola.tipos.filter(t => ['perseguidor', 'embestidor', 'blindado', 'divisor'].includes(t)), n = Math.min(10, q.refuerzos + Math.floor(this.p.oleada / 4) * q.crece), xs = [];
    for (let i = 0; i < n; i++) {
      let tipo = Phaser.Utils.Array.GetRandom(suben), px, k = 0;
      if (tipo === 'embestidor' && this.regresos.filter(r => r.tipo === tipo).length > 1) tipo = 'perseguidor';
      do px = Phaser.Math.Between(40, W - 40); while ((Math.abs(px - x) < 90 || xs.slice(-3).some(o => Math.abs(o - px) < 80)) && ++k < 30);
      xs.push(px); this.regresos.push({ tipo, x: px, queda: 2 + i * 0.5 });
    }
  }
  // ---------- Sucesos ----------
  llamarBanquero() {      // entra por un costado, arriba, y no ataca
    const izq = this.nave.x > this.W / 2, e = this.crearEnemigo('banquero', izq ? -50 : this.W + 50, 250, 'banqueros');
    e.queda = CFG.sucesos.banquero.queda; e.susto = 0;
    this.cartel('¡Banquero!', '#ffd84a', 'Destruilo antes de que escape'); Sonido.tocar('caja');
  }
  empezarLluvia() { const q = CFG.sucesos.lluvia; this.lluvia = q.dura; this.gotas = 0; this.cartel('¡Lluvia de piezas!', '#ffd84a', 'Juntá todas las que puedas'); Sonido.tocar('caja'); }
  llover(s) {
    const q = CFG.sucesos.lluvia; this.lluvia -= s; this.gotas += (q.piezas + q.crece * Math.min(this.p.oleada, 30)) / q.dura * s;
    while (this.gotas >= 1) { this.gotas--; const m = this.sacar(Math.random() < 0.5 ? 'pieza' : 'pieza2', Phaser.Math.Between(26, this.W - 26), -20, 2); m.vel = 0; m.cae = q.cae * Phaser.Math.FloatBetween(0.85, 1.2); m.rotation = Math.random() * 6; Arte.escalar(m, 0.95); this.piezas.push(m); }
  }
  // Tu última nave que pasó la oleada 20: mismas torretas y mejoras, con HP y daño de esta oleada.
  llamarSombra() {
    const u = Progreso.ultima, c = u && CFG.clases.find(k => k.id === u.clase), x = CFG.sombras.sombra;
    if (!c) return;
    Object.assign(x, { nombre: T('Sombra de {0}', T(c.nombre)), dibujo: 'nave_' + c.id, defensa: Phaser.Math.Clamp(Math.round(u.defensa * 0.6), 0, 12), velocidad: 270 * Phaser.Math.Clamp(u.velocidad, 0.8, 1.4) });
    this.llegaGrande('sombra', 'sombras', 1);
    this.cartel('¡Una sombra!', '#c07aff', x.nombre);
  }
  vestirSombra(e) {
    const u = Progreso.ultima, c = CFG.clases.find(k => k.id === u.clase), z = e.cfg.zoom, lim = Phaser.Math.Clamp;
    e.oscura = true; e.lugares = Partida.lugaresDe(c);
    e.partes = e.lugares.map((l, i) => { const t = u.torretas[i]; if (!t || !CFG.torretas[t.tipo]) return null; const m = this.sacar('t_' + t.tipo, e.x, e.y, 7); Arte.escalar(m, (c.regla === 'duelo' ? 0.65 : 0.5) * z); m.arma = t; m.recarga = 1 + i * 0.35; return m; });
    e.con = { ...u.efectos, esquiva: Math.min(0.35, u.esquiva), critico: Math.min(0.3, u.critico), ritmo: lim(u.ritmo, 0.7, 1.7), tamano: lim(u.tamano, 0.8, 1.5), regen: Math.min(0.006, u.regen * 0.01), robo: Math.min(0.04, u.robo * 0.3) };
    e.dano *= lim(0.9 + (u.poder - 1) * 0.12, 0.8, 1.4); e.escudo = u.torretas.some(t => t && t.tipo === 'escudo') ? 0.1 : -1; e.vuelta = 0; e.cura = 0;
  }
  moverEmboscada(l, s) {      // devuelve true cuando ya puede entrar
    const W = this.W, H = this.H, g = this.avisos, rojo = CFG.color.peligro, r = l.c.radio, late = 0.55 + 0.45 * Math.abs(Math.sin(l.t * 9)), dano = l.c.dano * this.ola.dano / l.c.dano;
    for (let k = 0; k < 4; k++) g.fillStyle(rojo, 0.06).fillRect(l.x - r, H * k * 0.2, r * 2, H * (1 - k * 0.2));
    g.fillStyle(rojo, late).fillRect(l.x - r, 0, 3, H).fillRect(l.x + r - 3, 0, 3, H);
    for (let k = 0; k < 3; k++) { const y = H - 40 - k * 58; g.fillStyle(0x05070f, 0.7).fillTriangle(l.x - 46, y, l.x + 46, y, l.x, y - 50).fillStyle(rojo, late * (1 - k * 0.25)).fillTriangle(l.x - 38, y - 5, l.x + 38, y - 5, l.x, y - 44); }
    if (l.golpe <= 0 && l.t > 0.5) {
      const facil = this.p.oleada < 6; l.golpe = facil ? 1.5 : 1.1;
      if (l.n++ % 2) this.rayo(this.nave.x, 2 * dano);
      else { const n = 9, hueco = Phaser.Math.Between(0, n - 4); for (let q = 0; q < n; q++) if (q < hueco || q > hueco + 3) this.balaEnemiga((q + 0.5) * W / n, H + 20, -Math.PI / 2, 210, dano); }      // cortina desde abajo, lenta y con un hueco grande
    }
    return l.t <= 0;
  }
  moverLlegadas(s) {
    for (let i = this.llegadas.length - 1; i >= 0; i--) {
      const l = this.llegadas[i], dano = l.c.dano * this.ola.dano, bala = l.c.bala || 280, W = this.W;
      l.t -= s; l.golpe -= s;
      if (l.x) {
        if (this.moverEmboscada(l, s)) { this.llegadas.splice(i, 1); this.crearEnemigo(l.id, l.x, this.H + 90, l.grupo, 1).llegando = true; Sonido.tocar('alarma', 0.8, 0.7); this.temblar(0.006, 350); }
        continue;
      }
      if (l.golpe <= 0 && l.t > 0.3) {
        const facil = this.p.oleada < 6;      // los primeros avisan más suave
        l.golpe = CFG.llegada.cada * (facil ? 1.4 : 1); const k = l.n++ % 3;
        if (k === 0) for (const x of this.columnas(l.grupo === 'jefes' && l.escala === 1 ? 3 : facil ? 1 : 2)) this.rayo(x, 2 * dano / l.c.dano);      // rayos: uno sobre la nave y el resto al azar
        else if (k === 1) { const n = 9, hueco = Phaser.Math.Between(0, n - 3); for (let q = 0; q < n; q++) if (q < hueco || q > hueco + 2) this.balaEnemiga((q + 0.5) * W / n, -20, Math.PI / 2, bala * 0.95, dano / l.c.dano); }      // cortina con un hueco
        else for (let q = 0; q < 5; q++) { const x = (q + 0.5) * W / 5; this.balaEnemiga(x, -20, Math.atan2(this.nave.y + 20, this.nave.x - x), bala, dano / l.c.dano); }      // ráfaga hacia la nave
      }
      if (l.t > 0) continue;
      this.llegadas.splice(i, 1);
      const m = l.c.radio * l.escala + 50, e = this.crearEnemigo(l.id, Phaser.Math.Between(m, W - m), -150 * l.escala, l.grupo, l.escala);
      e.llegando = true; if (l.grupo === 'sombras') this.vestirSombra(e); Sonido.tocar('alarma', 0.8, 0.7); this.temblar(0.006, 350);
    }
  }
  columnas(n) {      // lugares para n rayos, sin encimarse. El primero cae sobre la nave
    const an = CFG.rayoJefe.ancho, xs = [this.nave.x];
    for (let k = 0; xs.length < n && k < 60; k++) { const x = Phaser.Math.Between(an / 2, this.W - an / 2); if (xs.every(o => Math.abs(o - x) > an * 1.05)) xs.push(x); }
    return xs;
  }

  cerrarOleada() {   // desaparecen los enemigos y quedan unos segundos para juntar piezas
    if (!this.golpeado) this.p.sinGolpes++;
    this.estado = 'cierre'; this.queda = 2.8;
    this.limpiarCampo();
    this.cartel('¡Oleada superada!', '#8df07a'); Sonido.tocar('oleada'); Sonido.musica(this.p.oleada > 10 ? 'pelea2' : 'pelea');
  }
  // Con quedanAtaques, lo que ya estaba disparado sigue su camino.
  limpiarCampo(quedanAtaques) {
    this.limpiarSucesos();
    for (const e of this.enemigos) if (!e.muerto) { this.explosion(e.x, e.y, e.radio * 1.2); e.muerto = true; }
    this.compactar();
    if (quedanAtaques) { for (const b of this.balasEnemigas) b.de = null; this.regresos.length = this.llegadas.length = 0; return; }
    for (const l of [this.balasEnemigas, this.minasEnemigas, this.minas]) while (l.length) this.guardar(l, 0);
    for (const l of [this.rayosActivos, this.regresos, this.pendientes, this.agujeros, this.llegadas, this.zonas]) l.length = 0;
  }

  abrirTienda() {
    const p = this.p;
    this.estado = 'tienda'; this.dedo = null;
    while (this.piezas.length) this.guardar(this.piezas, 0);
    while (this.balas.length) this.guardar(this.balas, 0);
    const extra = Math.max(0, p.total.cosecha) + (p.regla === 'boveda' ? Math.min(p.clase.tope, Math.floor(p.piezas * p.clase.interes)) : 0) + (p.tiene('banco') ? Math.min(20, Math.floor(p.piezas * 0.1)) * p.tiene('banco') : 0);
    p.piezas += extra; p.juntadas += extra; p.recalcularPiezas();
    if (p.regla === 'ingeniera' && p.oleada % p.clase.cada === 0) p.cofres.push(0);
    while (this.cofres.length) { p.cofres.push(this.cofres[0].nivel); this.guardar(this.cofres, 0); }   // la caja que quedó sin agarrar no se pierde
    Progreso.anotarInfinito(p); Progreso.guardar();
    p.hp = p.hpMax;
    p.abrirTienda();
    this.irATienda();
  }
  irATienda(extra) { this.scene.pause(); this.scene.launch('Tienda', { juego: this, extra }); }
  siguienteOleada() { this.p.oleada++; this.scene.resume(); this.empezarOleada(); }

  vestirNave() {
    const p = this.p;
    p.torretas.forEach((t, i) => { this.armas[i].setVisible(!!t); if (t) Arte.cambiar(this.armas[i], 't_' + t.tipo, (0.48 + t.nivel * 0.03) * (this.grande > 1 ? 1.2 : p.regla === 'duelo' ? 1.3 : 1)); });
    for (const o of this.modulos) o.destroy();
    this.modulos = Arte.modulos(this, this.nave.x, this.nave.y, p.modulos(), this.grande); for (const o of this.modulos) o.setDepth(5.5);
    while (this.cabezas.length > p.cabezas) this.guardarImagen(this.cabezas.pop().img);
    while (this.cabezas.length < p.cabezas) this.cabezas.push({ x: this.nave.x, y: this.nave.y, vx: 0, vy: 0, reloj: Math.random() * 0.5, fase: Math.random() * 6, img: this.sacar('cabeza', this.nave.x, this.nave.y, 7) });
    while (this.satelites.length > p.tiene('satelite')) this.satelites.pop().destroy();
    while (this.satelites.length < p.tiene('satelite')) this.satelites.push(Arte.imagen(this, 0, 0, 'satelite').setDepth(7));
  }

  // ---------- Controles ----------
  crearControles() {
    this.teclas = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    this.input.keyboard.on('keydown-ESC', () => this.pausar());
    this.input.keyboard.on('keydown-P', () => this.pausar());

    this.input.on('pointerdown', (p, encima) => {
      if (this.pausado || this.estado === 'fin' || encima.length || this.dedo) return;
      this.dedo = { id: p.id, x: p.worldX, y: p.worldY };
    });
    this.input.on('pointermove', p => {
      const d = this.dedo;
      if (!d || p.id !== d.id || this.pausado) return;
      if (!p.isDown) { this.dedo = null; return; }
      this.irA(this.destino.x + (p.worldX - d.x) * CFG.nave.arrastre, this.destino.y + (p.worldY - d.y) * CFG.nave.arrastre);
      d.x = p.worldX; d.y = p.worldY;
    });
    const soltar = p => { if (this.dedo && p.id === this.dedo.id) this.dedo = null; };
    this.input.on('pointerup', soltar).on('pointerupoutside', soltar);

    // Se pausa al girar mal el celular o al salir de la app.
    const revisar = () => { if (Pantalla.revisarGiro()) this.pausar(true); };
    const oculto = () => { if (document.hidden) this.pausar(true); };
    revisar();
    window.addEventListener('resize', revisar);
    document.addEventListener('visibilitychange', oculto);
    this.events.once('shutdown', () => { window.removeEventListener('resize', revisar); document.removeEventListener('visibilitychange', oculto); });
  }
  irA(x, y) {
    this.destino.x = Phaser.Math.Clamp(x, 34, this.W - 34);
    this.destino.y = Phaser.Math.Clamp(y, 34, this.H - 50);
  }

  moverNave(s) {
    const k = this.teclas, n = this.nave, d = this.destino, p = this.p, tope = p.velocidad * (this.helada > 0 ? 0.5 : 1);
    const dx = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown), dy = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
    if (dx || dy) { const v = tope * 0.77 * s / Math.hypot(dx, dy); this.irA(n.x + dx * v, n.y + dy * v); }
    const fx = d.x - n.x, fy = d.y - n.y, parte = Math.min(1, tope * s / (Math.hypot(fx, fy) || 1));
    n.x += fx * parte; n.y += fy * parte;
    const vx = fx * parte / s, ligero = Math.min(1, Math.hypot(fx, fy) * parte / s / 240); this.quieta = Math.hypot(fx, fy) * parte < 0.6 ? this.quieta + s : 0;
    this.impetu += (ligero - this.impetu) * Math.min(1, s * (ligero > this.impetu ? 6 : 1.5));      // qué tanto se viene moviendo, de 0 a 1
    this.inclina += (Phaser.Math.Clamp(vx / 900, -1, 1) - this.inclina) * Math.min(1, 10 * s);
    this.invulnerable -= s; this.helada -= s;
    if (this.helada > 0) n.setTint(0x8fd8ff); else n.clearTint();
    n.alpha = this.oculta > 0 ? 0.32 : this.invulnerable > 0 ? (Math.floor(this.invulnerable * 14) % 2 ? 0.35 : 0.9) : 1;
    const m = this.grande, cubre = this.ladear(m);
    for (const f of this.fuegos) { f.setPosition(n.x + f.getData('x') * m, n.y + 21 * m).setAlpha(n.alpha); const z = f.getData('z') * m; f.setScale((0.4 + Math.random() * 0.12 + Phaser.Math.Clamp(-fy * parte / s / 1800, -0.12, 0.35)) * z, 0.42 * z); }
    this.halo.setPosition(n.x, n.y + 6).setScale((1.05 + Math.sin(this.time.now / 180) * 0.05) * m).setAlpha(this.doble > 0 ? 0.85 : 0.3 + (p.regla === 'cometa' ? this.impetu : this.calor) * 0.5);
    if (p.regla === 'cometa' && this.impetu > 0.3) this.estela(n.x, n.y + 24, p.clase.color, 0.6 + this.impetu);
    p.lugares.forEach((l, i) => { const a = this.armas[i]; a.x = n.x + cubre(l.x); a.y = n.y + l.y * m; a.alpha = n.alpha; });
    for (const o of this.modulos) { o.x = n.x + cubre(o.dx); o.y = n.y + o.dy * m; o.scaleX = o.ancho * Math.cos(this.inclina * 0.5); o.alpha = n.alpha; }
    if (this.sombra) {      // Sombra: queda donde estaba la nave hace un rato
      this.rastro.push({ x: n.x, y: n.y, t: p.tiempo }); while (this.rastro.length > 1 && p.tiempo - this.rastro[0].t > p.clase.atraso) this.rastro.shift();
      this.sombra.setPosition(this.rastro[0].x, this.rastro[0].y);
    }
    if (this.ira > 0) this.halo.setTint(0xff2a3a).setAlpha(0.8); else if (p.regla === 'berserk') this.halo.setTint(p.clase.color);
    this.burbuja.setPosition(n.x, n.y).setScale(0.34 * m).setVisible(this.cristal || this.escudoListo() >= 0).setAlpha(0.55 + Math.sin(this.time.now / 200) * 0.2);
  }

  // Se inclina al ir de costado (cuadros dibujados en 3D). Devuelve dónde queda cada torreta, que va un poco más alta que el casco.
  ladear(m) {
    const n = this.nave, q = Math.abs(this.inclina), k = q < 0.17 ? 0 : q < 0.5 ? 1 : q < 0.83 ? 2 : 3, giro = this.inclina * 0.5, c = Math.cos(giro) * m, h = Math.sin(giro) * 8 * m;
    if (k !== this.cuadroNave) { this.cuadroNave = k; Arte.cambiar(n, 'nave_' + this.p.clase.id + (k ? '_' + k : ''), m); }
    n.flipX = k > 0 && this.inclina < 0;
    return x => x * c + h;
  }

  // ---------- Interfaz ----------
  crearInterfaz() {      // medidas del tablero: 720 de ancho
    const { W, H } = Pantalla, f = o => { this.hud.add(o); return o; };
    UI.barra(this, 16, 16, 280, 46, CFG.color.vida, this.hud, 'bHP'); UI.barra(this, 16, 68, 280, 32, CFG.color.expBarra, this.hud, 'bExp');
    this.tHP = f(texto(this, 156, 38, '', 29, '#ffffff', '800').setStroke('#0a0e1a', 6));
    this.tNivel = f(texto(this, 156, 83, '', 23, '#ffffff', '800').setStroke('#0a0e1a', 5));
    f(Arte.imagen(this, 40, 130, 'pieza', 1.15));
    this.tPiezas = f(titulo(this, 70, 131, '', 37, CFG.color.oro).setOrigin(0, 0.5));
    this.tOleada = f(texto(this, W / 2 + 34, 34, '', 30, '#dfe8ff', '800').setStroke('#0a0e1a', 6));
    this.tReloj = f(titulo(this, W / 2 + 34, 86, '', 62));
    f(UI.caja(this, W - 62, 62, 96, 96, { color: CFG.color.panel, alfa: 0.92, accion: () => this.pausar() }));
    for (const x of [W - 74, W - 50]) f(this.add.rectangle(x, 62, 11, 38, 0xffffff));
    this.tPendientes = f(texto(this, W - 18, 134, '', 28, '#8df07a', '800').setOrigin(1, 0.5).setStroke('#0a0e1a', 6));   // niveles e items por elegir al terminar la oleada
    this.barrasGrandes = f(this.add.graphics());
    this.tGrandes = [0, 1, 2].map(i => f(texto(this, W / 2, 166 + i * 62, '', 25, '#ffd0dc', '800').setStroke('#0a0e1a', 6)));
    this.tCartel = f(titulo(this, W / 2, H * 0.36, '', 66)).setAlpha(0);
    this.tCartel2 = f(texto(this, W / 2, H * 0.36 + 64, '', 33, '#ffd84a', '800').setStroke('#0a0e1a', 7)).setAlpha(0);

    const t = f(texto(this, W / 2, H - 150, Pantalla.tactil ? 'Deslizá el dedo para moverte' : 'WASD, flechas o arrastrá el mouse', 34, '#dfe8ff', '800').setStroke('#0a0e1a', 6));
    this.tweens.add({ targets: t, alpha: 0, delay: 3500, duration: 500 });
  }

  // Naves que se abren por lo logrado en la partida.
  revisarLogros() {
    for (const c of Progreso.revisar(this.p)) { this.novedades.push(c); this.cartel('¡Nave nueva!', '#ffd84a', c.nombre); Sonido.tocar('caja'); }
  }

  refrescar() {   // se llama solo cuando algo cambia
    this.revisarLogros();
    const p = this.p;
    this.bHP.poner(p.hp / p.hpMax); this.bExp.poner(p.exp / p.expSiguiente);
    this.tHP.setText(`${Math.max(0, p.hp)} / ${p.hpMax}`);
    this.tNivel.setText(T('NV. {0}', p.nivel));
    this.tPiezas.setText(String(p.piezas));
    this.tPendientes.setText([p.porElegir ? '▲ ' + p.porElegir : '', p.cofres.length ? T('Caja {0}', p.cofres.length) : ''].filter(x => x).join('   '));
  }

  // ---------- Cuadro a cuadro ----------
  update(t, ms) {
    if (this.pausado || this.estado === 'tienda') return;
    const s = Math.min(ms, 50) / 1000;
    this.moverFondo(s);
    if (this.estado === 'fin') { this.moverEfectos(s); this.moverNumeros(s); return; }
    this.vigilarFluidez(ms);
    const p = this.p;
    p.tiempo += s;
    if (p.regenerar(s)) this.curar();
    this.avisos.clear(); this.barras.clear();
    this.moverNave(s); this.moverCompania(s);
    if (this.estado === 'pelea') { this.reglas(s); this.disparar(s); this.aparecer(s); this.moverLlegadas(s); }
    this.moverEnemigos(s);
    this.moverSucesos(s); if (this.estado === 'fin') return;
    this.moverAliados(s);
    this.moverBalas(s);
    this.moverRayos(s);
    this.moverZonas(s);
    this.moverRegresos(s);
    this.moverMinas(s);
    this.moverCofres(s);
    this.moverPiezas(s);
    this.moverEspeciales(s);
    this.compactar();
    this.moverEfectos(s);
    this.moverNumeros(s);
    if (this.vencido) this.soltarBotinFinal();
    if (this.estado === 'fin') return;

    this.mostrarGrandes();
    // Si un capitán o jefe usó el blindaje, la oleada espera un poco para que se lo pueda vencer.
    const espera = this.estado === 'pelea' && this.queda - s <= 0 && this.extra < CFG.blindaje.extra && this.enemigos.some(e => e.blindo === true && !e.muerto);
    if (espera) this.extra += s; else if (this.estado === 'cierre' || (this.estado === 'pelea' && !this.ola.final)) this.queda -= s;
    const reloj = this.estado !== 'pelea' || this.ola.final ? '' : espera ? '+' + Math.ceil(CFG.blindaje.extra - this.extra) : String(Math.max(0, Math.ceil(this.queda)));
    if (this.tReloj.text !== reloj) { this.tReloj.setText(reloj).setColor(this.queda < 6 ? '#ffd84a' : '#ffffff'); }
    if (this.queda <= 0 && !this.ola.final) { if (this.estado === 'cierre') this.abrirTienda(); else this.cerrarOleada(); }
    else if (this.estado === 'cierre' && this.queda <= 0) this.abrirTienda();
  }

  mostrarGrandes() {      // nombre y HP de los capitanes y jefes
    const g = this.barrasGrandes, l = this.enemigos.filter(e => e.grande), W = Pantalla.W;
    if (!l.length && !this.habiaGrandes) return;
    this.habiaGrandes = l.length; g.clear();
    for (let i = 0; i < 3; i++) {
      const e = l[i], y = 182 + i * 62, w = W - 200, n = !e ? '' : e.blindado > 0 ? T('{0} · blindaje {1} s', T(e.cfg.nombre), Math.ceil(e.blindado)) : e.grupo === 'banqueros' ? T('{0} · escapa en {1} s', T(e.cfg.nombre), Math.max(0, Math.ceil(e.queda))) : e.ataque ? T('{0} · modo ataque', T(e.cfg.nombre)) : T(e.cfg.nombre);
      if (this.tGrandes[i].text !== n) this.tGrandes[i].setText(n);
      if (!e) continue;
      const v = Math.max(8, w * Math.max(0, e.hp) / e.hpMax);
      g.fillStyle(0x05070f, 0.85).fillRect(98, y, w + 4, 24).fillStyle(e.blindado > 0 ? 0x4aa8f0 : e.grupo === 'banqueros' ? 0xffc93a : e.ataque ? 0xff2a2a : e.oscura ? 0x9a5cff : e.furioso ? 0xff5a3a : 0xe0407a).fillRect(100, y + 2, v, 20).fillStyle(0xffffff, 0.28).fillRect(100, y + 4, v, 6);
    }
  }

  // Suma un punto de HP. A la Serafín cada punto, aunque le sobre, le junta un pulso.
  curar() {
    const p = this.p;
    if (this.estado === 'fin' || (p.hp >= p.hpMax && p.regla !== 'serafin')) return;
    p.hp = Math.min(p.hpMax, p.hp + 1);
    if (p.regla === 'serafin') this.pulsos++;
    this.refrescar();
  }

  // Mecánicas propias de las naves y de algunos items
  reglas(s) {
    const p = this.p, c = p.clase;
    this.calor = p.regla === 'calentando' ? Math.min(1, this.calor + c.sube / c.tope * s) : 0;
    this.doble = Math.max(0, this.doble - s); this.lento = Math.max(0, this.lento - s);
    if (p.regla === 'tormenta' && (this.relojRayos -= s) <= 0) {
      const n = this.nave, l = this.enemigos.filter(e => !e.muerto && !e.intangible && e.dentro).sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y)).slice(0, c.rayos);
      this.relojRayos = l.length ? c.cada : 0.3;
      for (const e of l) { this.chispazos.push({ x: e.x + Phaser.Math.Between(-60, 60), y: -10, x2: e.x, y2: e.y, vida: 0.22, color: 0xb48aff }); this.danar(e, this.danoEfecto('tormenta'), { seco: true }); }
      if (l.length) Sonido.tocar('d_electrica', 0.7, 1.6);
    }
    if (p.regla === 'acecho' || p.regla === 'berserk') {      // las dos funcionan por turnos
      const antes = this.oculta + this.ira; this.oculta = Math.max(0, this.oculta - s); this.ira = Math.max(0, this.ira - s);
      if (antes > 0 && this.oculta + this.ira === 0) this.onda(this.nave.x, this.nave.y, 90, c.color);
      if ((this.relojPropio -= s) <= 0) {
        this.relojPropio = c.cada; this.onda(this.nave.x, this.nave.y, 160, c.color, 0.5);
        if (p.regla === 'acecho') { this.oculta = c.dura; this.invulnerable = Math.max(this.invulnerable, c.dura); this.doble = c.dura; Sonido.tocar('freno', 1.3); }
        else { this.ira = c.dura; Sonido.tocar('alarma', 1.5, 0.5); }
      }
      if (this.ira > 0) this.estela(this.nave.x + Phaser.Math.Between(-16, 16), this.nave.y + 14, 0xff3a3a, 0.9);
    }
    if (this.pulsos && (this.relojPulso -= s) <= 0) {      // Serafín: de a uno, para que no salgan todos juntos
      this.pulsos = Math.min(4, this.pulsos - 1); this.relojPulso = 0.4;
      const R = c.radio * p.tamano, n = this.nave;
      this.onda(n.x, n.y, R, 0xfff0b0, 0.45); this.brillo('brillo', n.x, n.y, { de: 0.8, a: R / 40, dura: 0.3, color: 0xffe9a0, alfa: 0.5 }); Sonido.tocar('pulso');
      for (const e of this.enemigos) if (!e.muerto && !e.intangible && Math.hypot(e.x - n.x, e.y - n.y) < R + e.radio) this.danar(e, c.pulso * this.crece, { seco: true });
    }
    if (p.tiene('agujero')) {
      this.relojAgujero -= s;
      if (this.relojAgujero <= 0) {
        this.relojAgujero = 9 / p.tiene('agujero');
        const l = this.enemigos.filter(e => !e.muerto && !e.grande && e.dentro);
        if (l.length) { const e = Phaser.Utils.Array.GetRandom(l); this.agujeros.push({ x: e.x, y: e.y, vida: 2.4, pega: 0 }); Sonido.tocar('agujero'); }
      }
    }
  }
  // Lo que viaja con la nave y pega por su cuenta: satélites y cabezas de hidra
  moverCompania(s) {
    const pelea = this.estado === 'pelea';
    this.giroSat += 3.4 * s;
    this.satelites.forEach((o, i) => {
      const a = this.giroSat + i * Math.PI * 2 / this.satelites.length; o.setPosition(this.nave.x + Math.cos(a) * 92, this.nave.y + Math.sin(a) * 92); o.rotation += 9 * s;
      if (pelea) for (const e of this.enemigos) if (!e.muerto && !e.intangible && (e.corte || 0) <= this.p.tiempo && Math.hypot(e.x - o.x, e.y - o.y) < e.radio + 18) { e.corte = this.p.tiempo + 0.35; this.danar(e, this.danoEfecto('satelite'), {}); this.chispas(o.x, o.y, 4, 0x9fd8ff); }
    });
    if (this.cabezas.length) this.moverCabezas(s, pelea);
  }
  get crece() { return this.p.poder * (1 + 0.12 * (Math.min(this.p.oleada, 30) - 1)); }      // los efectos crecen con tu daño y con la oleada
  danoEfecto(k) { return CFG.efectos[k] * this.crece; }
  get multCadencia() { const p = this.p; return 1 + (p.regla === 'calentando' ? this.calor * p.clase.tope : 0) + (this.ira > 0 ? p.clase.cadencia : 0) + (p.tiene('furia') && p.hp < p.hpMax / 2 ? CFG.porEfecto.furia * p.tiene('furia') : 0) + (this.reloj.sobrecarga > 0 ? CFG.sucesos.sobrecarga.cadencia - 1 : 0); }
  get multDano() { const p = this.p; return (this.doble > 0 ? 2 : 1) * (this.ira > 0 ? 1 + p.clase.dano : 1) * (p.regla === 'furiosa' ? 1 + p.clase.tope * (1 - p.hp / p.hpMax) : p.regla === 'cometa' ? Phaser.Math.Linear(p.clase.quieta, p.clase.tope, Math.min(1, this.impetu * 1.5)) : 1) * (1 + CFG.porEfecto.impulso * p.tiene('impulso') * Math.min(1, this.impetu * 1.5)) * (p.tiene('ancla') && this.quieta > 0.25 ? 1 + CFG.porEfecto.ancla * p.tiene('ancla') : 1); }

  // ---------- Torretas ----------
  disparar(s) {
    const p = this.p, mc = this.multCadencia, md = this.multDano;
    p.torretas.forEach((t, i) => {
      if (!t) return;
      const c = CFG.torretas[t.tipo], l = p.lugares[i], x = this.nave.x + l.x * this.grande, y = this.nave.y + l.y * this.grande;
      if (c.escudo) { if (this.escudos[i] > 0) this.escudos[i] -= s; return; }
      if (!c.cada) return;
      this.recargas[i] -= s * mc;
      const blanco = c.giro || c.apunta ? this.masCercano(x, y) : null;
      let a = (l.angulo - 90) * Math.PI / 180;
      if (c.apunta && blanco) {
        const t = blanco.grupo === 'banqueros' ? Math.hypot(blanco.x - x, blanco.y - y) / c.bala : 0;      // al banquero le tira a donde va a estar
        a = Math.atan2(blanco.y + blanco.vy * t - y, blanco.x + blanco.vx * t - x); this.armas[i].rotation = a; }
      if (this.recargas[i] > 0 || ((c.giro || c.apunta) && !blanco)) return;
      if (c.invoca) { if (this.lanzarAliado(t, i)) { Sonido.tocar('d_lanzar'); this.recargas[i] = p.cadaDe(t); } else this.recargas[i] = 0.25; return; }
      this.recargas[i] = p.cadaDe(t);

      Sonido.tocar('d_' + t.tipo);
      if (c.mina) {
        const m = this.sacar('b_minas', this.nave.x, this.nave.y + 34, 2);
        m.vida = 9; m.dano = p.danoDe(t) * md; m.radio = c.explota * p.tamano; this.minas.push(m);
        return;
      }
      const gorda = t.tipo === 'pesada' || t.tipo === 'misil' || t.tipo === 'criogenica';
      this.brillo('destello', x + Math.cos(a) * 17, y + Math.sin(a) * 17, { de: 0.2, a: gorda ? 0.6 : 0.36, dura: 0.07, color: c.color });
      const desde = this.sombra ? [[0, 0, 1], [this.sombra.x - this.nave.x, this.sombra.y - this.nave.y, p.clase.parte]] : [[0, 0, 1]];
      const n = c.balas || 1, veces = p.tiene('espejo') && Math.random() < CFG.porEfecto.espejo * p.tiene('espejo') ? 2 : 1;
      for (let v = 0; v < veces; v++) for (let k = 0; k < n; k++) {
        const ang = a + (n > 1 ? k / (n - 1) - 0.5 : c.llama ? Math.random() - 0.5 : 0) * (c.abre || 0) * Math.PI / 180 + v * 0.12;
        const critico = Math.random() < p.total.critico;
        for (const [ox, oy, parte] of desde) this.nuevaBala(c.llama ? 'b_llama' : 'b_' + t.tipo, x + ox + Math.cos(ang) * 16, y + oy + Math.sin(ang) * 16, ang, {
          v: c.bala, dano: p.danoDe(t) * md * parte * (critico ? CFG.criticoMultiplica : 1), critico, giro: c.giro, dura: c.alcance, color: c.color, tipo: t.tipo, gorda, llama: c.llama, vuelve: c.vuelve, quema: c.quema, hiela: c.hiela,
          explota: c.explota ? c.explota * p.tamano : 0, salta: c.salta || 0, atraviesa: c.explota ? 0 : (c.perfora || 0) + p.total.perfora, rebota: c.giro || c.vuelve ? 0 : p.tiene('rebote'), tam: p.tamano
        });
      }
    });
  }

  nuevaBala(dibujo, x, y, a, o) {
    if (this.balas.length > 170) return;
    const b = this.sacar(dibujo, x, y, 4), k = Math.min(2.2, o.tam || 1);
    b.rotation = a; b.v = o.v; b.edad = 0; b.dura = o.dura || 3; b.giro = o.giro || 0; b.dano = o.dano; b.critico = o.critico; b.color = o.color; b.tipo = o.tipo;
    b.explota = o.explota || 0; b.salta = o.salta || 0; b.atraviesa = o.atraviesa || 0; b.rebota = o.rebota || 0; b.tocados = null;
    Arte.escalar(b, k); b.margen = (o.gorda ? 10 : o.vuelve ? 14 : 5) * k; b.k = k;
    b.llama = o.llama; b.quema = o.quema || 0; b.hiela = o.hiela || 0; b.vuelve = o.vuelve || 0; b.volviendo = false; b.rumbo = a;
    if (o.llama) { b.v *= 0.85 + Math.random() * 0.3; b.setDepth(8).setBlendMode(1); }
    this.balas.push(b);
    return b;
  }

  masCercano(x, y, cualquiera) {
    let m = null, d = 1e9;
    for (const e of this.enemigos) { if (e.muerto || e.intangible || (!cualquiera && !e.dentro)) continue; const q = Math.hypot(e.x - x, e.y - y) * (e.grupo === 'banqueros' ? 0.5 : 1); if (q < d) { d = q; m = e; } }      // el banquero se va: tiene prioridad
    return m;
  }

  // Daño en área: a todos los que estén dentro del círculo.
  explotar(x, y, radio, dano, critico, hiela) {
    if (hiela) { this.brillo('brillo', x, y, { de: radio / 90, a: radio / 40, dura: 0.22, color: 0x9fe8ff, alfa: 0.8 }); this.onda(x, y, radio, 0x9fe8ff); this.chispas(x, y, 10, 0xd8f8ff); Sonido.tocar('hielo'); }
    else { this.explosion(x, y, radio * 0.72); this.onda(x, y, radio, 0xffb070); Sonido.tocar('explosion'); }
    for (const e of this.enemigos) if (!e.muerto && !e.intangible && Math.hypot(e.x - x, e.y - y) < radio + e.radio) { if (hiela) e.hielo = Math.max(e.hielo, hiela); this.danar(e, dano, { critico }); }
  }

  // La electricidad salta al más cercano que todavía no tocó, perdiendo fuerza.
  saltar(desde, veces, dano, critico) {
    const tocados = [desde]; let x = desde.x, y = desde.y;
    while (veces-- > 0) {
      let m = null, d = 230;
      for (const e of this.enemigos) { if (e.muerto || !e.dentro || e.intangible || tocados.includes(e)) continue; const q = Math.hypot(e.x - x, e.y - y); if (q < d) { d = q; m = e; } }
      if (!m) return;
      this.chispazos.push({ x, y, x2: m.x, y2: m.y, vida: 0.14 });
      tocados.push(m); x = m.x; y = m.y; dano *= 0.75;
      this.danar(m, dano, { critico });
    }
  }

  // frena = segundos que vuela antes de quedarse flotando; espera = cuánto flota hasta caer
  balaEnemiga(x, y, a, v, dano, guiada, frena, espera) {
    if (this.balasEnemigas.length > 190) return;
    const b = this.sacar(guiada ? 'balaGuiada' : 'balaEnemiga', x, y, 10);
    b.a = a; b.v = v * (this.p.regla === 'cronos' ? this.p.clase.balas : 1); b.dano = dano; b.guiada = guiada ? 3.2 : 0; b.edad = 0; b.frena = frena || 0; b.espera = espera || 0; b.rebota = 0; b.de = null; b.hiela = false; b.gordo = 1; Arte.escalar(b, 1);
    this.balasEnemigas.push(b); return b;
  }

  // ---------- Enemigos ----------
  aparecer(s) {
    const o = this.ola, antes = this.pasado, c = CFG.oleadas;
    this.proximo -= s; this.pasado += s;
    const pasa = t => antes < t && this.pasado >= t;
    if (o.capitan && pasa(c.entraCapitan)) this.llegaGrande(o.capitan, 'capitanes', 1);
    if (o.mini && pasa(o.capitan ? c.entraMiniJefe : c.entraCapitan)) this.llegaGrande(o.mini, 'jefes', c.miniJefe.escala);
    if (o.emboscada && pasa(o.emboscada.t)) this.emboscar(o.emboscada.id);
    if (o.banquero && pasa(o.banquero)) this.llamarBanquero();
    if (o.lluvia && pasa(o.lluvia)) this.empezarLluvia();
    if (o.sombra && pasa(o.sombra)) this.llamarSombra();
    for (const q of o.otros) if (pasa(q.t)) this[q.k === 'portal' ? 'abrirPortal' : q.k]();
    if (this.lluvia > 0) this.llover(s);
    if (this.proximo > 0 || this.enemigos.length >= c.maximoEnemigos) return;
    const grande = this.llegadas.length > 0 || this.enemigos.some(e => e.fuerte);
    this.proximo = Phaser.Math.Linear(o.cada[0], o.cada[1], Math.min(1, this.pasado / o.dura)) * (o.final ? 2.6 : grande ? 1.5 : 1) / (1 + 0.2 * this.p.tiene('baliza'));
    let tipo = Oleadas.elegirTipo(o);
    if (CFG.enemigos[tipo].quieto && this.enemigos.filter(e => e.cfg.quieto).length >= c.maximoQuietos * (grande ? 0.5 : 1)) tipo = 'perseguidor';
    // Si la nave está arriba de todo, no le aparecen encima.
    let x, k = 0;
    do x = Phaser.Math.Between(60, this.W - 60); while (this.nave.y < 320 && Math.abs(x - this.nave.x) < 170 && ++k < 20);
    const n = CFG.enemigos[tipo].grupo || 1;
    for (let i = 0; i < n; i++) this.crearEnemigo(tipo, Phaser.Math.Clamp(x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 36, 30, this.W - 30), -40 - Math.ceil(i / 2) * 34);
  }

  crearEnemigo(tipo, x, y, grupo = 'enemigos', escala = 1) {
    const c = CFG[grupo][tipo], e = this.sacar(c.dibujo || tipo, x, y, 7), o = this.ola, mini = grupo === 'jefes' && escala < 1, crece = ([a, b]) => Phaser.Math.Linear(a, b, Phaser.Math.Clamp((this.p.oleada - 3) / 12, 0, 1));
    e.tipo = tipo; e.cfg = c; e.grande = grupo !== 'enemigos'; e.grupo = grupo; e.escala = escala; Arte.escalar(e, escala * (c.zoom || 1)); e.fuerte = e.grande && grupo !== 'banqueros';      // fuerte = pelea en serie: se blinda o entra en modo ataque
    e.hp = e.hpMax = Math.round(c.hp * o.hp * (mini ? crece(CFG.oleadas.miniJefe.hp) : grupo === 'jefes' ? CFG.oleadas.jefeFinal.hp : grupo === 'banqueros' ? 0.55 : e.grande ? crece(grupo === 'emboscadores' ? CFG.oleadas.emboscada.hp : CFG.oleadas.hpCapitan) : 1));
    e.aguanta = e.grande ? e.hpMax / CFG.aguante[mini ? 'mini' : grupo === 'jefes' ? 'final' : { emboscadores: 'emboscada', banqueros: 'banquero', sombras: 'sombra' }[grupo] || 'capitan'] : 0; e.cupo = e.aguanta * 1.5; e.dano = c.dano * o.dano; e.radio = c.radio * escala;
    e.estado = 'mover'; e.reloj = 1; e.destello = 0; e.dentro = false; e.choque = 0; e.muerto = false; e.intangible = false; e.transparente = 1; e.furioso = false; e.desviado = false; e.soltado = 0; e.rx = e.ry = 0;
    e.hielo = 0; e.fuego = 0; e.corte = 0; e.suma = 0; e.sumaHasta = 0; e.llegando = false; e.lado = Math.random() < 0.5 ? -1 : 1; e.sube = false; e.pasos = 0; e.turno = Phaser.Math.Between(0, 3); e.libre = false; e.quietoAhora = false; e.salta = 0; e.nx = 0; e.vaiven = 0; e.yaSalto = -1; e.desde = -1; e.blindo = false; e.blindado = 0; e.ataque = false; e.oscura = false; e.presa = null; e.bando = 0; e.marca = null; e.portal = false; e.tinte = 0; e.partes = null; e.con = null; e.vx = e.vy = 0; e.cambia = 0;
    e.y0 = this.H * Phaser.Math.FloatBetween(this.enemigos.some(k => k.grande) ? 0.3 : 0.15, 0.36); e.rotation = Math.PI / 2;
    this.enemigos.push(e);
    return e;
  }

  moverEnemigos(s) {
    const lista = this.enemigos, n = this.nave, p = this.p, g = this.avisos, rojo = CFG.color.peligro;
    for (let i = lista.length - 1; i >= 0; i--) {
      const e = lista[i];
      if (e.muerto) continue;
      if (e.hielo > 0) e.hielo -= s;
      if (e.grande && e.desde < 0 && !e.llegando) e.desde = p.tiempo;
      if (e.blindado > 0) this.mostrarBlindaje(e, s);
      if (e.fuerte) this.revisarAtaque(e);
      if (e.aguanta) e.cupo = Math.min(e.aguanta * 1.5, e.cupo + e.aguanta * s);
      if (e.fuego > 0) {
        e.fuego -= s; e.quema = (e.quema || 0) - s; this.estela(e.x, e.y - e.radio * 0.5, 0xff7a2a, e.radio / 16);
        if (e.quema <= 0) { e.quema = 0.5; this.danar(e, e.danoFuego, { seco: true }); if (e.muerto) continue; }
      }
      (e.presa ? IA.cazar : e.marca !== null ? IA.buscado : IA[e.tipo])(e, this, s * (this.lento > 0 ? p.clase.freno : 1) * (e.hielo > 0 ? (e.grande ? 0.85 : 0.5) : 1));
      IA.empujar(e, this, s);
      if (e.muerto) continue;
      if (!e.dentro) e.dentro = e.y > 30 && e.y < this.H;

      if (!e.grande) for (let k = 0; k < i; k++) {     // que no se amontonen
        const o = lista[k]; if (o.muerto || o.grande || e.estado === 'embiste' || o.estado === 'embiste') continue;
        const dx = e.x - o.x, dy = e.y - o.y, m = e.radio + o.radio; if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
        const d = Math.hypot(dx, dy) || 1; if (d < m) { const f = (m - d) / d * 0.15; e.x += dx * f; e.y += dy * f; o.x -= dx * f; o.y -= dy * f; }
      }

      if (e.estado === 'aviso') {
        const u = 1 - e.reloj / e.cfg.aviso, c = Math.cos(e.rotation), q = Math.sin(e.rotation);
        if (e.cfg.embestida) g.fillStyle(rojo, 0.1 + u * 0.22).fillRect(e.x - e.radio, e.y, e.radio * 2, this.H - e.y).fillStyle(rojo, 0.9).fillRect(e.x - e.radio, e.y, 3, this.H - e.y).fillRect(e.x + e.radio - 3, e.y, 3, this.H - e.y);
        else if (e.cfg.laser) g.lineStyle(9 * u + 2, rojo, 0.16 + u * 0.2).lineBetween(e.x, e.y, e.x + c * 1700, e.y + q * 1700).lineStyle(2, 0xffb0c4, 0.9).lineBetween(e.x, e.y, e.x + c * 1700, e.y + q * 1700);
        else g.fillStyle(rojo, 0.4).fillCircle(e.x + c * 32, e.y + q * 32, 7 + u * 13).fillStyle(0xffffff, 0.9).fillCircle(e.x + c * 32, e.y + q * 32, 2 + u * 6);
      }
      if (e.hp < e.hpMax && !e.grande) {
        const r = e.radio;
        this.barras.fillStyle(0x05070f, 0.75).fillRect(e.x - r, e.y - r - 15, r * 2, 6).fillStyle(0xff5a78).fillRect(e.x - r + 1, e.y - r - 14, (r * 2 - 2) * e.hp / e.hpMax, 4);
      }
      e.destello -= s; e.choque -= s; e.alpha = e.transparente;
      if (e.destello > 0) { if (e.grande) e.setTint(e.llegando ? 0x8fc8ff : 0xffa0a8); else e.setTintFill(0xffffff); } else if (e.hielo > 0) e.setTint(0x8fd8ff); else if (e.oscura) e.setTint(0x4c3a7c); else if (e.ataque) e.setTint(0xff9a8a); else if (e.furioso) e.setTint(0xffc4b4); else if (e.tinte) e.setTint(e.tinte); else e.clearTint();

      // Choque: la nave recibe daño y la armadura se lo devuelve al enemigo.
      const llega = e.radio + p.radio + (p.choque ? 14 * p.tamano : 0);
      if (e.choque <= 0 && !e.intangible && Math.hypot(e.x - n.x, e.y - n.y) < llega) {
        e.choque = 0.4;
        this.recibirDano(e.dano * (p.regla === 'embiste' ? p.clase.recibe : 1));
        if (this.estado === 'fin') return;
        if (p.choque) this.danar(e, p.choque, {});
        if (e.muerto) continue;
        if (e.estado !== 'embiste' && !e.grande && !e.presa && e.marca === null) IA.rebotar(e, this);
      }
      if (e.grande || e.presa || e.marca !== null) continue;
      if (e.sube && e.y < -60) { e.sube = false; e.estado = 'mover'; e.reloj = 1; e.dentro = false; e.desviado = false; e.y = -40; }   // ya volvió: baja de nuevo
      else if (e.cfg.noVuelve && e.y > this.H + 40) this.quitar(e);
      else if (!e.sube && e.y > this.H + 60) {   // pasó de largo: va a volver desde atrás
        const r = CFG.regreso;
        this.regresos.push({ tipo: e.tipo, x: Phaser.Math.Clamp(e.x, 40, this.W - 40), hp: e.hp, hpMax: e.hpMax, portal: e.portal, queda: r.espera + r.aviso });
        this.quitar(e);
      }
    }
  }
  // Pasaron los segundos del blindaje y no perdió la mitad del HP: modo ataque, hasta que caiga.
  revisarAtaque(e) {
    if (!e.ataque && !e.blindo && e.desde >= 0 && this.p.tiempo - e.desde > CFG.blindaje.antes) {
      e.ataque = true; e.dano *= CFG.ataque.dano; this.cartel('¡Modo ataque!', '#ff5a5a', T('{0}: +{1}% de daño', T(e.cfg.nombre), Math.round((CFG.ataque.dano - 1) * 100)));
      Sonido.tocar('alarma', 0.7, 0.8); this.onda(e.x, e.y, e.radio * 3.4, 0xff2a3a, 0.5); this.temblar(0.005, 250);
    }
    if (!e.ataque) return;
    const g = this.avisos, t = this.time.now / 1000, R = e.radio + 14 + Math.sin(t * 7) * 4;      // aura roja con llamas alrededor
    g.fillStyle(0xff1a2a, 0.12).fillCircle(e.x, e.y, R + 22).fillStyle(0xff2a2a, 0.16).fillCircle(e.x, e.y, R + 8);
    for (let k = 0; k < 12; k++) { const a = k * 0.5236 + t * 0.9, l = 15 + Math.sin(t * 11 + k * 2.1) * 9, c = Math.cos(a), q = Math.sin(a); g.fillStyle(k % 2 ? 0xff3a2a : 0xff7a3a, 0.75).fillTriangle(e.x + c * R - q * 11, e.y + q * R + c * 11, e.x + c * R + q * 11, e.y + q * R - c * 11, e.x + c * (R + l), e.y + q * (R + l)); }
    g.lineStyle(3, 0xff5a4a, 0.9).strokeCircle(e.x, e.y, R);
  }
  mostrarBlindaje(e, s) {      // anillo de placas que gira y se va vaciando
    e.blindado -= s;
    const g = this.avisos, R = e.radio + 20, giro = this.time.now / 700, u = Math.max(0, e.blindado / CFG.blindaje.dura);
    g.fillStyle(0x6fc8ff, 0.1).fillCircle(e.x, e.y, R);
    for (let k = 0; k < 6; k++) { const a = giro + k * 1.0472; g.lineStyle(9, 0x6fc8ff, 0.35).beginPath().arc(e.x, e.y, R, a, a + 0.8).strokePath().lineStyle(3, 0xe0f6ff, 0.95).beginPath().arc(e.x, e.y, R, a, a + 0.8).strokePath(); }
    g.lineStyle(4, 0xffffff, 0.7).beginPath().arc(e.x, e.y, R + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * u).strokePath();
    if (e.blindado <= 0) { this.onda(e.x, e.y, R * 1.6, 0x6fc8ff); this.chispas(e.x, e.y, 14, 0x9fe0ff); Sonido.tocar('hielo'); }
  }
  quitar(e) { e.muerto = true; }
  compactar() {   // los destruidos salen de la lista recién al final del cuadro
    const l = this.enemigos; let k = 0;
    for (const e of l) if (e.muerto) { this.guardarImagen(e); if (e.partes) { for (const m of e.partes) if (m) this.guardarImagen(m); e.partes = null; } } else l[k++] = e;
    l.length = k;
  }

  moverRegresos(s) {
    const H = this.H, g = this.avisos, rojo = CFG.color.peligro;
    for (let i = this.regresos.length - 1; i >= 0; i--) {
      const r = this.regresos[i];
      r.queda -= s;
      if (r.queda <= 0) {
        const e = this.crearEnemigo(r.tipo, r.x, H + 40);
        if (r.hp) { e.hp = r.hp; e.hpMax = r.hpMax; } if (r.portal) { e.portal = true; e.tinte = 0xd6a0ff; }
        e.sube = true;
        if (e.cfg.embestida) e.estado = 'embiste';
        this.regresos.splice(i, 1);
      } else if (r.queda < CFG.regreso.aviso) {   // señal roja en el borde y franja por donde va a subir
        if (!r.sono) { r.sono = true; Sonido.tocar('aviso'); }
        const c = CFG.enemigos[r.tipo], late = 0.55 + 0.45 * Math.abs(Math.sin(r.queda * 9)), alto = c.embestida ? H : 260;
        for (let k = 0; k < 4; k++) g.fillStyle(rojo, 0.05).fillRect(r.x - c.radio, H - alto * (1 - k * 0.22), c.radio * 2, alto * (1 - k * 0.22));
        g.fillStyle(0x05070f, 0.7).fillTriangle(r.x - 36, H - 12, r.x + 36, H - 12, r.x, H - 78).fillStyle(rojo, late).fillTriangle(r.x - 29, H - 17, r.x + 29, H - 17, r.x, H - 69);
        g.fillStyle(0xffffff, late).fillRect(r.x - 3, H - 52, 6, 18).fillRect(r.x - 3, H - 29, 6, 6);
      }
    }
  }

  // Le saca HP a un enemigo. o: { critico, seco, quema, llama } (seco = sin efectos encadenados; quema = probabilidad extra de prender fuego)
  danar(e, dano, o) {
    if (e.muerto || this.vencido) return;
    const p = this.p, ignora = o.critico && p.regla === 'trofeos';
    if (p.regla === 'glacial' && e.hielo > 0) dano *= 1 + p.clase.dano;
    if (p.regla === 'lejania') dano *= Phaser.Math.Linear(p.clase.cerca, p.clase.lejos, Phaser.Math.Clamp((Math.hypot(e.x - this.nave.x, e.y - this.nave.y) - 120) / 520, 0, 1));
    if (e.llegando) dano *= CFG.llegada.blindaje;
    if (e.con) {      // la sombra esquiva y tiene escudo si los tenía tu nave
      if (e.escudo === 0) { e.escudo = 6; this.onda(e.x, e.y, e.radio * 2, 0x9f7aff); Sonido.tocar('freno'); return; }
      if (!o.llama && Math.random() < e.con.esquiva) { this.numero(e.x, e.y - e.radio * 0.6, 0, 0xb09aff); return; }
    }
    let d = Partida.reducir(dano * (e.grande ? 1 + p.total.danoJefe : 1) * (e.grande && this.ola.final ? 1 + (Math.max(0, this.pasado - CFG.oleadas.jefeFinal.seDebilita) / 30) ** 1.8 : 1), ignora ? 0 : e.cfg.defensa);
    if (e.aguanta && !(this.ola.final && this.pasado > CFG.oleadas.jefeFinal.seDebilita)) {      // el daño que pasa del ritmo que aguanta casi no le hace nada
      const entra = Math.min(d, Math.max(0, e.cupo)); e.cupo -= entra; d = Math.max(1, Math.round(entra + (d - entra) * CFG.aguante.resto));
    }
    if (e.blindado > 0) d = Math.max(1, Math.round(d * (1 - CFG.blindaje.menos)));
    e.hp -= d; e.destello = 0.06;
    if (e.fuerte && !e.blindo && e.hp > 0 && e.hp <= e.hpMax / 2) {      // cayó a la mitad: si fue muy rápido, se blinda. Pasa una sola vez
      e.blindo = true; const B = CFG.blindaje;
      if (e.desde < 0 || p.tiempo - e.desde <= B.antes) {
        e.blindado = B.dura; this.cartel('¡Blindaje!', '#8fd4ff', T('{0}: −{1}% de daño por {2} s', T(e.cfg.nombre), Math.round(B.menos * 100), B.dura)); Sonido.tocar('freno', 0.6); this.onda(e.x, e.y, e.radio * 3, 0x6fc8ff, 0.5);
      } else e.blindo = 'no';
    }
    if (o.llama && e.hp > 0) {      // el fuego pega muchas veces por segundo: se muestra la suma
      e.suma = (e.suma || 0) + d;
      if (p.tiempo >= (e.sumaHasta || 0)) { this.numero(e.x, e.y - e.radio * 0.6, e.suma, 0xffb45a); e.suma = 0; e.sumaHasta = p.tiempo + 0.35; }
    } else this.numero(e.x, e.y - e.radio * 0.6, d, e.blindado > 0 ? 0x8fd4ff : o.critico ? 0xffd84a : o.seco ? 0xff9a4a : 0xffffff, o.critico);
    if (e.hp > 0 && !e.llegando && p.tiene('remate') && e.hp < e.hpMax * (e.grande ? p.clase.jefes || 0 : CFG.remate * p.tiene('remate'))) {
      e.hp = 0; this.brillo('destello', e.x, e.y, { de: 0.4, a: 1.5, dura: 0.2, color: 0xb07aff, giro: 0.7 }); this.onda(e.x, e.y, e.radio * 2, 0x9a5cff); Sonido.tocar('remate');
    }
    if (!o.seco) {
      if (o.quema && Math.random() < o.quema) { e.fuego = 3; e.danoFuego = this.danoEfecto('fuego'); }
      if (p.tiene('hielo') && Math.random() < 0.25 * p.tiene('hielo')) e.hielo = 1.6;
      if (p.tiene('fuego') && Math.random() < 0.2 * p.tiene('fuego')) { e.fuego = 3; e.danoFuego = this.danoEfecto('fuego'); }
      if ((p.hp < p.hpMax || p.regla === 'serafin') && Math.random() < p.total.robo) this.curar();
    }
    if (e.hp > 0) Sonido.tocar('impacto'); else this.destruir(e);
  }

  destruir(e) {
    const p = this.p, c = e.cfg, x = e.x, y = e.y;
    e.muerto = true; p.bajas++;
    if (e.con) for (const b of this.balasEnemigas) if (b.de === e) b.de = null;      // sus ataques siguen en pantalla, pero ya no lo curan
    Sonido.tocar(e.grande ? 'jefeCae' : 'romper', e.radio < 20 ? 1.5 : 1);
    if (e.grande) {
      for (let i = 0; i < 6; i++) this.pendientes.push({ t: i * 0.09, x: x + Phaser.Math.Between(-e.radio, e.radio), y: y + Phaser.Math.Between(-e.radio, e.radio), r: 60, d: 0 });
      this.explosion(x, y, e.radio * 1.9); this.onda(x, y, 420, 0xffd0a0, 0.6); this.temblar(0.014, 420);
    } else this.explosion(x, y, e.radio * 1.35);

    const cuantas = Math.floor(c.piezas) + (Math.random() < c.piezas % 1 ? 1 : 0), fila = Math.min(cuantas, 7);
    for (let k = 0; k < cuantas; k++) {
      const m = this.sacar(Math.random() < 0.5 ? 'pieza' : 'pieza2', Phaser.Math.Clamp(x + (k % 7 - (fila - 1) / 2) * 30, 20, this.W - 20), y + Math.floor(k / 7) * 30, 2);
      m.vel = 0; m.cae = 0; m.rotation = Math.random() * 6; Arte.escalar(m, 0.9); this.piezas.push(m);
    }
    if (e.marca !== null) this.cobrarMarca(e);
    if (e.portal) this.revisarPortal(e);
    if (c.divide) for (let k = 0; k < c.divide; k++) this.crearEnemigo('enjambre', x + (k - 1) * 30, y).y0 = y;
    if (c.mecha) for (let k = 0; k < 6; k++) this.balaEnemiga(x, y, k * Math.PI / 3 + 0.3, c.bala * 0.7, e.dano / 2);
    if (p.regla === 'vampira' && p.bajas % p.clase.cada === 0 && p.hp < p.hpMax) { this.curar(); this.numero(this.nave.x, this.nave.y - 30, '+1', 0x8df07a); }
    if (p.regla === 'ignea' && e.fuego > 0) for (const o of this.enemigos) if (!o.muerto && !o.grande && !(o.fuego > 0) && Math.hypot(o.x - x, o.y - y) < p.clase.radio) { o.fuego = 3; o.danoFuego = e.danoFuego; }
    if (p.regla === 'cadena') this.pendientes.push({ t: 0.09, x, y, r: p.clase.radio * p.tamano, d: Math.min(e.hpMax, 60 * this.ola.hp) * p.clase.parte });
    if (p.tiene('tesla') && ++this.cuentaTesla >= 10) {
      this.cuentaTesla = 0; Sonido.tocar('d_electrica', 0.8, 1.6);
      for (const o of Phaser.Utils.Array.Shuffle(this.enemigos.filter(o => !o.muerto && o.dentro)).slice(0, 5)) { this.chispazos.push({ x: this.nave.x, y: this.nave.y, x2: o.x, y2: o.y, vida: 0.2, color: 0x7fd8ff }); this.danar(o, this.danoEfecto('tesla') * p.tiene('tesla'), { seco: true }); }
    }
    if (p.ganarExp(c.exp)) { this.cartel(T('¡Nivel {0}!', p.nivel), '#8df07a'); Sonido.tocar('nivel'); this.onda(this.nave.x, this.nave.y, 130, 0x8df07a, 0.5); }
    if (e.grande) {
      if (e.fuerte) p.vencidos++;
      const cuenta = { banqueros: 'banqueros', emboscadores: 'emboscadas', sombras: 'sombras' }[e.grupo]; if (cuenta) Progreso.contar(cuenta);
      if (e.ataque) Progreso.contar('furiosos');
      if (p.regla === 'trofeos' && e.fuerte) { p.trofeos++; p.recalcular(); }
      if (this.ola.final && e.grupo === 'jefes') this.vencido = { x, y };
      else {
        for (let k = 0; k < (p.regla === 'trofeos' && e.fuerte ? 2 : 1); k++) this.soltarCaja(x + k * 90, y);
        if (!this.llegadas.length && !this.enemigos.some(o => o.fuerte && !o.muerto)) Sonido.musica(p.oleada > 10 ? 'pelea2' : 'pelea');
      }
    }
    this.refrescar();
  }
  reventar(e) {   // el kamikaze explota solo: no da piezas
    const c = e.cfg; e.muerto = true;
    this.explosion(e.x, e.y, 80); this.onda(e.x, e.y, 95, 0xff5a7a); Sonido.tocar('explosion');
    if (Math.hypot(e.x - this.nave.x, e.y - this.nave.y) < 95 + this.p.radio) this.recibirDano(e.dano);
    for (const a of this.aliados) if (Math.hypot(e.x - a.x, e.y - a.y) < 107) this.herirAliado(a, e.dano);
    if (this.tocaCarga(e.x, e.y, 70)) this.golpearCarga(2 * e.dano, e.x, e.y);
    for (let k = 0; k < c.balas; k++) this.balaEnemiga(e.x, e.y, k * Math.PI * 2 / c.balas, c.bala, e.dano / 2);
  }

  // ---------- Balas, rayos, minas y piezas ----------
  moverBalas(s) {
    const W = this.W, H = this.H, fuera = b => b.x < -40 || b.y < -40 || b.x > W + 40 || b.y > H + 40;
    for (let i = this.balas.length - 1; i >= 0; i--) {
      const b = this.balas[i];
      b.edad += s;
      if (b.giro) { const o = this.masCercano(b.x, b.y); if (o) b.rotation = Phaser.Math.Angle.RotateTo(b.rotation, Math.atan2(o.y - b.y, o.x - b.x), b.giro * s); }
      if (b.tipo === 'misil') this.estela(b.x - Math.cos(b.rotation) * 16, b.y - Math.sin(b.rotation) * 16, 0xffc890, 0.4);
      let v = b.v, rumbo = b.rotation, llego = false;
      if (b.vuelve) {      // búmeran: sale rápido, frena, y vuelve a la nave dondequiera que esté
        const n = this.nave, u = b.edad / b.vuelve;
        if (!b.volviendo && u >= 1) { b.volviendo = true; b.tocados = null; }
        if (b.volviendo) { b.rumbo = Math.atan2(n.y - b.y, n.x - b.x); v *= Math.min(1.2, (u - 1) * 2.2 + 0.1); llego = Math.hypot(n.x - b.x, n.y - b.y) < 26 || b.edad > 5; } else v *= 1 - u * u * 0.95;
        rumbo = b.rumbo; b.rotation += 19 * s;
      } else if (b.llama) {      // la llama crece, pasa de amarillo a rojo y se apaga
        const u = b.edad / b.dura; Arte.escalar(b, b.k * (0.3 + u * 0.95)); b.margen = (5 + 17 * u) * b.k; b.alpha = Math.min(1, (1 - u) * 2.2) * 0.85;
        b.setTint(u < 0.25 ? 0xfff0b0 : u < 0.55 ? 0xffa53a : 0xff5a2a);
      }
      const px = b.x, py = b.y, vx = Math.cos(rumbo) * v * s, vy = Math.sin(rumbo) * v * s, l2 = vx * vx + vy * vy || 1;
      b.x += vx; b.y += vy;
      if (b.rebota && (b.x < 0 || b.x > W || b.y < 0 || b.y > H)) { b.rebota--; b.rotation = b.x < 0 || b.x > W ? Math.PI - b.rotation : -b.rotation; b.x = Phaser.Math.Clamp(b.x, 1, W - 1); b.y = Phaser.Math.Clamp(b.y, 1, H - 1); this.chispas(b.x, b.y, 2, b.color); }
      let usada = b.vuelve ? llego : fuera(b) || b.edad > b.dura;
      for (const e of this.enemigos) {
        if (usada) break;
        if (e.muerto || e.intangible) continue;
        const r = e.radio + b.margen;
        if (Math.abs(e.x - b.x) > r + Math.abs(vx) || Math.abs(e.y - b.y) > r + Math.abs(vy)) continue;
        // Mide contra el tramo recorrido en el cuadro: así no atraviesa enemigos si el celular se traba.
        const u = Phaser.Math.Clamp(((e.x - px) * vx + (e.y - py) * vy) / l2, 0, 1);
        if (Math.hypot(e.x - px - vx * u, e.y - py - vy * u) >= r || (b.tocados && b.tocados.includes(e))) continue;
        if (b.atraviesa > 0) { b.atraviesa--; (b.tocados = b.tocados || []).push(e); } else usada = true;
        if (!b.llama) this.chispas(px + vx * u, py + vy * u, 2, b.color || 0xffffff);
        if (b.explota) this.explotar(b.x, b.y, b.explota, b.dano, b.critico, b.hiela);
        else { this.danar(e, b.dano, { critico: b.critico, quema: b.quema, llama: b.llama }); if (b.salta) this.saltar(e, b.salta, b.dano * 0.75, b.critico); }
      }
      if (usada) this.guardar(this.balas, i);
    }
    const n = this.nave;
    for (let i = this.balasEnemigas.length - 1; i >= 0; i--) {
      const b = this.balasEnemigas[i];
      if (!b) continue;
      b.edad += s;
      if (b.guiada > 0) { b.guiada -= s; b.a = Phaser.Math.Angle.RotateTo(b.a, Math.atan2(n.y - b.y, n.x - b.x), 1.25 * s); this.estela(b.x, b.y, 0xff5ad0, 0.4); if (b.guiada <= 0) b.v *= 1.2; }
      let sb = this.lento > 0 ? s * this.p.clase.freno : s;
      if (b.frena > 0) b.frena -= sb;
      else if (b.espera > 0) { b.espera -= sb; Arte.escalar(b, 1.12 + Math.sin(b.edad * 9) * 0.12); if (b.espera <= 0) { b.a = Math.PI / 2; b.v = 230; Arte.escalar(b, 1); } else sb = 0; }
      b.x += Math.cos(b.a) * b.v * sb; b.y += Math.sin(b.a) * b.v * sb;
      if (b.rebota && (b.x < 6 || b.x > W - 6 || b.y < 6 || b.y > H - 6)) { b.rebota--; b.a = b.x < 6 || b.x > W - 6 ? Math.PI - b.a : -b.a; b.x = Phaser.Math.Clamp(b.x, 7, W - 7); b.y = Phaser.Math.Clamp(b.y, 7, H - 7); this.chispas(b.x, b.y, 2, 0xff6a90); }
      const cerca = Math.hypot(b.x - n.x, b.y - n.y) < 11 * (b.gordo || 1) + this.p.radio;
      if (cerca && this.devolver(b)) { this.guardar(this.balasEnemigas, i); continue; }
      let toca = cerca && this.recibirDano(b.dano);
      if (this.estado === 'fin') return;
      if (toca && b.hiela && this.dolio) { this.helada = 0.9; Sonido.tocar('hielo'); }
      if (toca && b.de && this.dolio && !b.de.muerto) b.de.hp = Math.min(b.de.hpMax, b.de.hp + b.de.hpMax * b.de.con.robo);
      if (this.balasEnemigas[i] !== b) continue;     // la cápsula de escape borra todas las balas
      if (!toca) for (const a of this.aliados) if (Math.abs(a.x - b.x) < 20 && Math.abs(a.y - b.y) < 20) { this.herirAliado(a, b.dano); this.chispas(b.x, b.y, 3, 0xff6a90); toca = true; break; }
      if (!toca && this.tocaCarga(b.x, b.y, 6)) { this.golpearCarga(b.dano, b.x, b.y); toca = true; }
      if (toca || fuera(b)) this.guardar(this.balasEnemigas, i);
    }
  }

  // Eco: la bala rebota en el casco y sale contra el enemigo más cercano.
  devolver(b) {
    const p = this.p;
    if (this.invulnerable > 0 || this.estado !== 'pelea' || Math.random() >= 0.2 * p.tiene('reflejo')) return false;
    const e = this.masCercano(b.x, b.y), a = e ? Math.atan2(e.y - b.y, e.x - b.x) : -Math.PI / 2;
    this.nuevaBala('b_eco', b.x, b.y, a, { v: 820, dano: this.danoEfecto('reflejo'), giro: 5, color: 0xc8d8ff, tipo: 'eco', gorda: true, tam: 1 });
    this.onda(this.nave.x, this.nave.y, 62, 0xc8d8ff, 0.22); Sonido.tocar('freno', 1.5);
    return true;
  }

  // Charco que primero se marca y después quema a la nave mientras esté encima.
  charco(x, y, r, dano) { if (this.zonas.length < 14) this.zonas.push({ x: Phaser.Math.Clamp(x, 20, this.W - 20), y: Phaser.Math.Clamp(y, 120, this.H - 40), r, dano, espera: CFG.zonaJefe.aviso, queda: CFG.zonaJefe.dura, giro: Math.random() * 6 }); }
  moverZonas(s) {
    const g = this.avisos, rojo = CFG.color.peligro, n = this.nave;
    for (let i = this.zonas.length - 1; i >= 0; i--) {
      const z = this.zonas[i], u = 1 - z.espera / CFG.zonaJefe.aviso;
      if (z.espera > 0) {
        z.espera -= s; g.fillStyle(rojo, 0.1).fillCircle(z.x, z.y, z.r).fillStyle(rojo, 0.2).fillCircle(z.x, z.y, z.r * u).lineStyle(3, rojo, 0.95).strokeCircle(z.x, z.y, z.r);
        if (z.espera <= 0) { this.onda(z.x, z.y, z.r * 1.2, 0xff7a4a); Sonido.tocar('explosion', 1.5, 0.5); }
        continue;
      }
      z.queda -= s; z.giro += s;
      const k = Math.min(1, z.queda / 0.4), R = z.r * k;
      g.fillStyle(rojo, 0.3).fillCircle(z.x, z.y, R).fillStyle(0xff7a2a, 0.35).fillCircle(z.x, z.y, R * (0.72 + Math.sin(z.giro * 5) * 0.05)).fillStyle(0xffd07a, 0.4).fillCircle(z.x, z.y, R * (0.4 + Math.sin(z.giro * 7) * 0.05)).lineStyle(3, rojo, 0.95).strokeCircle(z.x, z.y, R);
      for (let q = 0; q < 5; q++) { const a = z.giro * 0.9 + q * 1.2566, d = R * (0.35 + 0.4 * ((z.giro * 0.6 + q * 0.37) % 1)); g.fillStyle(0xfff0c0, 0.7).fillCircle(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d, 4 * k); }
      if (this.carga && this.carga.zona <= 0 && this.tocaCarga(z.x, z.y, R * 0.8)) { this.carga.zona = 0.5; this.golpearCarga(z.dano, z.x, z.y); }
      if (Math.hypot(n.x - z.x, n.y - z.y) < R + this.p.radio * 0.4) this.recibirDano(z.dano);
      if (this.estado === 'fin') return;
      if (z.queda <= 0) this.zonas.splice(i, 1);
    }
  }

  // Con y en vez de x, el rayo cruza la pantalla de lado a lado.
  rayoCruzado(y, dano) { this.rayosActivos.push({ y, espera: CFG.rayoJefe.aviso, queda: CFG.rayoJefe.dura, dano, quemados: [] }); }
  rayo(x, dano) { this.rayosActivos.push({ x, espera: CFG.rayoJefe.aviso, queda: CFG.rayoJefe.dura, dano, quemados: [] }); }
  moverRayos(s) {   // columnas de los jefes: primero avisan, después queman
    const an = CFG.rayoJefe.ancho, W = this.W, H = this.H, g = this.avisos, rojo = CFG.color.peligro;
    for (let i = this.rayosActivos.length - 1; i >= 0; i--) {
      const r = this.rayosActivos[i], de = r.y !== undefined, c0 = de ? r.y : r.x, franja = (d, a) => de ? g.fillRect(0, c0 + d, W, a) : g.fillRect(c0 + d, 0, a, H), dista = o => Math.abs((de ? o.y : o.x) - c0);
      if (r.espera > 0) {
        const u = 1 - r.espera / CFG.rayoJefe.aviso;
        r.espera -= s; if (r.espera <= 0) { Sonido.tocar('rayo'); this.temblar(0.005, 160); }
        g.fillStyle(rojo, 0.08 + 0.1 * u); franja(-an / 2, an); g.fillStyle(rojo, 0.22); franja(-an / 2 * u, an * u); g.fillStyle(rojo, 0.95); franja(-an / 2, 3); franja(an / 2 - 3, 3);
      } else {
        r.queda -= s;
        const k = Math.min(1, r.queda / 0.12) * (0.92 + Math.random() * 0.12);
        for (const [f, c, a] of [[1.35, rojo, 0.25], [1, rojo, 0.85], [0.62, 0xff9ab8, 0.95], [0.32, 0xffffff, 1]]) { g.fillStyle(c, a); franja(-an / 2 * f * k, an * f * k); }
        if (Math.random() < 0.5) this.chispas(de ? Math.random() * W : c0 + Phaser.Math.Between(-30, 30), de ? c0 + Phaser.Math.Between(-30, 30) : Math.random() * H, 2, 0xff7a9a);
        for (const a of this.aliados) if (dista(a) < an / 2 + 6 && !r.quemados.includes(a)) { r.quemados.push(a); this.herirAliado(a, r.dano); }   // cada rayo quema una vez a cada dron
        const cg = this.carga; if (cg && !r.quemados.includes(cg) && dista(cg) < an / 2 + (de ? 30 : 56)) { r.quemados.push(cg); this.golpearCarga(2 * r.dano, de ? cg.x : c0, de ? c0 : cg.y); }
        if (dista(this.nave) < an / 2 + this.p.radio * 0.5) this.recibirDano(r.dano);
        if (this.estado === 'fin') return;
        if (r.queda <= 0) this.rayosActivos.splice(i, 1);
      }
    }
  }

  minaEnemiga(x, y, dano) { const m = this.sacar('mina', x, y, 3); m.dano = dano; m.vida = 11; this.minasEnemigas.push(m); }
  moverMinas(s) {
    for (let i = this.minasEnemigas.length - 1; i >= 0; i--) {
      const m = this.minasEnemigas[i];
      if (!m) continue;
      m.vida -= s; m.y += 55 * s; m.rotation += s; m.alpha = m.vida < 1 ? Math.max(0, m.vida) : 1;
      let toca = Math.hypot(m.x - this.nave.x, m.y - this.nave.y) < 15 + this.p.radio && this.recibirDano(m.dano);
      if (!toca) for (const a of this.aliados) if (Math.hypot(m.x - a.x, m.y - a.y) < 27) { this.herirAliado(a, m.dano); toca = true; break; }
      if (!toca && this.tocaCarga(m.x, m.y, 12)) { this.golpearCarga(m.dano, m.x, m.y); toca = true; }
      if (toca) { this.explosion(m.x, m.y, 50); Sonido.tocar('explosion', 1.3, 0.6); }
      if (this.estado === 'fin') return;
      if (toca || m.vida <= 0 || m.y > this.H + 30) this.guardar(this.minasEnemigas, i);
    }
    for (let i = this.minas.length - 1; i >= 0; i--) {
      const m = this.minas[i];
      m.vida -= s; m.rotation += 0.8 * s;
      const pisa = this.enemigos.some(e => !e.muerto && !e.intangible && Math.hypot(e.x - m.x, e.y - m.y) < e.radio + 16);
      if (pisa) this.explotar(m.x, m.y, m.radio, m.dano, false);
      if (pisa || m.vida <= 0) this.guardar(this.minas, i);
    }
  }

  // Explosiones demoradas y agujeros negros
  moverEspeciales(s) {
    for (let i = this.pendientes.length - 1; i >= 0; i--) {
      const o = this.pendientes[i]; o.t -= s;
      if (o.t > 0) continue;
      this.pendientes.splice(i, 1);
      if (o.d) this.explotar(o.x, o.y, o.r, o.d, false); else { this.explosion(o.x, o.y, o.r); Sonido.tocar('explosion'); }
    }
    for (let i = this.agujeros.length - 1; i >= 0; i--) {
      const a = this.agujeros[i], R = 200, g = this.avisos, u = Math.min(1, a.vida * 2, (2.4 - a.vida) * 4);
      a.vida -= s; a.pega -= s;
      for (let k = 0; k < 4; k++) g.lineStyle(5 - k, [0x7a3cff, 0xb06aff, 0xffb060, 0xffffff][k], 0.7 * u).beginPath().arc(a.x, a.y, (30 + k * 11) * u, this.time.now / (90 + k * 40) + k, this.time.now / (90 + k * 40) + k + 4).strokePath();
      g.fillStyle(0x7a3cff, 0.1 * u).fillCircle(a.x, a.y, R * u).fillStyle(0x000000, 0.95).fillCircle(a.x, a.y, 26 * u);
      const pega = a.pega <= 0; if (pega) a.pega = 0.3;
      for (const e of this.enemigos) {
        if (e.muerto || e.grande) continue;
        const dx = a.x - e.x, dy = a.y - e.y, d = Math.hypot(dx, dy) || 1;
        if (d < R) { e.x += dx / d * Math.min(d, 260 * s); e.y += dy / d * Math.min(d, 260 * s); if (pega) this.danar(e, this.danoEfecto('agujero') * 0.5, { seco: true }); }
      }
      if (a.vida <= 0) { this.agujeros.splice(i, 1); this.explotar(a.x, a.y, 120, this.danoEfecto('agujero'), false); }
    }
  }

  // ---------- Caja espacial con el item de un jefe ----------
  soltarCaja(x, y, nivel = 1) {      // nivel = rareza mínima de lo que trae
    const c = this.sacar('cofre', Phaser.Math.Clamp(x, 60, this.W - 60), Phaser.Math.Clamp(y, 200, this.H - 200), 3);
    c.edad = 0; c.nivel = nivel; c.y0 = c.y; this.cofres.push(c); Arte.escalar(c, 0.9);
    this.cartel('¡Agarrá la caja!', '#6fe9ff');
  }
  moverCofres(s) {   // queda flotando en el lugar hasta que la nave la toca
    for (let i = this.cofres.length - 1; i >= 0; i--) {
      const c = this.cofres[i];
      c.edad += s; c.y = c.y0 + Math.sin(c.edad * 2.5) * 6; c.rotation = Math.sin(c.edad * 1.3) * 0.12;
      const late = (c.edad * 0.9) % 1;
      this.avisos.lineStyle(5, 0x6fe9ff, 0.9 * (1 - late)).strokeCircle(c.x, c.y, 40 + late * 38).fillStyle(0x6fe9ff, 0.07).fillCircle(c.x, c.y, 62);
      if (Math.hypot(this.nave.x - c.x, this.nave.y - c.y) > 54) continue;
      this.onda(c.x, c.y, 150, 0x6fe9ff, 0.45); this.chispas(c.x, c.y, 20, 0x9ff2ff);
      const nivel = c.nivel; this.guardar(this.cofres, i); Sonido.tocar('caja');
      if (this.estado === 'botin') { if (!this.cofres.length) this.terminar(true); return; }
      this.p.cofres.push(nivel); this.cartel('¡Caja recogida!', '#6fe9ff'); this.refrescar();
    }
  }
  soltarBotinFinal() {   // cayó el jefe final: explotan los demás y queda la caja. Sus ataques siguen, pero ya no pueden destruir la nave
    const { x, y } = this.vencido;
    this.vencido = null; this.estado = 'botin'; Sonido.musica(null);
    this.limpiarCampo(true);
    while (this.balas.length) this.guardar(this.balas, 0);
    this.soltarCaja(x, y);
  }

  moverPiezas(s) {
    const n = this.nave, p = this.p, iman = p.iman;
    for (let i = this.piezas.length - 1; i >= 0; i--) {
      const m = this.piezas[i], dx = n.x - m.x, dy = n.y - m.y, d = Math.hypot(dx, dy) || 1;
      m.rotation += 1.4 * s;
      if (d < 34) {
        p.piezas++; p.juntadas++; Sonido.tocar('pieza'); this.brillo('brillo', m.x, m.y, { de: 0.15, a: 0.4, dura: 0.14, color: 0xffe07a });
        this.guardar(this.piezas, i);
        if (p.tiene('curaPieza') && Math.random() < 0.06 * p.tiene('curaPieza')) this.curar();
        if (p.regla === 'chatarra') {
          p.recalcularPiezas();
          if (++this.cuentaMisil >= p.clase.misilCada) { this.cuentaMisil = 0; this.nuevaBala('b_misil', n.x, n.y - 20, -Math.PI / 2, { v: 560, dano: p.clase.misil * p.poder * (1 + 0.15 * (p.oleada - 1)), giro: 4, explota: 95 * p.tamano, gorda: true, tipo: 'misil', color: 0xffa060, tam: 1.1 }); Sonido.tocar('d_misil'); }
        }
        this.refrescar(); continue;
      }
      if (d < iman || m.vel) { m.vel = Math.min(1100, m.vel + 1800 * s); m.x += dx / d * Math.min(d, m.vel * s); m.y += dy / d * Math.min(d, m.vel * s); }
      else m.y += (m.cae || CFG.piezas.caida) * (this.estado === 'cierre' ? 2.4 : 1) * s;
      if (m.y > this.H + 30) this.guardar(this.piezas, i);
    }
  }

  escudoListo() { return this.p.torretas.findIndex((t, i) => t && t.tipo === 'escudo' && this.escudos[i] <= 0); }

  recibirDano(dano) {
    const ganada = this.estado === 'botin';
    if (this.invulnerable > 0 || (this.estado !== 'pelea' && !ganada) || this.vencido) return false;
    const p = this.p, n = this.nave, e = this.escudoListo(), esquiva = e < 0 && Math.random() < p.esquiva;
    if (e >= 0) { this.escudos[e] = p.recargaEscudo(p.torretas[e]); this.onda(n.x, n.y, 75, 0x6fc8ff); }
    if (esquiva && p.regla === 'espectral') { this.doble = p.clase.dura; this.onda(n.x, n.y, 90, 0xc9b8ff); }
    const frena = e < 0 && !esquiva && this.cristal;
    if (frena) { this.cristal = false; this.onda(n.x, n.y, 110, 0xffa8e8); this.chispas(n.x, n.y, 16, 0xffc8f4); }
    let d = e >= 0 || esquiva || frena ? 0 : Partida.sortearDano(dano + p.tiene('maldito'), p.defensa);
    if (ganada) d = Math.min(d, p.hp - 1);
    this.dolio = d > 0; p.hp -= d; this.invulnerable = CFG.nave.invulnerable + 0.5 * p.tiene('sigilo');
    this.numero(n.x, n.y - 30, d ? '-' + d : '0', d ? 0xff8a9f : 0x9fc4ff, d > 1);   // 0 = lo frenó la defensa, la esquiva o el escudo
    Sonido.tocar(d ? 'dano' : 'freno');
    if (d) {
      this.golpeado = true;
      if (p.regla === 'cronos') { this.lento = p.clase.lento; this.onda(n.x, n.y, 420, 0xffe6a0, 0.6); }
      this.temblar(0.009, 140); this.golpeRojo.alpha = 0.75; this.chispas(n.x, n.y, 10, 0xff6a80); this.calor *= 0.5;
      if (p.regla === 'caparazon') this.explotar(n.x, n.y, 150 * p.tamano, (p.clase.onda + p.clase.ondaDefensa * p.defensa) * p.poder, false);
      if (p.tiene('pulso')) this.explotar(n.x, n.y, 140 * p.tamano, this.danoEfecto('pulso') * p.tiene('pulso'), false);
    }
    if (p.hp <= 0 && p.tiene('capsula') && !p.capsulaUsada) {
      p.capsulaUsada = true; p.hp = Math.ceil(p.hpMax / 2); this.invulnerable = 2.5;
      this.onda(n.x, n.y, 500, 0xffffff, 0.8); this.cartel('¡Cápsula de escape!', '#ffd84a'); Sonido.tocar('caja');
      while (this.balasEnemigas.length) this.guardar(this.balasEnemigas, 0);
    }
    this.refrescar();
    if (p.hp <= 0) p.revivida ? this.terminar(false) : this.caer();
    return true;
  }

  // ---------- Imágenes reutilizables ----------
  sacar(dibujo, x, y, capa) {
    const k = dibujo === 'ex_0' ? 'ex' : dibujo, l = this.libres[k] || (this.libres[k] = []);
    const o = l.pop() || Arte.imagen(this, 0, 0, dibujo);
    o.clave = k;
    return o.setPosition(x, y).setDepth(capa).setVisible(true).setAlpha(1).clearTint().setRotation(0).setBlendMode(0);
  }
  guardarImagen(o) { o.setVisible(false); (this.libres[o.clave] || (this.libres[o.clave] = [])).push(o); }
  guardar(lista, i) {
    const o = lista[i];
    lista[i] = lista[lista.length - 1]; lista.pop();
    this.guardarImagen(o); if (o.nombre && !o.nombre.startsWith('ex')) Arte.escalar(o, 1);
  }

  // ---------- Pausa y final ----------
  // extra: función que agrega dibujos debajo del detalle; alto = cuánto ocupan.
  ventana(tit, detalle, botones, alto = 0, extra) {
    const { W, H } = Pantalla, cont = this.add.container(0, 0).setDepth(50).setScale(this.k);
    const t = detalle ? texto(this, W / 2, 0, detalle, 28, CFG.color.suave).setOrigin(0.5, 0).setLineSpacing(6).setWordWrapWidth(620) : null, lineas = t ? t.height + 12 : 0;
    const paso = Math.min(108, (H - 170 - lineas - alto) / botones.length), total = lineas + alto + botones.length * paso + 128, y0 = Math.max(14, H / 2 - total / 2), cosas = [this.add.rectangle(W / 2, H / 2, W, H, 0x04060f, 0.8).setInteractive()];
    cosas.push(UI.caja(this, W / 2, y0 + total / 2, 684, total, { color: CFG.color.panelOscuro, alfa: 0.97, borde: 0x3d5a94 }));
    cosas.push(titulo(this, W / 2, y0 + 56, tit, 56));
    if (t) cosas.push(t.setY(y0 + 100));
    if (extra) cosas.push(...extra(y0 + 104 + lineas));
    botones.forEach(([r, f, anuncio], i) => cosas.push(...UI.boton(this, W / 2, y0 + 112 + lineas + alto + paso * (i + 0.5), 560, paso - 12, r, f, { principal: i === 0, anuncio, tam: 36 })));
    cont.add(cosas); cont.setAlpha(0); this.tweens.add({ targets: cont, alpha: 1, duration: 160 });
    return cont;
  }

  opciones() { return [['Reiniciar', () => this.scene.restart(this.eleccion)], ['Cambiar de nave', () => this.scene.start('Hangar')], ['Menú', () => this.scene.start('Menu')]]; }

  pausar(forzar) {
    if (Progreso.ensayo || this.estado === 'fin' || this.estado === 'tienda' || (forzar && this.pausado)) return;
    this.pausado = !this.pausado; this.dedo = null; Sonido.atenuar(this.pausado);
    if (this.pausado) this.abrirPausa(); else this.panel.destroy();
  }
  traducir() {   // cambió el idioma desde la pausa
    this.panel.destroy(); this.abrirPausa(); this.refrescar(); this.tOleada.setText(T('Oleada {0}', this.ola.n) + (this.p.infinito ? ' ∞' : ''));
  }
  abrirPausa() {
    this.panel = this.ventana('Pausa', 'La partida se guarda sola.\nSi salís, volvés al comienzo de esta oleada.', [['Continuar', () => this.pausar()], ['Opciones', () => this.scene.launch('Opciones')], ['Guardar y salir', () => this.scene.start('Menu')], ['Reiniciar', () => this.scene.restart(this.eleccion)]], UI.altoEstadisticas(this.p, 2) + 14, y => UI.estadisticas(this, 40, y, 640, this.p, 2));
  }

  // Lo que se abrió en la partida (textos y naves). Con muchas naves las muestra en dibujos, para que siempre entren los botones.
  premios(nov, cabe) {
    const naves = nov.filter(n => n.id), juntas = naves.length > 3 || nov.length * 40 + 20 > cabe;
    const t = nov.filter(n => !n.id || !juntas).map(n => n.id ? T('Nave nueva: {0}', n.nombre) : n);
    if (juntas && naves.length) t.push(T('Naves nuevas: {0}', naves.length));
    const libre = cabe - t.length * 40 - 20;
    let lado = 88, col = 7;
    const medir = () => { col = Math.floor(640 / lado); return Math.ceil(naves.length / col) * lado; };
    while (medir() > libre && lado > 48) lado -= 2;
    const grilla = juntas ? naves.slice(0, col * Math.max(1, Math.floor(libre / lado))) : [], filas = Math.ceil(grilla.length / col);
    return { alto: nov.length ? t.length * 40 + 20 + filas * lado : 0, dibujar: y => {
      const s = t.map((q, i) => UI.ajustado(this, Pantalla.W / 2, y + 22 + i * 40, '★ ' + q, 28, 630, CFG.color.oro, '800'));
      grilla.forEach((c, i) => {
        const f = Math.floor(i / col), n = Math.min(col, grilla.length - f * col), x = Pantalla.W / 2 + (i % col - (n - 1) / 2) * lado, yn = y + 8 + t.length * 40 + (f + 0.5) * lado;
        s.push(Arte.imagen(this, x, yn, 'brillo', lado / 80).setTint(c.color).setAlpha(0.3).setBlendMode(1), ...Arte.nave(this, x, yn, c.id, c.torretas, lado / 84));
      });
      return s;
    } };
  }

  seguirInfinito() {   // desde la victoria: la misma partida, sin final
    this.panel.destroy(); this.p.infinito = true; this.eleccion = { ...this.eleccion, infinito: true }; this.novedades = [];
    this.abrirTienda();
  }

  romper() {   // la nave explota y desaparece
    for (const o of this.partesNave()) o.setVisible(false);
    this.explosion(this.nave.x, this.nave.y, 120, this.p.clase.color); this.onda(this.nave.x, this.nave.y, 300, 0xffffff, 0.6); this.temblar(0.016, 400);
  }
  partesNave() { return [this.nave, this.halo, this.burbuja, ...(this.sombra ? [this.sombra] : []), ...this.fuegos, ...this.armas, ...this.modulos, ...this.satelites, ...this.cabezas.map(c => c.img), ...this.cuellos]; }

  // ---------- Revivir con un anuncio, una vez por partida ----------
  caer() {
    this.estado = 'fin'; this.caida = true; this.dedo = null; this.copia = Progreso.sacarPartida();
    this.avisos.clear(); this.barras.clear(); this.trazos.clear();
    Sonido.atenuar(true); Sonido.tocar('derrota'); this.romper();
    this.time.delayedCall(900, () => this.ofrecerRevivir());
  }
  ofrecerRevivir(aviso) {
    Anuncios.reponer();
    if (this.panel && this.panel.active) this.panel.destroy();
    this.panel = this.ventana('Nave destruida', (aviso ? T(aviso) + '\n' : '') + T('Oleada {0}. Mirá un anuncio y seguí desde acá,\ncon todo el HP. Una vez por partida.', this.p.oleada), [
      ['Revivir', async () => { const r = await Anuncios.ver(); if (r === 'cortado') this.ofrecerRevivir('Cerraste el anuncio antes de tiempo.'); else this.revivir(); }, true],
      ['Terminar partida', () => { this.panel.destroy(); Sonido.atenuar(false); this.terminar(false); }]]);
  }
  revivir() {
    const p = this.p, n = this.nave;
    this.panel.destroy(); this.caida = false; this.estado = 'pelea';
    p.revivida = true; p.hp = Math.ceil(p.hpMax * CFG.revivir.hp); this.invulnerable = CFG.revivir.invulnerable;
    Progreso.devolverPartida(this.copia);
    while (this.balasEnemigas.length) this.guardar(this.balasEnemigas, 0);
    while (this.minasEnemigas.length) this.guardar(this.minasEnemigas, 0);
    this.rayosActivos.length = 0; this.destino.x = n.x; this.destino.y = n.y;
    for (const o of this.partesNave()) o.setVisible(true);
    Sonido.atenuar(false); Sonido.tocar('caja'); this.onda(n.x, n.y, 500, 0xffffff, 0.8); this.cartel('¡De vuelta!', '#8df07a'); this.refrescar();
  }

  terminar(gano) {
    const p = this.p;
    if (gano) this.limpiarCampo();
    if (gano || p.oleada > CFG.oleadas.campana) Progreso.recordar(p);      // pasó la oleada 20: puede volver como sombra
    if (gano && p.infinito) { p.cofres.push(2); this.estado = 'cierre'; this.queda = 1.2; this.ola.final = false; this.cartel('¡Jefe vencido!', '#8df07a'); Sonido.tocar('oleada'); return; }
    Progreso.borrarPartida();
    Sonido.musica(null); if (!this.caida) Sonido.tocar(gano ? 'victoria' : 'derrota');
    this.limpiarSucesos(); this.oscuro = 0; if (this.noche) this.noche.setAlpha(0);
    this.estado = 'fin'; this.dedo = null; this.avisos.clear(); this.barras.clear(); this.trazos.clear();
    if (!gano && !this.caida) this.romper();
    for (const t of this.tGrandes) t.setText('');
    this.barrasGrandes.clear();
    const m = Math.floor(p.tiempo / 60), g = String(Math.floor(p.tiempo % 60)).padStart(2, '0');
    const botin = gano ? p.itemAlAzar(2) : null;    // lo que traía la caja del jefe final
    if (botin) p.sumarItem(botin);
    this.revisarLogros();
    if (gano) this.novedades.push(...Progreso.ganar(p)); else if (Progreso.anotarInfinito(p)) this.novedades.push(T('¡Récord en infinito: oleada {0}!', p.oleada));
    Progreso.guardar();
    const nov = this.novedades, detalle = `${T(p.clase.nombre)} · ${T(p.dif.nombre)}${p.infinito ? ' · ' + T('Infinito') : ''}\n${gano ? T('Superaste las 20 oleadas') : T('Llegaste a la oleada {0}', p.oleada)}\n${T('Nivel {0}     Destruidos: {1}     Tiempo: {2}', p.nivel, p.bajas, m + ':' + g)}`;
    const altoBotin = botin ? 232 : 0, premios = this.premios(nov, Pantalla.H - 580 - altoBotin - (gano ? 86 : 0)), botones = gano ? [['Seguir en infinito', () => this.seguirInfinito()], ...this.opciones()] : this.opciones();
    this.time.delayedCall(gano ? 300 : this.caida ? 50 : 900, () => { this.panel = this.ventana(gano ? '¡Victoria!' : 'Nave destruida', detalle, botones, altoBotin + premios.alto, y => {
      const s = botin ? UI.tarjeta(this, Pantalla.W / 2, y + 112, 620, 216, { rareza: botin.rareza - 1, icono: 'i_' + botin.id, nombre: botin.nombre, tipo: 'Estaba en la caja', lineas: Partida.lineasItem(botin) }) : [];
      return [...s, ...premios.dibujar(y + altoBotin)];
    }); });
  }
}
Object.getOwnPropertyNames(Efectos).forEach(k => Object.defineProperty(Juego.prototype, k, Object.getOwnPropertyDescriptor(Efectos, k)));
Object.assign(Juego.prototype, Invocaciones, Sucesos);
