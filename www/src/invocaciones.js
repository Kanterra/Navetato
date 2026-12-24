// Naves que lanzan las torretas invocadoras. Cada una tiene su HP y su daño. Se suma a la escena Juego.
window.Invocaciones = {
  // Al empezar cada oleada recuperan todo el HP y toman las mejoras compradas. Si la torreta que las lanzó ya no está ahí, se van.
  repararAliados() {
    const p = this.p, cuenta = {};
    for (let k = this.aliados.length - 1; k >= 0; k--) {
      const a = this.aliados[k], t = p.torretas[a.torreta], n = cuenta[a.torreta] = (cuenta[a.torreta] || 0) + 1;
      if (!t || CFG.torretas[t.tipo].invoca !== a.tipo || n > p.maximoDe(t)) { this.guardar(this.aliados, k); continue; }
      a.nivel = t.nivel; a.hp = a.hpMax = p.hpDe(t); a.dano = p.danoDe(t); Arte.escalar(a, 0.85 + 0.1 * t.nivel);
    }
  },

  lanzarAliado(t, i) {   // devuelve true si había lugar
    const p = this.p, c = CFG.torretas[t.tipo], l = p.lugares[i];
    if (this.aliados.filter(a => a.torreta === i).length >= p.maximoDe(t)) return false;
    const a = this.sacar(c.invoca === 'choque' ? 'dronChoque' : 'dronTiro', this.nave.x + l.x, this.nave.y + l.y, 6);
    a.torreta = i; a.tipo = c.invoca; a.nivel = t.nivel; a.hp = a.hpMax = p.hpDe(t); a.dano = p.danoDe(t); a.cfg = c;
    a.vx = l.x * 6; a.vy = -160; a.reloj = 0.3 + Math.random() * 0.4; a.choque = 0; a.fase = Math.random() * 6.28; a.rotation = -Math.PI / 2;
    Arte.escalar(a, 0.85 + 0.1 * t.nivel);
    this.aliados.push(a);
    p.maxInvocadas = Math.max(p.maxInvocadas, this.aliados.length);
    this.brillo('brillo', a.x, a.y, { de: 0.3, a: 0.7, dura: 0.2, color: 0x9fe8ff });
    this.revisarLogros();
    return true;
  },

  moverAliados(s) {
    const L = this.aliados, n = this.nave, ritmo = this.p.ritmoInvocadas;
    for (let k = L.length - 1; k >= 0; k--) {
      const a = L[k]; a.fase += s; a.choque -= s; a.destello -= s;
      const blanco = this.estado === 'pelea' ? this.masCercano(a.x, a.y, true) : null;
      let tx, ty, v;
      if (a.tipo === 'choque' && blanco) { tx = blanco.x; ty = blanco.y; v = 430 * Math.min(1.6, 0.6 + 0.4 * ritmo); }
      else {   // escolta a la nave en ronda
        const q = a.fase * 0.9 + k * 2.1; tx = n.x + Math.cos(q) * (a.tipo === 'tiro' ? 105 : 62); ty = n.y - (a.tipo === 'tiro' ? 70 : 10) + Math.sin(q) * 38; v = 520;
      }
      const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy) || 1, f = Math.min(1, 5 * s), q = Math.min(v, d * 6);
      a.vx += (dx / d * q - a.vx) * f; a.vy += (dy / d * q - a.vy) * f;
      a.x += a.vx * s; a.y += a.vy * s;
      const mira = a.tipo === 'tiro' && blanco ? Math.atan2(blanco.y - a.y, blanco.x - a.x) : d > 30 ? Math.atan2(a.vy, a.vx) : -Math.PI / 2;
      a.rotation = Phaser.Math.Angle.RotateTo(a.rotation, mira, 9 * s);
      this.estela(a.x - Math.cos(a.rotation) * 14, a.y - Math.sin(a.rotation) * 14, a.tipo === 'tiro' ? 0x6fd0ff : 0xffa050, 0.3);
      if (a.destello > 0) a.setTintFill(0xffffff); else a.clearTint();

      if (a.tipo === 'tiro' && blanco) {
        a.reloj -= s;
        if (a.reloj <= 0) {
          a.reloj = a.cfg.dispara / ritmo;
          this.nuevaBala('b_dron', a.x, a.y, mira, { v: a.cfg.bala, dano: a.dano, color: 0x9fe8ff, tipo: 'dron' }); Sonido.tocar('d_centinela', 1.3, 0.6);
        }
      }
      if (a.choque <= 0 && this.estado === 'pelea') for (const e of this.enemigos) {   // choca con cualquiera que toque, jefes incluidos: los dos reciben
        if (e.muerto || e.intangible || Math.hypot(e.x - a.x, e.y - a.y) >= e.radio + 15) continue;
        a.choque = 0.4 / ritmo;
        this.herirAliado(a, e.dano);
        this.danar(e, a.dano * (a.tipo === 'choque' ? 1 : 0.6), {}); this.chispas(a.x, a.y, 5, 0xffc070);
        a.vx *= -0.7; a.vy = 190;
        break;
      }
      if (a.hp <= 0) this.caeAliado(k);
      else if (a.hp < a.hpMax) this.barras.fillStyle(0x0a0e1a, 0.8).fillRect(a.x - 13, a.y + 17, 26, 4).fillStyle(0x6fe0a0).fillRect(a.x - 13, a.y + 17, 26 * a.hp / a.hpMax, 4);
    }
  },
  herirAliado(a, dano) { a.hp -= Math.max(1, Math.round(dano)); a.destello = 0.08; },
  caeAliado(k) {
    const a = this.aliados[k];
    this.aliados[k] = this.aliados[this.aliados.length - 1]; this.aliados.pop();
    const x = a.x, y = a.y, d = this.p.tiene('detonador');
    this.guardarImagen(a);
    if (d) this.explotar(x, y, 90 * this.p.tamano, a.dano * CFG.efectos.detonador * d * 2, false); else this.explosion(x, y, 26, 0x9fe8ff);
    Sonido.tocar('romper', 1.6, 0.5);
  }
};
