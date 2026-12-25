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
      // Vale solo si el toque empezó y terminó en el mismo botón, sin arrastrar: así no se compra nada sin querer al soltar el dedo.
      f.setInteractive({ useHandCursor: true }); c.zona = f;
      f.on('pointerover', () => { f.tint = claro; }).on('pointerout', () => { f.tint = o.color; c.setScale(1); f.toque = null; }).on('pointerdown', p => { c.setScale(0.97); f.toque = p.id; })
        .on('pointerup', p => {
          const vale = f.toque === p.id && Math.hypot(p.x - p.downX, p.y - p.downY) < 36 * Pantalla.R;
          f.toque = null; c.setScale(1); f.tint = o.color;
          if (vale) { Sonido.tocar('boton'); o.accion(); }
        });
    }
    return c;
  },

  // Barra de vida o experiencia. Se guarda en e[nombre] y se actualiza con .poner(0 a 1).
  barra(e, x, y, w, h, color, cont, nombre) {
    const fondo = this.placa(e, 'ui_barra', x + w / 2, y + h / 2, w, h, 10, 0x0c1122, 0.92), f = this.placa(e, 'ui_barra', x + 3, y + h / 2, w - 6, h - 6, 8, color).setOrigin(0, 0.5);
    cont.add([fondo, f]);
    e[nombre] = { poner: v => { v = Phaser.Math.Clamp(v, 0, 1); f.setVisible(v > 0.01).setSize(Math.max(16, (w - 6) * v), Math.max(16, h - 6)); } };
  },

  // Texto que entra en el ancho: primero se achica un poco; si no alcanza y hay lugar, se parte en renglones.
  ajustado(e, x, y, t, tam, ancho, color, peso, renglones = 1) {
    const o = texto(e, x, y, t, tam, color, peso);
    if (o.width <= ancho) return o;
    const k = Math.floor(tam * ancho / o.width);
    if (renglones < 2 || k >= tam * 0.86) return o.setFontSize(k);
    o.setWordWrapWidth(ancho).setLineSpacing(-3);
    for (let s = tam; s > 16 && (o.width > ancho + 1 || o.getWrappedText().length > renglones); s--) o.setFontSize(s - 1);
    return o;
  },

  // Botón con precio opcional. Devuelve la lista de objetos.
  boton(e, x, y, w, h, rotulo, accion, o = {}) {
    const f = this.caja(e, x, y, w, h, { color: o.color || (o.principal ? CFG.color.principal : 0x4a5b8c), accion, boton: true });
    const conPrecio = o.precio !== undefined, tam = o.tam || 32, t = this.ajustado(e, x, y - 1, rotulo, tam, w - (conPrecio ? 110 : 28) - (o.anuncio ? 60 : 0), '#ffffff', '800').setShadow(0, 2, '#0a1024', 3, false, true);
    if (o.anuncio && !conPrecio) { t.x += 28; return [f, t, this.pantallita(e, t.x - t.width / 2 - 34, y - 1)]; }
    if (!conPrecio) return [f, t];
    const n = texto(e, 0, y - 1, o.precio ? String(o.precio) : 'Gratis', tam, o.alcanza === false ? '#ff9b8d' : CFG.color.oro, '800').setOrigin(0, 0.5).setShadow(0, 2, '#0a1024', 3, false, true);
    const icono = o.precio ? 38 : 0, total = t.width + (rotulo ? 12 : 0) + icono + n.width;
    t.x = x - total / 2 + t.width / 2;
    const salida = [f, t, n], px = x - total / 2 + t.width + (rotulo ? 12 : 0);
    if (o.precio) salida.push(Arte.imagen(e, px + 16, y - 1, 'pieza', 0.98));
    n.x = px + icono;
    if (o.anuncio) { for (const s of salida.slice(1)) s.x -= 26; salida.push(this.pantallita(e, n.x + n.width + 32, y - 1)); }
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

  // Tarjeta de item, torreta o mejora. x, y = centro. o: { rareza, icono, nombre, tipo, lineas, accion, pie }. pie = alto que ocupan los botones de abajo.
  tarjeta(e, x, y, w, h, o) {
    const r = CFG.rarezas[o.rareza], izq = x - w / 2, arr = y - h / 2, color = '#' + r.color.toString(16).padStart(6, '0'), lado = 86, xt = izq + lado + 26;
    const s = [this.caja(e, x, y, w, h, { color: r.fondo, borde: r.color, accion: o.accion })]; s[0].tarjeta = true;
    s.push(...this.icono(e, izq + 12 + lado / 2, arr + 12 + lado / 2, lado, o.icono, o.rareza, o.accion));
    const n = this.ajustado(e, xt, arr + 12, o.nombre, 29, w - lado - 38, color, '800', 2).setOrigin(0, 0).setAlign('left');
    const tipo = this.ajustado(e, xt, 0, o.tipo, 23, w - lado - 38, CFG.color.suave).setOrigin(0, 0), alto = n.height + tipo.height;
    n.setY(arr + 12 + Math.max(0, (lado - alto) / 2)); tipo.setY(n.y + n.height - 1);
    s.push(n, tipo);
    // Las líneas van tan grandes como entren.
    const y0 = arr + lado + 22, cabe = h - lado - 30 - (o.pie || 0);
    for (let tam = 27; ; tam--) {
      let cy = y0; const l = o.lineas.map(k => {
        const t = texto(e, izq + 16, cy, k.t, tam, k.suave ? CFG.color.suave : k.bueno === undefined ? '#ffffff' : k.bueno ? CFG.color.bueno : CFG.color.malo).setOrigin(0, 0).setAlign('left').setLineSpacing(-3).setWordWrapWidth(w - 30);
        cy += t.height + 1; return t;
      });
      if (cy - y0 <= cabe || tam <= 20) { s.push(...l); break; }
      l.forEach(t => t.destroy());
    }
    return s;
  },

  // Lista de estadísticas en una o dos columnas: verde si mejora, rojo si empeora.
  altoEstadisticas(p, columnas = 1) { return Math.ceil(p.estadisticas().length / columnas) * 37 + 20; },
  estadisticas(e, x, y, w, p, columnas = 1) {
    const lista = p.estadisticas(), filas = Math.ceil(lista.length / columnas), alto = this.altoEstadisticas(p, columnas), an = w / columnas;
    const s = [this.caja(e, x + w / 2, y + alto / 2, w, alto, { color: CFG.color.panel })];
    lista.forEach(([n, v, signo], i) => {
      const cx = x + Math.floor(i / filas) * an, cy = y + 28 + i % filas * 37, val = texto(e, cx + an - 18, cy, String(v), 25, signo > 0 ? CFG.color.bueno : signo < 0 ? CFG.color.malo : '#ffffff', '800').setOrigin(1, 0.5);
      s.push(this.ajustado(e, cx + 18, cy, n, 24, an - 46 - val.width, CFG.color.suave).setOrigin(0, 0.5), val);
    });
    return s;
  },

  // Ventana encima de la pantalla: fondo oscuro que se cierra al tocar afuera. Devuelve dónde empieza el contenido.
  marco(e, tit, alto, cerrar) {
    const { W, H } = Pantalla, y0 = H / 2 - alto / 2;
    e.add.rectangle(W / 2, H / 2, W, H, 0x04060f, 0.84).setInteractive().on('pointerup', p => { if (Math.abs(p.downY / Pantalla.R - H / 2) > alto / 2) cerrar(); });
    this.caja(e, W / 2, H / 2, 696, alto, { color: CFG.color.panelOscuro, borde: 0x3d5a94 });
    if (tit) titulo(e, W / 2, y0 + 52, tit, 46);
    return y0 + (tit ? 100 : 20);
  },

  // Flechas y puntos para pasar de página. cambiar(n) recibe la página nueva.
  paginas(e, y, cuantas, actual, cambiar) {
    if (cuantas < 2) return;
    const W = Pantalla.W, ir = d => () => cambiar((actual + d + cuantas) % cuantas);
    for (const d of [-1, 1]) {
      this.caja(e, W / 2 + d * 236, y, 190, 84, { color: 0x4a5b8c, boton: true, accion: ir(d) });
      e.add.graphics({ x: W / 2 + d * 236, y: y - 1 }).fillStyle(0xffffff).fillTriangle(-13 * d, -20, -13 * d, 20, 18 * d, 0);
    }
    for (let i = 0; i < cuantas; i++) e.add.circle(W / 2 + (i - (cuantas - 1) / 2) * 44, y, i === actual ? 13 : 9, i === actual ? 0x9ff0ff : 0x5a6a9a);
  },
  // Pasar de página deslizando el dedo. zona() = [arriba, abajo]; f recibe 1 (siguiente) o -1.
  deslizar(e, zona, f) {
    e.input.on('pointerup', p => {
      const dx = (p.x - p.downX) / Pantalla.R, dy = (p.y - p.downY) / Pantalla.R, y = p.downY / Pantalla.R, [a, b] = zona();
      if (y > a && y < b && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.4) f(dx < 0 ? 1 : -1);
    });
  },

  piezas(e, x, y, n) {   // contador alineado a la derecha
    const t = titulo(e, x, y, String(n), 44, CFG.color.oro).setOrigin(1, 0.5);
    return [t, Arte.imagen(e, x - t.width - 22, y - 2, 'pieza', 1.25)];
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
