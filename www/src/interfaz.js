// Piezas de la interfaz que comparten todas las pantallas.
window.UI = {
  vaciar(e) { for (const o of [...e.children.list]) o.destroy(); },   // children.removeAll solo los saca de la pantalla y deja la memoria ocupada
  placa(e, n, x, y, w, h, b, color, alfa = 1) {   // imagen que se estira por el centro sin deformar los bordes
    const o = e.add.nineslice(x, y, 'juego', n, Math.max(w, b * 2), Math.max(h, b * 2), b, b, b, b);
    o.tint = color; o.alpha = alfa; return o;
  },

  // Panel con volumen y sombra; centro en (x, y). Con accion, se puede tocar.
  caja(e, x, y, w, h, o = {}) {
    const c = e.add.container(x, y), p = [];
    if (o.sombra !== false && w > 60) p.push(this.placa(e, 'ui_sombra', 0, 6, w + 14, h + 14, 24, 0xffffff, (o.alfa ?? 1) * 0.8));
    const f = this.placa(e, o.boton ? 'ui_boton' : 'ui_panel', 0, 0, w, h, Math.min(18, w / 2, h / 2), o.color, o.alfa);
    p.push(f);
    if (o.borde) p.push(this.placa(e, 'ui_borde', 0, 0, w, h, 16, o.borde));
    c.add(p);
    if (o.accion) {
      const claro = Phaser.Display.Color.IntegerToColor(o.color).brighten(14).color;
      f.setInteractive({ useHandCursor: true });
      f.on('pointerover', () => { f.tint = claro; }).on('pointerout', () => { f.tint = o.color; c.setScale(1); }).on('pointerdown', () => c.setScale(0.97))
        .on('pointerup', () => { c.setScale(1); Sonido.tocar('boton'); o.accion(); });
    }
    return c;
  },

  // Barra de vida o experiencia. Se guarda en e[nombre] y se actualiza con .poner(0 a 1).
  barra(e, x, y, w, h, color, capa, nombre) {
    this.placa(e, 'ui_barra', x + w / 2, y + h / 2, w, h, 10, 0x0c1122).setDepth(capa).alpha = 0.92;
    const f = this.placa(e, 'ui_barra', x + 3, y + h / 2, w - 6, h - 6, 8, color).setOrigin(0, 0.5).setDepth(capa);
    e[nombre] = { poner: v => { v = Phaser.Math.Clamp(v, 0, 1); f.setVisible(v > 0.01).setSize(Math.max(16, (w - 6) * v), Math.max(16, h - 6)); } };
  },

  // Texto que se achica si no entra en el ancho.
  ajustado(e, x, y, t, tam, ancho, color, peso) {
    const o = texto(e, x, y, t, tam, color, peso);
    if (o.width > ancho) o.setFontSize(Math.floor(tam * ancho / o.width));
    return o;
  },

  // Botón con precio opcional. Devuelve la lista de objetos.
  boton(e, x, y, w, h, rotulo, accion, o = {}) {
    const f = this.caja(e, x, y, w, h, { color: o.color || (o.principal ? CFG.color.principal : 0x4a5b8c), accion, boton: true });
    const conPrecio = o.precio !== undefined, tam = o.tam || 27, t = this.ajustado(e, x, y - 1, rotulo, tam, w - (conPrecio ? 90 : 24), '#ffffff', '800').setShadow(0, 2, '#0a1024', 3, false, true);
    if (o.anuncio && !conPrecio) { t.x += 26; return [f, t, this.pantallita(e, t.x - t.width / 2 - 30, y - 1)]; }
    if (!conPrecio) return [f, t];
    const n = texto(e, 0, y - 1, o.precio ? String(o.precio) : 'Gratis', tam, o.alcanza === false ? '#ff9b8d' : CFG.color.oro, '800').setOrigin(0, 0.5).setShadow(0, 2, '#0a1024', 3, false, true);
    const icono = o.precio ? 32 : 0, total = t.width + (rotulo ? 10 : 0) + icono + n.width;
    t.x = x - total / 2 + t.width / 2;
    const salida = [f, t, n], px = x - total / 2 + t.width + (rotulo ? 10 : 0);
    if (o.precio) salida.push(Arte.imagen(e, px + 13, y - 1, 'pieza', 0.8));
    n.x = px + icono;
    if (o.anuncio) { for (const s of salida.slice(1)) s.x -= 24; salida.push(this.pantallita(e, n.x + n.width + 30, y - 1)); }
    return salida;
  },
  pantallita(e, x, y) {    // señal de "se consigue mirando un anuncio"
    return e.add.graphics({ x, y }).fillStyle(0xffffff).fillRoundedRect(-19, -14, 38, 28, 6).fillStyle(0x5a35b8).fillTriangle(-6, -8, -6, 8, 9, 0);
  },

  icono(e, x, y, lado, clave, rareza, accion) {
    const r = CFG.rarezas[rareza], s = [this.caja(e, x, y, lado, lado, { color: r.fondo, borde: r.color, accion, sombra: false })];
    s.push(Arte.imagen(e, x, y, 'brillo', lado / 64 * 0.62).setTint(r.color).setAlpha(0.32).setBlendMode(1));
    const i = Arte.imagen(e, x, y, clave, lado * 0.86 / 72);
    if (clave[0] === 't') i.setRotation(-Math.PI / 2).setY(y + lado * 0.07);
    return [...s, i];
  },
  candado(e, x, y, k, abierto, alfa = 1) {
    const g = e.add.graphics({ x, y }).setScale(k).setAlpha(alfa);
    g.lineStyle(5, 0xe6edff).beginPath().arc(0, abierto ? -9 : -4, 9, Math.PI, abierto ? -0.4 : 0).strokePath();
    if (!abierto) g.lineBetween(-9, -4, -9, 2).lineBetween(9, -4, 9, 2); else g.lineBetween(-9, -9, -9, 2);
    g.fillStyle(0xe6edff).fillRoundedRect(-14, 0, 28, 20, 5).fillStyle(0x26304f).fillCircle(0, 8, 3.6).fillRect(-1.6, 8, 3.2, 7);
    return g;
  },

  // Tarjeta de item, torreta o mejora. x, y = centro. o: { rareza, icono, nombre, tipo, lineas, accion }
  tarjeta(e, x, y, w, h, o) {
    const r = CFG.rarezas[o.rareza], izq = x - w / 2, arr = y - h / 2, color = '#' + r.color.toString(16).padStart(6, '0');
    const s = [this.caja(e, x, y, w, h, { color: r.fondo, borde: r.color, accion: o.accion })];
    s.push(...this.icono(e, izq + 50, arr + 50, 76, o.icono, o.rareza, o.accion));
    s.push(this.ajustado(e, izq + 98, arr + 34, o.nombre, 25, w - 112, color, '800').setOrigin(0, 0.5));
    s.push(this.ajustado(e, izq + 98, arr + 64, o.tipo, 18, w - 112, CFG.color.suave).setOrigin(0, 0.5));
    let cy = arr + 103;
    for (const l of o.lineas) {
      const t = texto(e, izq + 18, cy, l.t, 20, l.suave ? CFG.color.suave : l.bueno === undefined ? '#ffffff' : l.bueno ? CFG.color.bueno : CFG.color.malo).setOrigin(0, 0).setAlign('left');
      t.setY(cy - 12);
      if (l.largo) t.setWordWrapWidth(w - 32); else if (t.width > w - 32) t.setFontSize(Math.floor(20 * (w - 32) / t.width));
      cy += Math.max(25, t.height + 2); s.push(t);
    }
    return s;
  },

  // Lista de estadísticas: verde si mejora, rojo si empeora.
  estadisticas(e, x, y, w, p) {
    const lista = p.estadisticas(), alto = lista.length * 26 + 20;
    const s = [this.caja(e, x + w / 2, y + alto / 2, w, alto, { color: CFG.color.panel })];
    lista.forEach(([n, v, signo], i) => {
      const cy = y + 23 + i * 26;
      s.push(texto(e, x + 14, cy, n, 19, CFG.color.suave).setOrigin(0, 0.5));
      s.push(texto(e, x + w - 14, cy, String(v), 20, signo > 0 ? CFG.color.bueno : signo < 0 ? CFG.color.malo : '#ffffff', '800').setOrigin(1, 0.5));
    });
    return s;
  },

  piezas(e, x, y, n) {   // contador alineado a la derecha
    const t = titulo(e, x, y, String(n), 36, CFG.color.oro).setOrigin(1, 0.5);
    return [t, Arte.imagen(e, x - t.width - 20, y - 2, 'pieza', 1.05)];
  },

  // Fondo de los menús: espacio con velo oscuro. Se mueve solo.
  fondo(e, zona, velo = 0.35, planeta) {
    const { W, H } = Pantalla, c = e.add.tileSprite(0, 0, W, H, 'fondo_' + zona).setOrigin(0);
    if (planeta) Arte.imagen(e, W * planeta[0], H * planeta[1], 'p_' + zona, planeta[2]);
    e.add.rectangle(W / 2, H / 2, W, H, 0x050814, velo); Arte.imagen(e, W / 2, H / 2, 'vineta').setDisplaySize(W, H).setAlpha(0.8);
    if (e._mover) e.events.off('update', e._mover);   // sin función, off quitaría también los de Phaser
    e._mover = () => { if (c.active) c.tilePositionY -= 0.35; }; e.events.on('update', e._mover);
  }
};
