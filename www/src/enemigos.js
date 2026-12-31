// Comportamiento de cada enemigo. e = enemigo, j = escena del juego, s = segundos del cuadro.
// e.cfg = sus valores en config.js, e.dano = su daño ya con la oleada, e.radio = su tamaño, e.y0 = altura a la que se queda.
// e.desviado = ya chocó con la nave: deja de buscarla y sigue de largo.
const ABAJO = Math.PI / 2, HACIA = (e, j, dy = 0) => { const o = e.grande || e.turno > 1 ? j.nave : j.aliados.find(a => a.refuerzo) || j.nave; return Math.atan2(o.y - e.y - dy, o.x - e.x); };      // con refuerzos, la mitad les tira a ellos
window.IA = {
  // Baja (o sube, si está volviendo) y corrige de a poco hacia la nave.
  perseguidor(e, j, s) {
    const v = e.cfg.velocidad;
    e.y += v * 1.25 * s * (e.sube ? -1 : 1);
    const d = e.desviado ? Phaser.Math.Clamp(e.rx / 150, -1.6, 1.6) : Phaser.Math.Clamp(j.nave.x - e.x, -1, 1);
    if (!e.desviado) e.x += d * v * 0.55 * s;
    e.rotation = (e.sube ? -ABAJO : ABAJO) - d * 0.22 * (e.sube ? -1 : 1);
  },
  blindado(e, j, s) { IA.perseguidor(e, j, s); },
  divisor(e, j, s) { const r = e.rotation; IA.perseguidor(e, j, s); e.rotation = r + 1.6 * s; },

  // Baja en zigzag, en grupo y muy rápido.
  enjambre(e, j, s) {
    e.reloj += s;
    e.y += e.cfg.velocidad * s;
    e.x += Math.cos(e.reloj * 5) * 120 * s + (e.desviado ? 0 : Phaser.Math.Clamp(j.nave.x - e.x, -1, 1) * 40 * s);
    e.rotation = ABAJO - Math.cos(e.reloj * 5) * 0.35;
  },

  // Se queda arriba, avisa y dispara hacia la nave. El artillero tira en abanico; el francotirador marca una línea y dispara por ahí.
  tirador(e, j, s) {
    const c = e.cfg, apunta = !(c.laser && e.estado === 'aviso');
    if (apunta) e.rotation = HACIA(e, j);
    if (e.estado !== 'aviso') IA.pasear(e, j, s);
    e.reloj -= s;
    if (e.reloj > 0 || !e.dentro) return;
    if (e.estado === 'aviso') {
      const n = c.balas || 1, a = e.rotation;
      for (let i = 0; i < n; i++) j.balaEnemiga(e.x + Math.cos(a) * 28, e.y + Math.sin(a) * 28, a + (i - (n - 1) / 2) * 0.3, c.bala, e.dano);
      e.estado = 'mover'; e.reloj = c.dispara;
    } else { e.estado = 'aviso'; e.reloj = c.aviso; }
  },
  artillero(e, j, s) { IA.tirador(e, j, s); },
  francotirador(e, j, s) { IA.tirador(e, j, s); },

  // Va contra su presa (el carguero o uno del otro bando), se queda cerca y le pega.
  cazar(e, j, s) {
    const o = e.presa, dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy) || 1, lejos = e.radio + (o.radio || 24) + 40, a = Math.atan2(dy, dx), v = e.cfg.velocidad * 1.15 * Phaser.Math.Clamp((d - lejos) / 40, -0.6, 1);
    e.x += Math.cos(a) * v * s - Math.sin(a) * e.lado * 40 * s; e.y += Math.sin(a) * v * s + Math.cos(a) * e.lado * 40 * s;
    e.rotation = Phaser.Math.Angle.RotateTo(e.rotation, a, 6 * s); e.reloj -= s;
    if (d < lejos + 50 && e.reloj <= 0) { e.reloj = 0.9; j.golpearPresa(e); }
  },
  // El buscado: dispara como un tirador, con el contador a la vista. Al terminarse, escapa.
  buscado(e, j, s) {
    const g = j.avisos, R = e.radio + 16, u = Math.max(0, e.marca / CFG.sucesos.recompensa.dura);
    e.marca -= s;
    if (e.marca <= 0) { e.estado = 'mover'; e.rotation = -ABAJO; e.y -= 700 * s; j.estela(e.x, e.y + e.radio, 0xffd84a, 1.2); if (e.y < -80) j.escaparMarca(e); return; }
    IA.tirador(e, j, s);
    g.lineStyle(7, 0x05070f, 0.6).strokeCircle(e.x, e.y, R).lineStyle(5, u < 0.35 ? 0xff5a4a : 0xffd84a, 0.95).beginPath().arc(e.x, e.y, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * u).strokePath();
    for (let k = 0; k < 4; k++) { const a = k * ABAJO, c = Math.cos(a), q = Math.sin(a); g.lineStyle(4, 0xffd84a, 0.95).lineBetween(e.x + c * (R - 6), e.y + q * (R - 6), e.x + c * (R + 12), e.y + q * (R + 12)); }
  },

  // Va de lado a lado dejando minas que caen despacio.
  minero(e, j, s) {
    IA.pasear(e, j, s);
    e.rotation += 1.5 * s; e.reloj -= s;
    if (e.reloj <= 0 && e.dentro) { e.reloj = e.cfg.mina; j.minaEnemiga(e.x, e.y + 20, e.cfg.danoMina * e.dano / e.cfg.dano); }
  },

  // Cura a los que tiene cerca. Conviene destruirlo primero.
  reparador(e, j, s) {
    IA.pasear(e, j, s);
    e.rotation += 0.8 * s; e.reloj -= s;
    const curar = e.reloj <= 0;
    if (curar) e.reloj = 1;
    for (const o of j.enemigos) {
      if (o === e || o.muerto || o.hp >= o.hpMax || o.grande || Math.hypot(o.x - e.x, o.y - e.y) > e.cfg.alcance) continue;
      j.avisos.lineStyle(7, 0x7dff6a, 0.22).lineBetween(e.x, e.y, o.x, o.y).lineStyle(2, 0xe8ffe0, 0.8).lineBetween(e.x, e.y, o.x, o.y);
      if (curar) o.hp = Math.min(o.hpMax, o.hp + Math.ceil(o.hpMax * e.cfg.cura));
    }
  },

  // Se alinea con la nave, marca una línea y se lanza.
  embestidor(e, j, s) {
    const c = e.cfg;
    e.rotation = e.sube ? -ABAJO : ABAJO; e.reloj -= s;
    if (e.estado === 'aviso') { if (e.reloj <= 0) e.estado = 'embiste'; }
    else if (e.estado === 'embiste') { e.y += c.embestida * s * (e.sube ? -CFG.regreso.embestida : 1); j.estela(e.x, e.y - 20, 0xff8a5a); }
    else {
      if (e.y < e.y0) e.y += c.velocidad * 1.6 * s;
      const falta = j.nave.x - e.x;
      e.x += Phaser.Math.Clamp(falta / 20, -1, 1) * c.velocidad * 1.3 * s;
      if (e.y >= e.y0 && (Math.abs(falta) < 30 || e.reloj < -2.5)) { e.estado = 'aviso'; e.reloj = c.aviso; }
    }
  },

  // Corre hacia la nave y, al llegar cerca, se enciende y explota en un círculo de balas.
  kamikaze(e, j, s) {
    const c = e.cfg, a = HACIA(e, j);
    e.rotation += 3 * s;
    if (e.estado === 'mecha') {
      e.reloj -= s; j.avisos.fillStyle(CFG.color.peligro, 0.18).fillCircle(e.x, e.y, 95).lineStyle(4, CFG.color.peligro, 0.9).strokeCircle(e.x, e.y, 95 * (1 - Math.max(0, e.reloj) / c.mecha));
      if (e.reloj <= 0) { j.reventar(e); }
      return;
    }
    e.x += Math.cos(a) * c.velocidad * s; e.y += Math.sin(a) * c.velocidad * s;
    if (e.dentro && Math.hypot(j.nave.x - e.x, j.nave.y - e.y) < 105) { e.estado = 'mecha'; e.reloj = c.mecha; }
  },

  // Persigue y cada tanto se vuelve intangible: ahí no recibe ni hace daño.
  espectro(e, j, s) {
    const c = e.cfg, a = HACIA(e, j);
    e.reloj -= s;
    if (e.reloj <= 0) { e.intangible = !e.intangible; e.reloj = e.intangible ? c.oculto : c.visible; }
    e.transparente = Phaser.Math.Linear(e.transparente ?? 1, e.intangible ? 0.16 : 1, Math.min(1, 9 * s));
    if (e.desviado) { e.soltado -= s; if (e.soltado <= 0) e.desviado = false; }      // tras chocar sigue recto un momento y vuelve a buscarla
    else e.rotation = Phaser.Math.Angle.RotateTo(e.rotation, a, 2.6 * s);
    const v = c.velocidad * (e.intangible ? 1.35 : 1);
    e.x += Math.cos(e.rotation) * v * s; e.y += Math.sin(e.rotation) * v * s;
  },

  // Choque con la nave: sale despedido hacia un costado, sin saltos, y ya no la persigue en esta pasada.
  rebotar(e, j) {
    const n = j.nave, dx = e.x - n.x, dy = e.y - n.y;
    let lado = Math.abs(dx) > 3 ? Math.sign(dx) : Math.random() < 0.5 ? -1 : 1;
    if (e.x < 80) lado = 1; else if (e.x > j.W - 80) lado = -1;      // contra el borde, hacia adentro
    e.rx = lado * 430; e.ry = Phaser.Math.Clamp(dy * 5, -170, 170);
    e.desviado = true; e.soltado = 1; e.lado = lado;
    if (e.tipo === 'espectro') e.rotation = Math.atan2(Math.sin(e.rotation), lado * 1.2);
  },
  empujar(e, j, s) {      // el impulso del rebote se va apagando
    if (!e.rx && !e.ry) return;
    e.x = Phaser.Math.Clamp(e.x + e.rx * s, 24, j.W - 24); e.y += e.ry * s;
    const f = Math.exp(-3.2 * s); e.rx *= f; e.ry *= f;
    if (Math.abs(e.rx) < 6) e.rx = e.ry = 0;
  },

  pasear(e, j, s) {
    if (e.y < e.y0) e.y += e.cfg.velocidad * 1.5 * s;
    e.x += e.lado * e.cfg.velocidad * s;
    if (e.x < 60) e.lado = 1; else if (e.x > j.W - 60) e.lado = -1;
  },

  // ---------- Capitanes y jefes ----------
  // Todos entran, van de lado a lado y repiten una lista de ataques. Cada ataque: [cuántos pasos, segundos entre pasos, qué hace en cada paso].
  grande(e, j, s, altura, ataques) {
    const c = e.cfg, furia = e.furioso = j.p.dif.furia || e.hp < e.hpMax / 2;
    if (e.y < altura && !e.libre) { e.y += 150 * s; return; }
    e.llegando = false;
    if (!e.quietoAhora) { e.x += e.lado * c.velocidad * (furia ? 1.35 : 1) * s; const m = e.radio + 40; if (e.x < m) e.lado = 1; else if (e.x > j.W - m) e.lado = -1; }
    e.reloj -= s;
    if (e.reloj > 0) return;
    if (!e.pasos) { e.turno = (e.turno + 1 + (Math.random() < 0.3 ? 1 : 0)) % ataques.length; e.pasos = e.total = ataques[e.turno][0]; }
    const [, cada, hacer] = ataques[e.turno];
    e.pasos--; hacer(e.total - 1 - e.pasos, furia);
    e.reloj = e.pasos ? cada : c.pausa * (furia ? 0.65 : 1) * IA.suave(e, j);
  },
  suave(e, j) { return e.grupo === 'emboscadores' && j.p.oleada < 6 ? CFG.oleadas.emboscada.suave : 1; },

  capitan(e, j, s) {
    e.rotation = ABAJO;
    IA.grande(e, j, s, 270, [
      [6, 0.18, () => { const a = HACIA(e, j, 40); for (const d of [-34, 34]) j.balaEnemiga(e.x + d, e.y + 34, a, e.cfg.bala * 1.15, e.dano); }],
      [2, 0.6, i => { for (let k = 0; k < 14; k++) j.balaEnemiga(e.x, e.y, (k + i * 0.5) * Math.PI / 7, e.cfg.bala * 0.7, e.dano); }],
      [1, 0, () => { for (let k = -2; k <= 2; k++) j.crearEnemigo('enjambre', Phaser.Math.Clamp(e.x + k * 40, 40, j.W - 40), e.y + 60); }]
    ]);
  },

  espina(e, j, s) {
    e.rotation += 1.3 * s;
    IA.grande(e, j, s, 270, [
      [26, 0.09, i => { for (const k of [0, Math.PI]) j.balaEnemiga(e.x, e.y, i * 0.42 + k, e.cfg.bala, e.dano); }],
      [5, 0.22, () => j.minaEnemiga(Phaser.Math.Between(60, j.W - 60), e.y + Phaser.Math.Between(0, 90), 2 * e.dano)],
      [3, 0.5, i => { for (let k = 0; k < 10; k++) j.balaEnemiga(e.x, e.y, e.rotation + k * Math.PI / 5 + i * 0.3, e.cfg.bala * 0.85, e.dano); }]
    ]);
  },

  // Embiste hasta el fondo, suelta un círculo de balas y vuelve a subir.
  ariete(e, j, s) {
    const c = e.cfg, furia = e.furioso = j.p.dif.furia || e.hp < e.hpMax / 2;
    e.rotation = ABAJO; e.reloj -= s;
    if (e.y < 230 && e.estado === 'mover') { e.y += 170 * s; return; }
    e.llegando = false;
    if (e.estado === 'aviso') { if (e.reloj <= 0) e.estado = 'embiste'; }
    else if (e.estado === 'embiste') {
      e.y += c.embestida * s; j.estela(e.x, e.y - 50, 0xff6a4a, 1.8);
      if (e.y > j.H - 130) { e.estado = 'vuelve'; j.temblar(0.012, 220); j.onda(e.x, e.y + 40, 170, 0xff9a6a); Sonido.tocar('explosion'); for (let k = 0; k < (furia ? 14 : 10); k++) j.balaEnemiga(e.x, e.y, Math.PI + k * Math.PI / ((furia ? 14 : 10) - 1), c.bala, e.dano / 3); }
    } else if (e.estado === 'vuelve') { e.y -= 420 * s; if (e.y <= 235) { e.estado = 'mover'; e.reloj = c.pausa * (furia ? 0.5 : 1); } }
    else {
      const f = j.nave.x - e.x; e.x += Phaser.Math.Clamp(f / 30, -1, 1) * c.velocidad * (furia ? 1.4 : 1) * s;
      if (e.reloj <= 0 && Math.abs(f) < 40) { e.estado = 'aviso'; e.reloj = c.aviso * (furia ? 0.75 : 1); }
    }
  },

  // ---------- Emboscadores ----------
  // Suben desde atrás, dan la vuelta arriba y no paran de moverse. Nunca se quedan justo delante de la nave. Devuelve false mientras entra.
  movil(e, j, s) {
    const c = e.cfg, m = e.radio + 16, furia = e.furioso = j.p.dif.furia || e.hp < e.hpMax / 2, v = c.velocidad * (furia ? 1.25 : 1);
    e.libre = e.quietoAhora = true;
    if (e.llegando) {
      e.rotation = -ABAJO; e.y -= 700 * s; j.estela(e.x, e.y + e.radio, 0xff8a5a, 1.6);
      if (e.y > 240) return false;
      e.llegando = false; e.reloj = 0.7; e.vy = -300;
    }
    e.cambia -= s;
    if (e.cambia <= 0) {
      e.cambia = Phaser.Math.FloatBetween(0.8, 1.4); let k = 0;
      do e.nx = Phaser.Math.Between(m, j.W - m); while (++k < 25 && (Math.abs(e.nx - e.x) < 130 || Math.abs(e.nx - j.nave.x) < 100));
      e.ny = Phaser.Math.Between(225, Math.round(j.H * 0.38));
    }
    const dx = e.nx - e.x, dy = e.ny - e.y, d = Math.hypot(dx, dy) || 1, q = Math.min(v, d * 4), f = Math.min(1, 5 * s);
    e.vx += (dx / d * q - e.vx) * f; e.vy += (dy / d * q - e.vy) * f; e.x += e.vx * s; e.y += e.vy * s;
    e.rotation = Phaser.Math.Angle.RotateTo(e.rotation, ABAJO - Phaser.Math.Clamp(e.vx / 700, -0.45, 0.45), 7 * s);
    return true;
  },

  // Charcos que queman: donde está la nave y en la línea de tiro cómoda, justo debajo de ella.
  vibora(e, j, s) {
    const r = e.cfg.zona;
    if (IA.movil(e, j, s)) IA.grande(e, j, s, 0, [
      [3, 0.6, () => j.charco(j.nave.x, j.nave.y, r, e.dano)],
      [3, 0.16, i => j.charco(e.x, e.y + 190 + i * 150, r * 0.95, e.dano)],
      [3, 0.4, () => { const a = HACIA(e, j, 40); for (let k = -2; k <= 2; k++) j.balaEnemiga(e.x, e.y + 40, a + k * 0.24, e.cfg.bala, e.dano); }],
      [5, 0.14, i => j.charco((i + 0.5) * j.W / 5, j.nave.y + (i % 2 ? 70 : -70), r * 0.8, e.dano)]
    ]);
  },

  // Rayos en su propia columna, sobre la nave y de lado a lado.
  trueno(e, j, s) {
    const d = e.cfg.rayo * e.dano;
    if (IA.movil(e, j, s)) IA.grande(e, j, s, 0, [
      [3, 0.6, i => j.rayo(i % 2 ? j.nave.x : e.x, d)],
      [2, 0.8, () => j.rayoCruzado(Phaser.Math.Clamp(j.nave.y, 130, j.H - 60), d)],
      [1, 0, () => { j.rayo(j.nave.x, d); j.rayoCruzado(Phaser.Math.Clamp(j.nave.y, 130, j.H - 60), d); }],
      [5, 0.2, () => { for (const k of [-29, 29]) j.balaEnemiga(e.x + k, e.y + 50, Math.atan2(j.nave.y - e.y - 50, j.nave.x - e.x - k), e.cfg.bala, e.dano); }]
    ]);
  },

  // Redes de balas que se quedan flotando y cierran el paso.
  arana(e, j, s) {
    const jaula = () => {      // rodea a la nave y deja una salida
      const n = j.nave, sale = Math.random() * 6.28;
      for (let k = 0; k < 10; k++) { const a = sale + 0.75 + k * 4.78 / 9, x = n.x + Math.cos(a) * 135, y = n.y + Math.sin(a) * 135, t = 0.7; j.balaEnemiga(e.x, e.y + 20, Math.atan2(y - e.y - 20, x - e.x), Math.hypot(x - e.x, y - e.y - 20) / t, e.dano, false, t, 2.6); }
    };
    if (IA.movil(e, j, s)) IA.grande(e, j, s, 0, [
      [2, 0.7, i => { for (let k = 0; k < 9; k++) j.balaEnemiga(e.x, e.y + 20, ABAJO + (k - 4) * 0.27 + i * 0.13, 430, e.dano, false, 0.55 + i * 0.3, 3); }],
      [1, 0, jaula],
      [4, 0.3, () => { const a = HACIA(e, j, 30); for (const k of [-0.2, 0, 0.2]) j.balaEnemiga(e.x, e.y + 30, a + k, e.cfg.bala, e.dano); }],
      [6, 0.12, i => j.balaEnemiga((i + 0.5) * j.W / 6, e.y, Math.atan2(j.H * 0.6 - e.y, 0), 520, e.dano, false, 0.35 + (i % 3) * 0.25, 2.8)]
    ]);
  },

  // Marca una línea y se lanza en picada, varias veces seguidas y desde cualquier lado. Suelta balas donde frena.
  azor(e, j, s) {
    const c = e.cfg, g = j.avisos, rojo = CFG.color.peligro;
    if (e.estado === 'apunta') {
      e.reloj -= s; e.rotation = Phaser.Math.Angle.RotateTo(e.rotation, e.rumbo, 14 * s);
      const u = 1 - Math.max(0, e.reloj) / c.apunta, x = Math.cos(e.rumbo), y = Math.sin(e.rumbo), l = 1500, a = e.radio;
      g.fillStyle(rojo, 0.1 + u * 0.18).fillPoints([{ x: e.x - y * a, y: e.y + x * a }, { x: e.x + y * a, y: e.y - x * a }, { x: e.x + y * a + x * l, y: e.y - x * a + y * l }, { x: e.x - y * a + x * l, y: e.y + x * a + y * l }], true);
      for (const k of [-a, a]) g.lineStyle(3, rojo, 0.9).lineBetween(e.x - y * k, e.y + x * k, e.x - y * k + x * l, e.y + x * k + y * l);
      if (e.reloj <= 0) { e.estado = 'embiste'; Sonido.tocar('d_misil', 0.7); }
    } else if (e.estado === 'embiste') {
      const m = e.radio * 0.8; e.x += Math.cos(e.rumbo) * c.picada * s; e.y += Math.sin(e.rumbo) * c.picada * s; j.estela(e.x, e.y, 0xff6a4a, 1.6);
      if (e.x < m || e.x > j.W - m || e.y < 170 || e.y > j.H - 90) {
        e.x = Phaser.Math.Clamp(e.x, m, j.W - m); e.y = Phaser.Math.Clamp(e.y, 170, j.H - 90); j.temblar(0.006, 150);
        const n = e.furioso ? 9 : 7; for (let k = 0; k < n; k++) j.balaEnemiga(e.x, e.y, k * Math.PI * 2 / n + 0.2, c.bala * 0.8, e.dano / 2);
        if (--e.picadas > 0) IA.apuntar(e, j, 0.8); else { e.estado = 'mover'; e.reloj = c.pausa * (e.furioso ? 0.7 : 1) + 0.6; e.vx = e.vy = 0; e.nx = e.x; e.ny = 260; e.cambia = 0.9; }
      }
    } else if (IA.movil(e, j, s)) {
      e.reloj -= s;
      if (e.reloj > 0) return;
      if ((e.turno = (e.turno + 1) % 2)) { e.picadas = e.furioso ? 3 : 2; IA.apuntar(e, j, 1); }
      else { const a = HACIA(e, j, 30); for (let k = -3; k <= 3; k++) j.balaEnemiga(e.x, e.y + 30, a + k * 0.2, c.bala, e.dano / 2); e.reloj = c.pausa * IA.suave(e, j); }
    }
  },
  apuntar(e, j, k) { e.estado = 'apunta'; e.rumbo = HACIA(e, j); e.reloj = e.cfg.apunta * k; Sonido.tocar('aviso'); },

  // No ataca. Cruza toda la pantalla a toda velocidad, lejos de la nave, y pega un quiebre cuando le viene una bala encima.
  banquero(e, j, s) {
    const c = e.cfg, n = j.nave, m = e.radio + 14;
    e.queda -= s; e.susto -= s;
    if (e.queda <= 0) {
      e.rotation = Phaser.Math.Angle.RotateTo(e.rotation, -ABAJO, 9 * s); e.y -= 720 * s; j.estela(e.x, e.y + e.radio, 0xffd84a, 1.2);
      if (e.y < -90) { j.quitar(e); j.cartel('El banquero escapó', '#ffb48a'); }
      return;
    }
    e.cambia -= s;
    const descansa = e.cambia < c.frena;      // cada tanto frena a tomar aire: ahí no esquiva
    if (e.cambia <= 0) {      // otro punto del mapa, lejos de donde está y de la nave
      e.cambia = Phaser.Math.FloatBetween(...c.corre) + c.frena; let k = 0;
      do { e.nx = Phaser.Math.Between(m, j.W - m); e.ny = Phaser.Math.Between(130, Math.round(j.H * 0.86)); } while (++k < 25 && (Math.hypot(e.nx - e.x, e.ny - e.y) < 220 || Math.hypot(e.nx - n.x, e.ny - n.y) < 230));
    }
    if (e.susto <= 0 && !descansa) for (const b of j.balas) {
      const dx = e.x - b.x, dy = e.y - b.y, a = b.vuelve ? b.rumbo : b.rotation, x = Math.cos(a), y = Math.sin(a), va = dx * x + dy * y, lado = dy * x - dx * y;
      if (va < 0 || va > 190 || Math.abs(lado) > e.radio + 16) continue;
      let k = lado < 0 ? -1 : 1; const px = e.x - y * k * 110; if (px < m || px > j.W - m) k = -k;      // hacia el lado más corto, salvo que dé contra el borde
      e.vx = -y * k * 900; e.vy = x * k * 900; e.susto = c.esquiva; e.frenado = 0.16; j.estela(e.x, e.y, 0xffd84a, 1.4); Sonido.tocar('freno', 1.8, 0.4); break;
    }
    e.frenado = (e.frenado || 0) - s;
    if (e.frenado <= 0) {
      let dx = e.nx - e.x, dy = e.ny - e.y; const d = Math.hypot(dx, dy) || 1, q = Math.hypot(e.x - n.x, e.y - n.y), f = Math.min(1, 7 * s); dx /= d; dy /= d;
      if (q < 200) { const u = (200 - q) / 90; dx += (e.x - n.x) / (q || 1) * u; dy += (e.y - n.y) / (q || 1) * u; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; }      // si la nave se le acerca, se abre
      const v = c.velocidad * (descansa ? 0.12 : Math.min(1, d / 60)); e.vx += (dx * v - e.vx) * f; e.vy += (dy * v - e.vy) * f;
    }
    e.x = Phaser.Math.Clamp(e.x + e.vx * s, m, j.W - m); e.y = Phaser.Math.Clamp(e.y + e.vy * s, 110, j.H - 60);
    e.rotation = Phaser.Math.Angle.RotateTo(e.rotation, Math.atan2(e.vy, e.vx), 11 * s);
    if (Math.random() < 0.6) j.estela(e.x - Math.cos(e.rotation) * e.radio, e.y - Math.sin(e.rotation) * e.radio, 0xffd84a, 0.8);
  },

  // La sombra de tu última nave: se mueve como un emboscador y cada torreta ataca a su manera, con las mejoras que tenías.
  sombra(e, j, s) {
    const z = e.cfg.zoom, q = e.con, n = j.nave, g = j.avisos, b = j.barras, late = 0.5 + 0.5 * Math.sin(j.time.now / 160);
    e.rotation -= ABAJO;
    if (e.llegando) { e.rotation = ABAJO; e.y += 330 * s; if (e.y > 260) { e.llegando = false; e.vy = 200; } } else IA.movil(e, j, s);
    e.rotation += ABAJO; e.furioso = false;
    const c = Math.cos(e.rotation), d = Math.sin(e.rotation), en = (x, y) => [e.x + (x * c - y * d) * z, e.y + (x * d + y * c) * z];
    // aura violeta, humo y ojos rojos
    g.fillStyle(0x7a2aff, 0.12 + late * 0.05).fillCircle(e.x, e.y, e.radio * 2.1).fillStyle(0x5a14c8, 0.2).fillCircle(e.x, e.y, e.radio * 1.6).lineStyle(3, 0xb06aff, 0.5 + late * 0.3).strokeCircle(e.x, e.y, e.radio * 1.7);
    if (Math.random() < 0.5) j.estela(e.x + Phaser.Math.Between(-20, 20), e.y - e.radio, 0x6a2ad0, 1.5);
    for (const k of [-1, 1]) { const [x, y] = en(4.6 * k, -11); b.fillStyle(0xff1a3a, 0.45).fillCircle(x, y, 7).fillStyle(0xff4a5a, 1).fillCircle(x, y, 4).fillStyle(0xffffff, 0.95).fillCircle(x, y, 1.6); }
    if (q.regen && e.hp < e.hpMax && !e.llegando) e.hp = Math.min(e.hpMax, e.hp + e.hpMax * q.regen * s);
    if (e.escudo > 0) e.escudo = Math.max(0, e.escudo - s);
    if (e.escudo === 0) g.lineStyle(5, 0x9f7aff, 0.8).strokeCircle(e.x, e.y, e.radio * 1.35);
    if (q.satelite) { e.vuelta += 2.6 * s; const m = Math.min(3, q.satelite); for (let i = 0; i < m; i++) { const a = e.vuelta + i * 6.283 / m, x = e.x + Math.cos(a) * 92, y = e.y + Math.sin(a) * 92; b.fillStyle(0xff2a5a, 0.35).fillCircle(x, y, 17).fillStyle(0x2a1450, 1).fillCircle(x, y, 11).lineStyle(3, 0xff5a7a, 1).strokeCircle(x, y, 11); if (Math.hypot(n.x - x, n.y - y) < 13 + j.p.radio) j.recibirDano(e.dano); } }
    const mira = Math.atan2(n.y - e.y, n.x - e.x), cuantas = e.partes.filter(m => m).length;
    e.partes.forEach((m, i) => {
      if (!m || j.estado === 'fin') return;
      const l = e.lugares[i], [x, y] = en(l.x, l.y); m.setPosition(x, y).setTint(e.destello > 0 ? 0xffa0a8 : 0x6a549c); m.rotation = mira;
      if (e.llegando || !IA.ARMAS[m.arma.tipo]) return;
      m.recarga -= s;
      if (m.recarga > 0) return;
      const [cada, tiro] = IA.ARMAS[m.arma.tipo];
      m.recarga = cada * (0.65 + 0.2 * cuantas) / (q.ritmo * (1 + 0.1 * (m.arma.nivel - 1)) * (e.furia ? 1.2 : 1)) * (j.p.oleada < 6 ? 1.35 : 1);
      const bala = (a, v, dano = 1, guiada) => { const o = j.balaEnemiga(x, y, a, v, dano * e.dano * (Math.random() < q.critico ? 2 : 1), guiada); if (!o) return; o.rebota = guiada ? 0 : Math.min(3, q.rebote || 0); o.hiela = Math.random() < 0.25 * (q.hielo || 0) || m.arma.tipo === 'criogenica'; o.de = e; o.gordo = q.tamano; Arte.escalar(o, q.tamano); };
      tiro(bala, Math.atan2(n.y - y, n.x - x), j, e, x, y);
      if (q.espejo && Math.random() < CFG.porEfecto.espejo * q.espejo) tiro((a, v, k, w) => bala(a + 0.14, v, k, w), Math.atan2(n.y - y, n.x - x), j, e, x, y);
      Sonido.tocar('d_' + m.arma.tipo, 0.7, 0.8);
    });
  },
  // Cada cuánto y cómo ataca cada torreta en manos de la sombra. Las que no están (armadura, escudo) no disparan.
  ARMAS: {
    basica: [1.2, (b, a) => b(a, 330)],
    centinela: [1.2, (b, a) => b(a, 360)],
    dispersion: [2.2, (b, a) => { for (let k = -2; k <= 2; k++) b(a + k * 0.2, 290); }],
    pesada: [2.4, (b, a) => b(a, 520, 2)],
    laser: [3.4, (b, a, j, e, x) => j.rayo(x, 2 * e.dano)],
    electrica: [1.9, (b, a) => { for (const k of [-0.35, 0, 0.35]) b(a + k, 400); }],
    buscadora: [2.8, (b, a) => b(a, 190, 1, true)],
    misil: [3.2, (b, a) => b(a, 210, 2, true)],
    lanzallamas: [2.6, (b, a, j, e) => { const n = j.nave; j.charco(n.x, n.y, 62, e.dano); }],
    criogenica: [3, b => { for (let k = 0; k < 8; k++) b(k * 0.785 + 0.2, 230); }],
    bumeran: [2.2, (b, a) => { b(a - 0.5, 300); b(a + 0.5, 300); }],
    minas: [2.6, (b, a, j, e, x, y) => j.minaEnemiga(x, y + 20, 2 * e.dano)],
    lanzadera: [5, (b, a, j, e, x, y) => IA.soltar(j, x, y)],
    escuadron: [5, (b, a, j, e, x, y) => IA.soltar(j, x, y)]
  },
  soltar(j, x, y) { if (j.enemigos.length < CFG.oleadas.maximoEnemigos) j.crearEnemigo('perseguidor', x, y + 20); },

  prisma(e, j, s) {
    e.rotation = ABAJO;
    IA.grande(e, j, s, 270, [
      [2, 0.7, (i, f) => IA.rayos(e, j, f ? 3 : 2)],
      [4, 0.3, () => { for (const [x, y] of [[-50, -40], [50, -40], [-50, 40], [50, 40]]) j.balaEnemiga(e.x + x, e.y + y, Math.atan2(j.nave.y - e.y - y, j.nave.x - e.x - x), e.cfg.bala, e.dano); }],
      [3, 0.35, i => { for (let k = -2; k <= 2; k++) j.balaEnemiga(e.x, e.y + 30, ABAJO + (k + (i % 2) * 0.5) * 0.34, e.cfg.bala * 0.9, e.dano); }]
    ]);
  },

  emperatriz(e, j, s) {
    e.rotation = ABAJO;
    IA.grande(e, j, s, 290, [
      [3, 0.45, () => { const a = HACIA(e, j, 70); for (let k = -2; k <= 2; k++) j.balaEnemiga(e.x, e.y + 70, a + k * 0.22, e.cfg.bala, e.dano); }],
      [1, 0, (i, f) => IA.rayos(e, j, f ? 4 : 3)],
      [2, 0.5, i => { for (let k = 0; k < 11; k++) j.balaEnemiga(e.x, e.y + 60, ABAJO + (k - 5 + i * 0.5) * 0.27, e.cfg.bala * 0.75, e.dano); }],
      [1, 0, () => { for (const d of [-150, 0, 150]) j.crearEnemigo('perseguidor', Phaser.Math.Clamp(e.x + d, 40, j.W - 40), e.y + 40); }]
    ]);
  },

  leviatan(e, j, s) {
    e.vaiven = (e.vaiven || 0) + s; e.rotation = ABAJO + Math.sin(e.vaiven * 2.1) * 0.16;
    if (e.y > 280) e.y += Math.cos(e.vaiven * 1.2) * 30 * s;
    IA.grande(e, j, s, 290, [
      [3, 0.85, () => { const n = 13, hueco = Phaser.Math.Between(1, n - 4); for (let k = 0; k < n; k++) if (k < hueco || k > hueco + 2) j.balaEnemiga((k + 0.5) * j.W / n, e.y + 40, ABAJO, e.cfg.bala * 0.85, e.dano); }],   // muro con un hueco
      [22, 0.1, i => { for (let k = 0; k < 3; k++) j.balaEnemiga(e.x, e.y + 50, i * 0.27 + k * Math.PI * 2 / 3, e.cfg.bala * 0.9, e.dano); }],
      [3, 0.4, () => { for (const d of [-0.5, 0.5]) j.balaEnemiga(e.x, e.y + 90, HACIA(e, j, 90) + d, e.cfg.bala * 0.95, e.dano, true); }]
    ]);
  },

  coloso(e, j, s) {
    e.rotation = ABAJO;
    IA.grande(e, j, s, 280, [
      [5, 0.26, () => { for (const d of [-1, 1]) for (const q of [-8, 8]) { const x = e.x + (94 * d + q) * e.escala, y = e.y + 60 * e.escala; j.balaEnemiga(x, y, Math.atan2(j.nave.y - y, j.nave.x - x), e.cfg.bala, e.dano); } }],
      [7, 0.24, i => { const n = 7, izq = e.barre = i ? e.barre : Math.random() < 0.5; j.rayo((izq ? i : n - 1 - i) * j.W / n + j.W / n / 2, e.cfg.rayo * e.dano); }],    // barrido de rayos
      [7, 0.14, () => j.minaEnemiga(Phaser.Math.Between(50, j.W - 50), e.y + Phaser.Math.Between(40, 120), 2 * e.dano)],
      [2, 0.7, i => { for (let k = 0; k < 16; k++) j.balaEnemiga(e.x, e.y + 20, (k + i * 0.5) * Math.PI / 8, e.cfg.bala * 0.62, e.dano); }]
    ]);
  },

  // Se teletransporta entre ataques.
  oraculo(e, j, s) {
    e.rotation += 0.5 * s; e.quietoAhora = true;
    if (e.salta) {
      e.salta -= s; e.transparente = Math.abs(e.salta - 0.35) / 0.35;
      if (e.salta <= 0.35 && e.nx) { j.onda(e.x, e.y, 120, 0x8fb8ff); e.x = e.nx; e.y = e.ny; e.nx = 0; j.onda(e.x, e.y, 120, 0x8fb8ff); }
      if (e.salta <= 0) { e.salta = 0; e.transparente = 1; }
      return;
    }
    IA.grande(e, j, s, 280, [
      [3, 0.4, i => { for (let k = 0; k < 16; k++) j.balaEnemiga(e.x, e.y, (k + i * 0.33) * Math.PI / 8, e.cfg.bala * (0.8 + i * 0.12), e.dano); }],
      [4, 0.32, i => j.balaEnemiga(e.x, e.y, ABAJO + (i - 1.5) * 0.8, e.cfg.bala, e.dano, true)],
      [1, 0, (i, f) => IA.rayos(e, j, f ? 4 : 3)],
      [16, 0.1, i => { for (let k = 0; k < 4; k++) j.balaEnemiga(e.x, e.y, i * 0.2 + k * ABAJO, e.cfg.bala, e.dano); }]
    ]);
    if (!e.pasos && e.reloj > e.cfg.pausa * 0.6 - 0.02 && e.yaSalto !== e.turno) { e.yaSalto = e.turno; e.libre = true; e.salta = 0.7; e.nx = Phaser.Math.Between(120, j.W - 120); e.ny = Phaser.Math.Between(230, 400); }
  },

  // Columnas de rayos: una donde está la nave y el resto al azar, sin encimarse.
  rayos(e, j, n) {
    for (const x of j.columnas(n)) j.rayo(x, e.cfg.rayo * e.dano);
  }
};
