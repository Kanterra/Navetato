// Todo lo que solo se ve: explosiones, destellos, estelas, ondas, sacudidas y fondo. Se suma a la escena Juego.
window.Efectos = {
  crearFondo() {
    const { W, H } = this;
    this.cielo = this.add.tileSprite(0, 0, W, H, 'fondo_azul').setOrigin(0).setDepth(-20).setTint(0x8c92aa);      // más oscuro que en los menús, para que se vean las balas
    this.cielo2 = this.add.tileSprite(0, 0, W, H, 'fondo_azul').setOrigin(0).setDepth(-19).setTint(0x8c92aa).setAlpha(0);
    this.planeta = Arte.imagen(this, W * 0.8, H * 0.2, 'p_azul').setDepth(-18).setTint(0x8a90a6);
    // Capa cercana de estrellas y polvo: pasa más rápido que el fondo y da profundidad. Con gráficos fluidos no se usa.
    this.capa = this.add.tileSprite(0, 0, W, H, 'fondo_capa').setOrigin(0).setDepth(-17).setBlendMode(1).setAlpha(0.6).setVisible(Progreso.calidad === 'alta');
    this.estrellas = [];
    for (let i = 0; i < 26; i++) {
      const p = Math.random();
      this.estrellas.push(Arte.imagen(this, Math.random() * W, Math.random() * H, 'chispa', 0.2 + p * 0.5).setRotation(Math.PI / 2).setAlpha(0.12 + p * 0.3).setTint(0xbfd8ff).setDepth(-17).setData('v', 90 + p * 340));
    }
    this.vineta = Arte.imagen(this, W / 2, H / 2, 'vineta').setDisplaySize(W, H).setDepth(18).setAlpha(0.55);
    this.golpeRojo = Arte.imagen(this, W / 2, H / 2, 'vineta').setDisplaySize(W, H).setDepth(19).setTintFill(0xff1f4a).setAlpha(0);
  },
  // Cada 4 oleadas cambia la zona del espacio, con un fundido.
  cambiarZona(n) {
    const z = Oleadas.fondo(n);
    if (this.zona === z) return;
    const primera = !this.zona; this.zona = z;
    Arte.cambiar(this.planeta, 'p_' + z, 0.8 + Math.random() * 0.5).setPosition(this.W * (Math.random() < 0.5 ? 0.14 : 0.86), primera ? this.H * 0.24 : -260);
    if (primera) { this.cielo.setTexture('fondo_' + z); return; }
    this.cielo2.setTexture('fondo_' + z).setAlpha(0); this.cielo2.tilePositionY = this.cielo.tilePositionY;
    this.tweens.add({ targets: this.cielo2, alpha: 1, duration: 1800, onComplete: () => { this.cielo.setTexture('fondo_' + z); this.cielo2.setAlpha(0); } });
  },
  moverFondo(s) {
    this.cielo.tilePositionY = this.cielo2.tilePositionY -= 26 * s;
    if (this.capa.visible) this.capa.tilePositionY -= 70 * s;
    this.planeta.y += 9 * s; if (this.planeta.y > this.H + 300) this.planeta.y = -320;
    for (const e of this.estrellas) { e.y += e.getData('v') * s; if (e.y > this.H + 20) { e.y = -20; e.x = Math.random() * this.W; } }
    if (this.golpeRojo.alpha > 0) this.golpeRojo.alpha = Math.max(0, this.golpeRojo.alpha - 2.2 * s);
  },

  crearParticulas() {
    const suma = Phaser.BlendModes.ADD, gira = { onEmit: p => Phaser.Math.RadToDeg(Math.atan2(p.velocityY, p.velocityX)) };
    this.pChispas = this.add.particles(0, 0, 'juego', { frame: 'chispa', speed: { min: 90, max: 480 }, scale: { start: 0.62, end: 0.05 }, lifespan: { min: 160, max: 460 }, rotate: gira, blendMode: suma, emitting: false }).setDepth(11);
    this.pRestos = this.add.particles(0, 0, 'juego', { frame: 'punto', speed: { min: 40, max: 230 }, scale: { start: 0.42, end: 0 }, lifespan: { min: 350, max: 800 }, emitting: false }).setDepth(8);
    this.pHumo = this.add.particles(0, 0, 'juego', { frame: 'humo', speed: { min: 5, max: 40 }, scale: { start: 0.25, end: 0.75 }, alpha: { start: 0.4, end: 0 }, lifespan: { min: 300, max: 650 }, rotate: { min: 0, max: 360 }, emitting: false }).setDepth(3);
    this.anim = [];    // explosiones, ondas y destellos en curso
  },
  get detalle() { return Progreso.calidad === 'alta' ? 1 : 0.4; },

  chispas(x, y, n, color) { this.pChispas.setParticleTint(color); this.pChispas.emitParticleAt(x, y, Math.ceil(n * this.detalle)); },
  estela(x, y, color, k = 1) { if (Math.random() > 0.35 * this.detalle) return; this.pHumo.setParticleTint(color); this.pHumo.emitParticleAt(x + (Math.random() - 0.5) * 16 * k, y, 1); },

  // Imagen que crece y se apaga. o: { de, a, dura, alfa, suma, color, capa, giro }
  brillo(n, x, y, o) {
    if (this.anim.length > 60 * this.detalle + 10) return null;
    const i = this.sacar(n, x, y, o.capa || 10);
    i.setBlendMode(o.suma === false ? 0 : 1).setTint(o.color || 0xffffff).setRotation(o.giro || 0);
    this.anim.push({ i, t: 0, dura: o.dura, de: o.de, a: o.a, alfa: o.alfa ?? 1 });
    Arte.escalar(i, o.de); i.alpha = o.alfa ?? 1;
    return i;
  },
  onda(x, y, radio, color, dura = 0.32) { this.brillo('onda', x, y, { de: radio / 128 * 0.25, a: radio / 128 * 1.12, dura, color, alfa: 0.95 }); },

  // Explosión completa: fuego, fogonazo, onda, chispas y restos.
  explosion(x, y, tam, color) {
    if (this.anim.length < 60 * this.detalle + 10) {
      const i = this.sacar('ex_0', x, y, 9); i.setRotation(Math.random() * 6.28);
      this.anim.push({ i, t: 0, dura: 0.42 + tam * 0.0018, cuadros: 18, k: tam / 58 });
      Arte.escalar(i, tam / 58);
    }
    this.brillo('brillo', x, y, { de: tam / 40, a: tam / 22, dura: 0.16, color: 0xffe2b0, alfa: 0.85 });
    if (tam > 40) this.onda(x, y, tam * 1.5, color || 0xffc890);
    this.chispas(x, y, 5 + tam / 9, color || 0xffb060);
    this.pRestos.setParticleTint(color || 0x8a93ad); this.pRestos.emitParticleAt(x, y, Math.ceil((3 + tam / 14) * this.detalle));
  },
  moverEfectos(s) {
    const l = this.anim;
    for (let k = l.length - 1; k >= 0; k--) {
      const a = l[k]; a.t += s;
      const u = a.t / a.dura;
      if (u >= 1) { a.i.setBlendMode(0).setAlpha(1); this.guardarImagen(a.i); l[k] = l[l.length - 1]; l.pop(); continue; }
      if (a.cuadros) a.i.setFrame('ex_' + Math.min(a.cuadros - 1, Math.floor(u * a.cuadros)));
      else { Arte.escalar(a.i, a.de + (a.a - a.de) * (1 - (1 - u) ** 2)); a.i.alpha = a.alfa * (1 - u); }
    }
    const g = this.trazos.clear();
    for (let k = this.chispazos.length - 1; k >= 0; k--) {
      const o = this.chispazos[k], n = 4, p = [o.x, o.y];
      for (let i = 1; i < n; i++) p.push(o.x + (o.x2 - o.x) * i / n + Phaser.Math.Between(-14, 14), o.y + (o.y2 - o.y) * i / n + Phaser.Math.Between(-14, 14));
      p.push(o.x2, o.y2);
      for (const [w, c, a] of [[12, o.color || 0xffd83a, 0.25], [5, o.color || 0xffe96a, 0.8], [2, 0xffffff, 1]]) { g.lineStyle(w, c, a).beginPath().moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.strokePath(); }
      if ((o.vida -= s) <= 0) this.chispazos.splice(k, 1);
    }
  },

  temblar(fuerza, ms) { this.cameras.main.shake(ms, fuerza); },

  numero(x, y, valor, color, grande) {
    if (this.numeros.length > 26 * this.detalle + 4) return;
    const l = this.libres.numero || (this.libres.numero = []);
    const o = l.pop() || this.add.bitmapText(0, 0, 'numeros', '').setOrigin(0.5).setDepth(13);
    o.setText(String(valor)).setPosition(x + Phaser.Math.Between(-14, 14), y - 20).setTint(color).setVisible(true).setAlpha(1);
    o.vida = 0.6; o.k = grande ? 0.74 : 0.46; o.setScale(o.k * 1.5); this.numeros.push(o);
  },
  moverNumeros(s) {
    for (let i = this.numeros.length - 1; i >= 0; i--) {
      const o = this.numeros[i]; o.vida -= s; o.y -= 62 * s; o.alpha = Math.min(1, o.vida * 4); o.setScale(o.k * (1 + Math.max(0, o.vida - 0.48) * 4.2));
      if (o.vida <= 0) { o.setVisible(false); this.libres.numero.push(o); this.numeros.splice(i, 1); }
    }
  },

  cartel(t, color, chico) {
    Trabas.anotar('cartel');
    this.tweens.killTweensOf([this.tCartel, this.tCartel2]);
    this.tCartel.setText(T(t)).setColor(color || '#ffffff').setAlpha(1);
    const k = Math.min(1, 690 / this.tCartel.width); this.tCartel.setScale(k * 1.5);      // si es largo, se achica hasta entrar
    this.tCartel2.setText(T(chico || '')).setAlpha(chico ? 1 : 0); this.tCartel2.setScale(Math.min(1, 690 / Math.max(1, this.tCartel2.width)));
    this.tweens.add({ targets: this.tCartel, scale: k, duration: 260, ease: 'Back.Out' });
    this.tweens.add({ targets: [this.tCartel, this.tCartel2], alpha: 0, delay: 1500, duration: 350 });
  },

  // Si el celular no da abasto, baja los efectos solo. La nitidez no se toca acá: cambiar el tamaño de la pantalla en plena pelea la traba.
  vigilarFluidez(ms) {
    if (Progreso.calidad !== 'alta' || this.revisado) return;
    this.lentos = ms > 24 ? (this.lentos || 0) + 1 : Math.max(0, (this.lentos || 0) - 0.5);
    if (this.lentos > 150) { this.revisado = true; Progreso.calidad = 'fluida'; Progreso.guardar(); Trabas.anotar('calidad'); }
  }
};
