// Sucesos de la oleada que no son capitanes: ayudas, peligros y apuestas. Valores en CFG.sucesos. Se suma a la escena Juego.
// Cada uno empieza con la función del mismo nombre que su clave en config.js; moverSucesos los lleva cuadro a cuadro.
window.Sucesos = {
  limpiarSucesos() {      // entre oleadas no queda nada
    for (const m of this.meteoros || []) this.guardarImagen(m);
    if (this.carga) this.guardarImagen(this.carga);
    this.meteoros = []; this.carga = null; this.portal = null; this.reloj = {}; for (const k of ['sobrecarga', 'meteoritos', 'apagon', 'tregua']) this.reloj[k] = 0;
    for (const e of this.enemigos) { e.presa = null; e.bando = 0; }
  },
  moverSucesos(s) {
    const q = this.reloj, pelea = this.estado === 'pelea';
    for (const k in q) if (q[k] > 0) q[k] -= s;
    if (pelea && q.sobrecarga > 0) { const n = this.nave; this.halo.setTint(0xffe04a).setAlpha(0.8); this.estela(n.x + Phaser.Math.Between(-20, 20), n.y + 10, 0xffe04a, 1); this.avisos.lineStyle(4, 0xffe04a, 0.85).beginPath().arc(n.x, n.y, 48 * this.grande, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q.sobrecarga / CFG.sucesos.sobrecarga.dura).strokePath(); if (q.sobrecarga <= s) this.halo.setTint(this.p.clase.color); }
    this.moverMeteoros(s, pelea); this.moverCarga(s); this.moverPortal(s, pelea); this.moverTregua(); this.moverApagon(s);
  },
  soltarPiezas(x, y, n) {
    const fila = Math.min(n, 7);
    for (let k = 0; k < n; k++) { const m = this.sacar(Math.random() < 0.5 ? 'pieza' : 'pieza2', Phaser.Math.Clamp(x + (k % 7 - (fila - 1) / 2) * 30, 20, this.W - 20), y + Math.floor(k / 7) * 30, 2); m.vel = 0; m.cae = 0; m.rotation = Math.random() * 6; Arte.escalar(m, 0.9); this.piezas.push(m); }
  },

  // ---------- A favor ----------
  // Naves aliadas que llegan desde atrás y pelean un rato al lado de la tuya. Viajan en la lista de aliados, sin torreta.
  refuerzos() {
    const q = CFG.sucesos.refuerzos, o = this.ola, otras = Phaser.Utils.Array.Shuffle(CFG.clases.filter(c => c.id !== this.p.clase.id && !c.grande)).slice(0, q.cuantos);
    otras.forEach((c, i) => {
      const a = this.sacar('nave_' + c.id, this.W * (i + 1) / (q.cuantos + 1), this.H + 60 + i * 50, 6);
      Object.assign(a, { torreta: -1, refuerzo: true, tipo: 'tiro', color: c.color, queda: q.dura + i * 0.4, hp: Math.round(q.hp * o.dano), dano: Math.max(1, q.dano * o.hp), vx: 0, vy: -500, reloj: 0.4 + i * 0.12, choque: 0, destello: 0, fase: Math.random() * 6, puesto: i });
      a.hpMax = a.hp; Arte.escalar(a, 0.82); this.aliados.push(a);
    });
    this.cartel('¡Refuerzos!', '#7fd0ff', 'Tres naves aliadas pelean a tu lado'); Sonido.tocar('nivel', 0.8); this.onda(this.W / 2, this.H, 320, 0x7fd0ff, 0.6);
  },
  moverRefuerzo(a, k, s) {
    const n = this.nave, q = CFG.sucesos.refuerzos, pelea = this.estado === 'pelea', blanco = pelea ? this.masCercano(a.x, a.y) : null, mitad = (q.cuantos - 1) / 2;
    a.fase += s; a.choque -= s; a.destello -= s; a.queda -= s; a.reloj -= s;
    const sale = a.queda <= 0 || this.estado === 'cierre', lado = a.puesto - mitad;
    let tx = Phaser.Math.Clamp(n.x + (lado ? lado * 150 : Math.sin(a.fase) * 40) + Math.sin(a.fase * 1.3) * 30, 40, this.W - 40), ty = Phaser.Math.Clamp(n.y - (lado ? 40 : 130) + Math.cos(a.fase * 1.1) * 26, 150, this.H - 60);
    if (sale) { tx = a.x; ty = -400; }
    const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy) || 1, v = Math.min(sale ? 900 : 560, d * 5), f = Math.min(1, 5 * s);
    a.vx += (dx / d * v - a.vx) * f; a.vy += (dy / d * v - a.vy) * f; a.x += a.vx * s; a.y += a.vy * s;
    a.rotation = Phaser.Math.Clamp(a.vx / 900, -0.4, 0.4); if (a.destello > 0) a.setTintFill(0xffffff); else a.setTint(0xb8e0ff);
    this.estela(a.x, a.y + 22, 0x6fd0ff, 0.7); this.avisos.lineStyle(2, 0x7fd0ff, 0.4).strokeCircle(a.x, a.y, 32);
    if (sale && a.y < -60) { this.guardar(this.aliados, k); return; }
    if (blanco && !sale && a.reloj <= 0) { a.reloj = q.dispara; this.nuevaBala('b_dron', a.x, a.y - 16, Math.atan2(blanco.y - a.y, blanco.x - a.x), { v: q.bala, dano: a.dano, color: 0x9fe8ff, tipo: 'dron' }); Sonido.tocar('d_centinela', 1.1, 0.5); }
    if (a.choque <= 0 && pelea) for (const e of this.enemigos) if (!e.muerto && !e.intangible && Math.hypot(e.x - a.x, e.y - a.y) < e.radio + 18) { a.choque = 0.5; this.herirAliado(a, e.dano); this.danar(e, a.dano * 2, { seco: true }); this.chispas(a.x, a.y, 5, 0x9fe8ff); break; }
    if (a.hp <= 0) this.caeAliado(k);
    else if (a.hp < a.hpMax) this.barras.fillStyle(0x0a0e1a, 0.8).fillRect(a.x - 20, a.y + 30, 40, 5).fillStyle(0x7fd0ff).fillRect(a.x - 20, a.y + 30, 40 * a.hp / a.hpMax, 5);
  },
  sobrecarga() { this.reloj.sobrecarga = CFG.sucesos.sobrecarga.dura; this.cartel('¡Sobrecarga!', '#ffe04a', T('Tus torretas disparan el doble por {0} s', CFG.sucesos.sobrecarga.dura)); Sonido.tocar('nivel', 1.3); this.onda(this.nave.x, this.nave.y, 220, 0xffe04a, 0.5); },

  // Un carguero aliado cruza la pantalla con enemigos detrás. Le pega todo lo que hay en el camino: balas, rayos, charcos, minas, meteoritos y choques. Si llega, deja una caja.
  carguero() {
    const q = CFG.sucesos.carguero, o = this.ola, lado = Math.random() < 0.5 ? 1 : -1, y = this.H * Phaser.Math.FloatBetween(0.36, 0.5), x = lado > 0 ? -80 : this.W + 80;
    const c = this.carga = this.sacar('carguero', x, y, 6); Arte.escalar(c, 0.62);
    Object.assign(c, { lado, y0: y, radio: 40, hp: Math.round(q.hp * o.dano), v: (this.W + 160) / q.dura, zona: 0, humo: 0, choques: new Map(), destello: 0, edad: 0, rotation: lado * Math.PI / 2 }); c.hpMax = c.hp;
    const n = Math.min(9, q.enemigos + Math.floor(this.p.oleada / 5));
    for (let i = 0; i < n; i++) { const e = this.crearEnemigo('perseguidor', x - lado * (70 + (i % 3) * 45), y + (i - (n - 1) / 2) * 46); e.presa = c; }
    this.cartel('¡Nave en apuros!', '#7fd0ff', 'Protegé al carguero hasta que cruce'); Sonido.tocar('aviso', 0.8);
  },
  moverCarga(s) {
    const c = this.carga; if (!c) return;
    c.edad += s; c.destello -= s; c.x += c.lado * c.v * s; c.y = c.y0 + Math.sin(c.edad * 1.4) * 14;
    if (c.destello > 0) c.setTint(0xffc4bc); else c.clearTint();
    for (const k of [-34, 0, 34]) this.estela(c.x - c.lado * 70, c.y + k, 0x6fd0ff, 0.8);
    c.zona -= s;
    for (const e of this.enemigos) if (!e.muerto && !e.intangible && !e.presa && this.tocaCarga(e.x, e.y, e.radio * 0.8) && !(c.choques.get(e) > c.edad)) { c.choques.set(e, c.edad + 0.6); this.golpearCarga(e.dano, e.x, e.y); }      // los que se lo llevan por delante
    const g = this.barras, u = Math.max(0, c.hp / c.hpMax);
    if (u < 0.55 && (c.humo -= s) <= 0) { c.humo = 0.05 + u * 0.25; const x = c.x + Phaser.Math.Between(-45, 45), y = c.y + Phaser.Math.Between(-20, 20); this.estela(x, y, u < 0.3 ? 0xff7a2a : 0x8a8f9c, 1.6); if (u < 0.3) this.chispas(x, y, 3, 0xffb04a); }      // echa humo, y después fuego
    g.fillStyle(0x05070f, 0.85).fillRect(c.x - 52, c.y - 66, 104, 12).fillStyle(u > 0.35 ? 0x5fd0ff : 0xff6a5a).fillRect(c.x - 50, c.y - 64, 100 * u, 8);
    const llego = c.lado > 0 ? c.x > this.W + 30 : c.x < -30;
    if (c.hp > 0 && !llego) return;
    if (llego) { this.soltarCaja(c.lado > 0 ? this.W - 80 : 80, c.y0); this.cartel('¡El carguero se salvó!', '#8df07a', 'Dejó una caja para vos'); Sonido.tocar('nivel'); }
    else { this.explosion(c.x, c.y, 110); this.onda(c.x, c.y, 240, 0xffb070, 0.5); this.temblar(0.008, 260); this.cartel('El carguero cayó', '#ffb48a'); Sonido.tocar('explosion'); }
    for (const e of this.enemigos) if (e.presa === c) this.soltarPresa(e);
    this.guardarImagen(c); this.carga = null;
  },
  // Su cuerpo es un rectángulo acostado. r = tamaño de lo que lo toca.
  tocaCarga(x, y, r) { const c = this.carga; return !!c && c.hp > 0 && Math.abs(x - c.x) < 62 + r && Math.abs(y - c.y) < 34 + r; },
  golpearCarga(dano, x, y) {
    const c = this.carga; c.hp -= Math.max(1, dano); c.destello = 0.05; this.chispas(x, y, 5, 0xffb06a); Sonido.tocar('impacto', 0.7);
  },
  soltarPresa(e) { e.presa = null; e.bando = 0; e.reloj = 1; },

  // ---------- En contra ----------
  meteoritos() { const q = CFG.sucesos.meteoritos; this.reloj.meteoritos = q.dura; this.proximaRoca = 0.6; this.cuentaRocas = 0; this.cartel('¡Lluvia de meteoritos!', '#ffb06a', 'También dañan a los enemigos'); Sonido.tocar('alarma', 1.2, 0.8); },
  moverMeteoros(s, pelea) {
    const q = CFG.sucesos.meteoritos, g = this.avisos, rojo = CFG.color.peligro, n = this.nave;
    if (pelea && this.reloj.meteoritos > 0 && (this.proximaRoca -= s) <= 0) {
      this.proximaRoca = q.cada * Phaser.Math.FloatBetween(0.8, 1.2);
      const r = Phaser.Math.Between(...q.radio), m = this.sacar('meteoro', this.cuentaRocas++ % 3 ? Phaser.Math.Between(r, this.W - r) : Phaser.Math.Clamp(n.x, r, this.W - r), -r - 20, 8);
      Object.assign(m, { r, espera: q.aviso, v: q.velocidad * Phaser.Math.FloatBetween(0.9, 1.15), gira: Phaser.Math.FloatBetween(-2.5, 2.5), tocados: [] }); Arte.escalar(m, r / 33); this.meteoros.push(m);
    }
    for (let i = this.meteoros.length - 1; i >= 0; i--) {
      const m = this.meteoros[i]; let fin = false;
      if (m.espera > 0) {
        const u = 1 - (m.espera -= s) / q.aviso;
        g.fillStyle(rojo, 0.07 + 0.09 * u).fillRect(m.x - m.r, 0, m.r * 2, this.H).fillStyle(rojo, 0.85).fillRect(m.x - m.r, 0, 3, this.H * u).fillRect(m.x + m.r - 3, 0, 3, this.H * u).fillStyle(0x05070f, 0.7).fillTriangle(m.x - 34, 122, m.x + 34, 122, m.x, 182).fillStyle(rojo, 0.95).fillTriangle(m.x - 27, 126, m.x + 27, 126, m.x, 174);
        continue;
      }
      m.y += m.v * s; m.rotation += m.gira * s; this.estela(m.x, m.y - m.r, 0xff8a3a, m.r / 16);
      if (m.y < n.y) g.fillStyle(rojo, 0.09).fillRect(m.x - m.r, m.y, m.r * 2, this.H - m.y);
      for (const e of this.enemigos) if (!e.muerto && !e.intangible && !m.tocados.includes(e) && Math.hypot(e.x - m.x, e.y - m.y) < e.radio + m.r) { m.tocados.push(e); this.danar(e, (e.grande ? q.danoJefe : q.dano) * this.ola.hp, { seco: true }); this.chispas(e.x, e.y, 6, 0xffb06a); }
      if (this.carga && !m.tocados.includes(this.carga) && this.tocaCarga(m.x, m.y, m.r * 0.8)) { m.tocados.push(this.carga); this.golpearCarga(3 * this.ola.dano, m.x, m.y); this.explosion(m.x, m.y, m.r); }
      for (const a of this.aliados) if (!m.tocados.includes(a) && Math.hypot(a.x - m.x, a.y - m.y) < 16 + m.r) { m.tocados.push(a); this.herirAliado(a, 2 * this.ola.dano); }
      if (Math.hypot(n.x - m.x, n.y - m.y) < m.r * 0.85 + this.p.radio && this.recibirDano(q.golpe * this.ola.dano)) { fin = true; this.explosion(m.x, m.y, m.r * 1.6, 0xffa060); Sonido.tocar('explosion'); }
      if (this.estado === 'fin') return;
      if (fin || m.y > this.H + m.r + 20) { this.meteoros.splice(i, 1); this.guardarImagen(m); }
    }
  },

  // Oscuridad: solo se ve cerca de la nave. Los disparos, los avisos y los ojos de los enemigos siguen brillando.
  apagon() { this.reloj.apagon = CFG.sucesos.apagon.dura; this.cartel('¡Apagón!', '#a8b4d8', 'Los disparos siguen brillando'); Sonido.tocar('agujero', 0.7); },
  crearNoche() {
    if (!this.textures.exists('noche')) {
      const t = this.textures.createCanvas('noche', 512, 512), c = t.getContext(), d = c.createRadialGradient(256, 256, 0, 256, 256, 256);
      d.addColorStop(0, 'rgba(2,3,10,0)'); d.addColorStop(0.09, 'rgba(2,3,10,0)'); d.addColorStop(0.2, 'rgba(2,3,10,1)'); d.addColorStop(1, 'rgba(2,3,10,1)');
      c.fillStyle = d; c.fillRect(0, 0, 512, 512); t.refresh();
    }
    return this.add.image(0, 0, 'noche').setDepth(8.5).setDisplaySize(this.H * 2.2, this.H * 2.2).setAlpha(0);
  },
  moverApagon(s) {
    const hay = this.reloj.apagon > 0 && this.estado === 'pelea';
    if (!hay && !this.oscuro) return;
    if (!this.noche || !this.noche.scene) this.noche = this.crearNoche();
    this.oscuro = Phaser.Math.Clamp((this.oscuro || 0) + (hay ? 1.6 : -1.6) * s, 0, 1);
    this.noche.setPosition(this.nave.x, this.nave.y).setAlpha(this.oscuro * 0.96); this.avisos.setDepth(this.oscuro ? 8.7 : 1);
    if (this.oscuro) for (const e of this.enemigos) {
      if (e.muerto || e.intangible) continue;
      const c = Math.cos(e.rotation), q = Math.sin(e.rotation), r = e.radio * 0.35, t = Math.max(3, e.radio * 0.13);
      for (const k of [-1, 1]) { const x = e.x + c * r - q * r * k, y = e.y + q * r + c * r * k; this.avisos.fillStyle(0xff2a3a, 0.3 * this.oscuro).fillCircle(x, y, t * 2.2).fillStyle(0xff5a5a, this.oscuro).fillCircle(x, y, t); }
    }
    if (!this.oscuro) this.noche.setAlpha(0);
  },

  // ---------- Apuestas ----------
  // Un enemigo con precio: triple de piezas si cae a tiempo. Si escapa, vuelve más fuerte la oleada siguiente.
  recompensa() {
    const q = CFG.sucesos.recompensa, nivel = this.p.buscado || 0, e = this.crearEnemigo('tirador', Phaser.Math.Between(120, this.W - 120), -50);
    this.p.buscado = 0; e.marca = q.dura; e.nivelMarca = nivel; e.hp = e.hpMax = Math.round(e.hpMax * q.hp * (1 + q.crece * nivel)); e.dano *= 1 + 0.25 * nivel; e.y0 = this.H * 0.22; Arte.escalar(e, 1.3); e.radio *= 1.25; e.tinte = 0xffd84a;
    this.cartel(nivel ? '¡Volvió el buscado!' : '¡Se busca!', '#ffd84a', T('Triple de piezas si cae en {0} s', q.dura)); Sonido.tocar('caja', 0.8);
  },
  cobrarMarca(e) {
    const q = CFG.sucesos.recompensa, n = Math.round(3 * (q.piezas + q.sube * Math.min(this.p.oleada, 30)) * (1 + 0.5 * e.nivelMarca));
    this.soltarPiezas(e.x, e.y, n); this.cartel('¡Recompensa cobrada!', '#ffd84a'); Sonido.tocar('caja'); this.onda(e.x, e.y, 200, 0xffd84a, 0.5);
  },
  escaparMarca(e) { this.p.buscado = Math.min(3, e.nivelMarca + 1); this.quitar(e); this.cartel('El buscado escapó', '#ffb48a', 'Vuelve más fuerte en la próxima oleada'); },

  // Un portal que se puede ignorar. Al entrar salen enemigos; el último deja una caja mejor.
  abrirPortal() {
    const n = this.nave; let x, y, k = 0;
    do { x = Phaser.Math.Between(90, this.W - 90); y = Phaser.Math.Between(Math.round(this.H * 0.28), Math.round(this.H * 0.78)); } while (Math.hypot(x - n.x, y - n.y) < 260 && ++k < 40);
    this.portal = { x, y, queda: CFG.sucesos.portal.dura, edad: 0 };
    this.cartel('Portal inestable', '#d08aff', 'Entrá si te animás: enemigos y una caja mejor'); Sonido.tocar('agujero');
  },
  moverPortal(s, pelea) {
    const o = this.portal; if (!o) return;
    o.queda -= s; o.edad += s;
    const g = this.avisos, t = o.edad, R = 50 * Math.min(1, o.edad * 3, Math.max(0, o.queda) * 3), late = o.queda < 2.5 ? 0.5 + 0.5 * Math.abs(Math.sin(t * 9)) : 1;
    g.fillStyle(0x9a4aff, 0.12).fillCircle(o.x, o.y, R * 1.7).fillStyle(0x1a0633, 0.95).fillCircle(o.x, o.y, R).fillStyle(0x6a2ad0, 0.5).fillCircle(o.x, o.y, R * 0.6);
    for (let k = 0; k < 5; k++) { const a = t * (2.2 + k * 0.7) + k * 1.3; g.lineStyle(6 - k, [0xb46aff, 0xff7ae0, 0x7fd8ff, 0xd9a0ff, 0xffffff][k], 0.9 * late).beginPath().arc(o.x, o.y, R * (1.12 - k * 0.2), a, a + 3.6).strokePath(); }
    g.lineStyle(4, 0xffffff, 0.8).beginPath().arc(o.x, o.y, R * 1.45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, o.queda) / CFG.sucesos.portal.dura).strokePath();
    if (pelea && o.queda > 0 && Math.hypot(this.nave.x - o.x, this.nave.y - o.y) < 52) { this.portal = null; this.entrarPortal(o); }
    else if (o.queda <= 0 || !pelea) this.portal = null;
  },
  entrarPortal(o) {
    const q = CFG.sucesos.portal, tipos = this.ola.tipos.filter(t => ['perseguidor', 'blindado', 'divisor', 'espectro'].includes(t)), n = Math.min(12, q.enemigos + Math.floor(this.p.oleada / 4));
    this.invulnerable = Math.max(this.invulnerable, 1.3); this.onda(o.x, o.y, 340, 0xb46aff, 0.6); this.temblar(0.008, 300); Sonido.tocar('alarma', 1.3, 0.8);
    for (let i = 0; i < n; i++) { const e = this.crearEnemigo(Phaser.Utils.Array.GetRandom(tipos), Phaser.Math.Clamp(this.W * (i + 0.5) / n, 40, this.W - 40), Math.max(60, o.y - 330 - (i % 2) * 70)); e.portal = true; e.tinte = 0xd6a0ff; this.brillo('brillo', e.x, e.y, { de: 0.2, a: 1.4, dura: 0.35, color: 0xb46aff }); }
    this.cartel('¡Vienen del portal!', '#d08aff', 'Destruilos a todos para ganar la caja');
  },
  revisarPortal(e) {      // cayó uno del portal: si era el último, deja la caja
    if (this.enemigos.some(o => o.portal && !o.muerto) || this.regresos.some(r => r.portal)) return;
    this.soltarCaja(e.x, e.y, 2); this.cartel('¡Caja del portal!', '#d08aff', 'Trae un objeto épico o mejor');
  },

  // Dos grupos enemigos se pelean entre ellos. Los que quedan siguen con la nave.
  tregua() {
    const q = CFG.sucesos.tregua, n = Math.min(8, q.cada + Math.floor(this.p.oleada / 6)), tipos = this.ola.tipos.filter(t => ['perseguidor', 'blindado'].includes(t));
    this.reloj.tregua = q.dura;
    for (const b of [1, 2]) for (let i = 0; i < n; i++) { const e = this.crearEnemigo(Phaser.Utils.Array.GetRandom(tipos), b === 1 ? -30 - (i % 2) * 40 : this.W + 30 + (i % 2) * 40, 170 + i * this.H * 0.3 / n); e.bando = b; e.tinte = b === 1 ? 0x7fb4ff : 0xffa85a; e.reloj = 0.8 + Math.random() * 0.6; }
    this.cartel('¡Tregua rota!', '#ffb06a', 'Los enemigos se pelean entre ellos'); Sonido.tocar('aviso', 1.2);
  },
  moverTregua() {
    const L = this.enemigos.filter(e => e.bando && !e.muerto); if (!L.length) return;
    for (const e of L) {
      if (e.presa && !e.presa.muerto && this.reloj.tregua > 0) continue;
      let m = null, d = 1e9; if (this.reloj.tregua > 0) for (const o of L) { if (o.bando === e.bando || o.muerto) continue; const q = Math.hypot(o.x - e.x, o.y - e.y); if (q < d) { d = q; m = o; } }
      if (m) e.presa = m; else this.soltarPresa(e);
    }
  },
  // Un enemigo le pega a su presa: el carguero o uno del otro bando
  golpearPresa(e) {
    const o = e.presa; if (o !== this.carga) o.destello = 0.09; this.chispazos.push({ x: e.x, y: e.y, x2: o.x, y2: o.y, vida: 0.12, color: e.bando === 1 ? 0x7fb4ff : 0xffa85a }); this.chispas(o.x, o.y, 3, 0xffc080);
    if (o === this.carga) { this.golpearCarga(e.dano, o.x, o.y); return; }
    o.hp -= o.hpMax * CFG.sucesos.tregua.golpe;
    if (o.hp <= 0) { o.muerto = true; this.explosion(o.x, o.y, o.radio * 1.35); this.soltarPiezas(o.x, o.y, 1); Sonido.tocar('romper'); }
  }
};
