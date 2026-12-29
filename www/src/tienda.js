// Pantallas entre oleadas, en orden: item del jefe, mejoras de nivel y tienda.
class Tienda extends Phaser.Scene {
  constructor() { super('Tienda'); }

  create(d) {
    Pantalla.poner(this); Sonido.musica('tienda');
    this.juego = d.juego; this.p = d.juego.p; this.mensaje = ''; this.vista = null;
    const x = d.extra || {};      // al retomar una partida, las mismas mejoras y el mismo item de la caja
    this.opciones = x.opciones || null; this.botin = CFG.items.find(i => i.id === x.botin) || null;
    Anuncios.reponer();
    this.moviendo = -1;     // torreta que se está cambiando de lugar
    this.detalle = null;    // ventana abierta: { torreta: i }, { item: id }, { lista: página }, { datos: true } o { anuncio: i }
    this.dibujar(); this.cameras.main.fadeIn(200, 5, 8, 20);
    // Un instante sin botones: el dedo viene de la pelea.
    this.input.enabled = false; this.time.delayedCall(260, () => { this.input.enabled = true; });
  }

  // Redibuja todo tras cada toque: es una pantalla quieta y así no se desincroniza nada.
  dibujar() {
    for (const c of Progreso.revisar(this.p)) { this.juego.novedades.push(c); this.mensaje = T('★ ¡Nave nueva: {0}!', c.nombre); }
    UI.vaciar(this);
    const { W, H } = Pantalla;
    UI.fondo(this, Oleadas.fondo(this.p.oleada), 0.55);
    if (this.p.cofres.length) this.dibujarBotin(W, H);
    else if (this.p.porElegir > 0) this.dibujarNivel(W, H);
    else this.dibujarTienda(W, H);
    if (this.mensaje) this.avisar(W, H);
    Progreso.guardarPartida(this.p, 'tienda', { opciones: this.opciones, botin: this.botin && this.botin.id });
  }

  hacer(f, sonido) { return () => { this.mensaje = f() || ''; Sonido.tocar(this.mensaje ? 'error' : sonido || 'boton'); this.dibujar(); }; }

  avisar(W, H) {   // cartel que se borra solo
    const y = H - 178, t = UI.ajustado(this, W / 2, y, this.mensaje, 30, 640, '#ffd2b8', '800', 2), c = UI.caja(this, W / 2, y, 700, Math.max(76, t.height + 26), { color: 0x3a2236, borde: 0xff9d7a });
    this.children.bringToTop(t);
    this.tweens.add({ targets: [t, c], alpha: 0, delay: 2600, duration: 350, onComplete: () => { t.destroy(); c.destroy(); } });
  }

  // ---------- Item que soltó un jefe ----------
  dibujarBotin(W, H) {
    const p = this.p;
    if (!this.botin) this.botin = p.itemAlAzar(p.cofres[0]);
    const i = this.botin, listo = () => { p.cofres.shift(); this.botin = null; }, r = CFG.rarezas[i.rareza - 1], y = H * 0.4;
    Arte.imagen(this, W / 2, H * 0.24, 'brillo', 5.4).setTint(r.color).setAlpha(0.45).setBlendMode(1);
    titulo(this, W / 2, H * 0.09, '¡Caja abierta!', 62, '#ffb85a');
    const g = Arte.imagen(this, W / 2, H * 0.24, 'i_' + i.id, 3); this.tweens.add({ targets: g, y: H * 0.24 - 10, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    UI.tarjeta(this, W / 2, y + 130, 660, 280, { rareza: i.rareza - 1, icono: 'i_' + i.id, nombre: i.nombre, tipo: this.tipoDe({ item: i, rareza: i.rareza - 1 }), lineas: Partida.lineasItem(i) });
    UI.boton(this, W / 2, y + 340, 660, 104, 'Quedármelo', this.hacer(() => { p.sumarItem(i); listo(); }, 'compra'), { principal: true, tam: 40 });
    UI.boton(this, W / 2, y + 458, 660, 96, 'Desarmar', this.hacer(() => { p.piezas += p.valorItem(i); listo(); }), { precio: '+' + p.valorItem(i), tam: 34 });
  }

  // ---------- Subir de nivel ----------
  dibujarNivel(W, H) {
    const p = this.p, aire = Math.max(0, H - 1152), alto = 196 + aire * 0.08, y0 = 134 + aire * 0.05;
    this.opciones = this.opciones || p.opcionesDeNivel();
    UI.piezas(this, W - 24, 52, p.piezas);
    titulo(this, 24, 50, T('¡Nivel {0}!', p.nivel - p.porElegir + 1), 56, '#8df07a').setOrigin(0, 0.5);
    UI.ajustado(this, 24, 104, T('+{0} HP máximo. Elegí una mejora:', CFG.exp.hp), 29, 660, '#dfe8ff').setOrigin(0, 0.5);
    this.opciones.forEach((o, i) => UI.tarjeta(this, i % 2 ? 536 : 184, y0 + alto / 2 + Math.floor(i / 2) * (alto + 14), 340, alto, {
      ...o, tipo: CFG.rarezas[o.rareza].nombre, lineas: Partida.lineas(o.da),
      accion: this.hacer(() => { p.aplicar(o.da); p.porElegir--; this.opciones = null; }, 'compra') }));
    const y = y0 + alto * 2 + 14 + 66 + aire * 0.04;
    UI.boton(this, W / 2, y, 560, 96, 'Renovar mejoras', this.hacer(() => {
      if (!p.pagarRenovarNivel()) return 'No te alcanzan las piezas';
      this.opciones = null;
    }), { precio: p.costoNivel, alcanza: p.piezas >= p.costoNivel, tam: 34 });
    texto(this, 24, y + 86, 'Estadísticas', 29, '#ffffff', '800').setOrigin(0, 0.5);
    UI.estadisticas(this, 12, y + 112, W - 24, p, 2);
  }

  // ---------- Tienda ----------
  dibujarTienda(W, H) {
    const p = this.p, conDatos = H >= 1500, datos = conDatos ? UI.altoEstadisticas(p, 2) + 12 : 0;
    const libre = H - 104 - 132 - 190 - 122 - datos - 12, alto = Phaser.Math.Clamp(Math.floor(libre / 2), 280, 344), filas = 1 + Math.max(0, Math.floor((libre - alto * 2) / 82));
    titulo(this, 20, 38, 'Tienda', 46).setOrigin(0, 0.5);
    texto(this, 22, 80, T('Oleada {0} superada', p.oleada), 25, '#c9d6f4').setOrigin(0, 0.5);
    UI.piezas(this, W - 284, 52, p.piezas);
    const c = p.costoRenovar;
    UI.boton(this, W - 142, 52, 260, 88, 'Renovar', this.hacer(() => p.renovar()), { precio: c, alcanza: p.piezas >= c, tam: 30 });

    p.ofertas.forEach((o, i) => this.dibujarOferta(o, i, i % 2 ? 536 : 184, 104 + alto / 2 + Math.floor(i / 2) * (alto + 12), 342, alto));

    let y = 104 + alto * 2 + 12 + 26;
    this.dibujarTorretas(y); y += 190;
    this.dibujarItems(y, filas); y += 40 + filas * 82;
    if (conDatos) UI.estadisticas(this, 10, y, W - 20, p, 2);

    // Abajo: salir, estadísticas (si no entran en la pantalla) y seguir
    const viene = Oleadas.anuncio(p), yb = H - 64, x0 = conDatos ? 180 : 336, an = W - 12 - x0, xs = x0 + an / 2;
    UI.boton(this, 92, yb, 160, 104, 'Guardar\ny salir', () => this.salir(), { tam: 28 });
    if (!conDatos) UI.boton(this, 250, yb, 148, 104, 'Ver\ndatos', () => { this.detalle = { datos: true }; this.dibujar(); }, { tam: 28 });
    UI.caja(this, xs, yb, an, 104, { color: CFG.color.principal, boton: true, accion: () => { this.scene.stop(); this.juego.siguienteOleada(); } });
    UI.ajustado(this, xs, yb - (viene ? 20 : 0), viene === 'Jefe final' ? 'Ir contra el jefe' : T('Empezar oleada {0}', p.oleada + 1), 38, an - 30, '#ffffff', '800').setShadow(0, 2, '#0a1024', 3, false, true);
    if (viene) UI.ajustado(this, xs, yb + 26, T('Próxima: {0}', viene), 26, an - 30, '#ffe3ea', '800').setShadow(0, 2, '#0a1024', 3, false, true);
    if (this.detalle) this.dibujarDetalle(W, H);
  }

  salir() { this.scene.stop('Juego'); this.scene.start('Menu'); }   // ya está guardada

  tipoDe(o) { const n = o.item && this.p.cuantos(o.item); return n ? n : o.arma ? T('{0} · Nivel {1}', CFG.familias[CFG.torretas[o.tipo].familia].nombre, o.nivel) : T('Item · {0}', CFG.rarezas[o.rareza].nombre); }

  dibujarOferta(o, i, x, y, w, h) {
    if (!o) { UI.caja(this, x, y, w, h, { color: CFG.color.panelOscuro, alfa: 0.6 }); texto(this, x, y, 'Comprado', 32, '#7f8fba'); return; }
    const p = this.p, by = y + h / 2 - 52, anuncio = p.conAnuncio(i);
    const comprar = anuncio ? this.hacer(() => { const m = p.sinLugar(i); if (!m) this.detalle = { anuncio: i }; return m; }) : this.hacer(() => p.comprar(i), 'compra');
    UI.tarjeta(this, x, y, w, h, { rareza: o.rareza, icono: o.icono, nombre: o.nombre, accion: comprar, tipo: this.tipoDe(o), lineas: o.arma ? p.lineasTorreta(o) : Partida.lineasItem(o.item), pie: h < 310 ? 86 : 92 });
    UI.boton(this, x - 48, by, w - 116, 84, '', comprar, { precio: o.precio, alcanza: p.piezas >= o.precio, color: anuncio ? 0x5a35b8 : p.piezas >= o.precio ? 0x2f8f56 : 0x3a4262, tam: 36, anuncio });
    UI.caja(this, x + w / 2 - 54, by, 88, 84, { color: o.bloqueada ? 0xd9982a : 0x3a4262, boton: true, accion: this.hacer(() => p.bloquear(i)) });
    UI.candado(this, x + w / 2 - 54, by - 4, 1.2, !o.bloqueada, o.bloqueada ? 1 : 0.7);
  }

  dibujarTorretas(y) {
    const p = this.p, moviendo = this.moviendo, n = p.lugares.length, lado = n > 4 ? 88 : 116, paso = n > 4 ? 94 : 134, x0 = n > 4 ? 12 : 16;
    const t = texto(this, 20, y, moviendo >= 0 ? 'Tocá el lugar nuevo' : T('Torretas ({0}/{1})', p.torretas.filter(t => t).length, n), 29, moviendo >= 0 ? CFG.color.oro : '#ffffff', '800').setOrigin(0, 0.5);
    const b = p.bonusFamilias(), largo = b.length === 1 && b[0].cuantas > 3;      // con muchas iguales, el detalle no entra: se ve al tocar la torreta
    if (b.length && moviendo < 0) UI.ajustado(this, 702, y, b.map(k => `${T(k.nombre)} ×${k.cuantas}` + (b.length < 2 && !largo ? ': ' + Partida.lineas(k.da).map(l => l.t).join(', ') : '')).join('  ·  '), 26, 660 - t.width, CFG.color.bueno).setOrigin(1, 0.5);
    ({ 2: [0, 1], 4: [2, 0, 1, 3], 6: [4, 2, 0, 1, 3, 5] })[n].forEach((l, i) => {     // en el orden en que se ven en la nave
      const x = x0 + lado / 2 + i * paso, cy = y + 24 + 58, t = p.torretas[l];
      const accion = () => {
        this.mensaje = '';
        if (moviendo >= 0) { if (l !== moviendo) p.mover(moviendo, l); this.moviendo = -1; }
        else if (t) this.detalle = { torreta: l };
        this.dibujar();
      };
      if (t) {
        UI.icono(this, x, cy, lado, 't_' + t.tipo, t.nivel - 1, accion);
        for (let q = 0; q < t.nivel; q++) this.add.circle(x - lado / 2 + 16 + q * 17, cy + lado / 2 - 15, 6, 0xffffff).setStrokeStyle(2, 0x0a1024);      // un punto por nivel
        if (p.parejaDe(l) >= 0) { this.add.circle(x + lado / 2 - 18, cy - lado / 2 + 18, 17, 0x2f8f56).setStrokeStyle(3, 0xc8ffd0); this.add.graphics({ x: x + lado / 2 - 18, y: cy - lado / 2 + 18 }).fillStyle(0xffffff).fillTriangle(-9, 5, 9, 5, 0, -9); }     // se puede combinar
      } else UI.caja(this, x, cy, lado, lado, { color: CFG.color.panelOscuro, alfa: 0.75, borde: moviendo >= 0 ? 0xffd84a : 0x3a4a78, accion, sombra: false });
      if (t && l === moviendo) UI.caja(this, x, cy, lado, lado, { color: 0xffd84a, alfa: 0.25, sombra: false });
      if (n > 4) texto(this, x, cy + 74, T(p.lugares[l].nombre).replace(' ', '\n'), 22, '#c9d6f4').setLineSpacing(-6); else UI.ajustado(this, x, cy + 76, p.lugares[l].nombre, 24, paso - 6, '#c9d6f4');
    });
    const x1 = x0 + n * paso, lib = Math.min(146, 712 - x1); this.dibujarNave(712 - lib / 2, y + 92, lib);
  }

  // La nave como va quedando: cada compra le agrega o le agranda algo.
  dibujarNave(x, y, lado) {
    const p = this.p, m = p.modulos(), ahora = JSON.stringify([m, p.torretas]), z = lado / 66 / (p.clase.grande ? 1.1 : 1);
    UI.caja(this, x, y, lado, lado, { color: CFG.color.panelOscuro, alfa: 0.75, borde: 0x3a4a78, sombra: false });
    Arte.imagen(this, x, y, 'brillo', lado / 72).setTint(p.clase.color).setAlpha(0.35).setBlendMode(1);
    Arte.nave(this, x, y, p.clase.id, p.torretas, z, m);
    if (this.vista && this.vista !== ahora) { const b = Arte.imagen(this, x, y, 'brillo', lado / 50).setBlendMode(1); this.tweens.add({ targets: b, alpha: 0, scale: b.scale * 1.5, duration: 420, onComplete: () => b.destroy() }); }
    this.vista = ahora;
  }

  contar() { const c = {}; for (const id of this.p.items) c[id] = (c[id] || 0) + 1; return c; }
  dibujarItems(y, filas) {
    const cuenta = this.contar(), ids = Object.keys(cuenta), lugar = filas * 8, sobran = ids.length > lugar ? ids.length - lugar + 1 : 0;
    texto(this, 20, y, T('Items ({0})', this.p.items.length), 29, '#ffffff', '800').setOrigin(0, 0.5);
    if (!ids.length) texto(this, 20, y + 52, 'Los que compres se guardan acá.', 26, '#c9d6f4').setOrigin(0, 0.5);
    const ver = sobran ? ids.slice(-(lugar - 1)) : ids;
    ver.forEach((id, i) => this.dibujarItem(id, cuenta[id], 54 + (i % 8) * 87.5, y + 60 + Math.floor(i / 8) * 82, 76));
    if (sobran) { const x = 54 + 7 * 87.5, cy = y + 60 + (filas - 1) * 82; UI.caja(this, x, cy, 76, 76, { color: 0x4a5b8c, boton: true, accion: () => { this.detalle = { lista: 0 }; this.dibujar(); } }); texto(this, x, cy - 1, '+' + sobran, 30, '#ffffff', '800'); }
  }
  dibujarItem(id, n, x, y, lado) {
    const it = CFG.items.find(o => o.id === id);
    UI.icono(this, x, y, lado, 'i_' + id, it.rareza - 1, () => { this.detalle = { item: id, lista: this.detalle ? this.detalle.lista : undefined }; this.dibujar(); });
    if (n > 1) texto(this, x + lado / 2 - 3, y + lado / 2 - 13, '×' + n, 26, '#ffffff', '800').setOrigin(1, 0.5).setStroke('#060913', 6);
  }

  // Comprar mirando un anuncio lo que no alcanza a pagar.
  dibujarAnuncio(W, H, i, cerrar) {
    const p = this.p, o = p.ofertas[i], y = UI.marco(this, '', 762, cerrar);
    UI.tarjeta(this, W / 2, y + 138, 656, 276, { rareza: o.rareza, icono: o.icono, nombre: o.nombre, tipo: this.tipoDe(o), lineas: o.arma ? p.lineasTorreta(o) : Partida.lineasItem(o.item) });
    texto(this, W / 2, y + 380, `${T('Te faltan {0} piezas. Mirá un anuncio y es tuyo.', o.precio - p.piezas)}\n${p.piezas ? T('Se gastan las {0} que te quedan.', p.piezas) + ' ' : ''}${T('Una vez por tienda.')}`, 28, '#ffffff').setLineSpacing(4).setWordWrapWidth(640);
    UI.boton(this, W / 2, y + 548, 640, 104, 'Ver anuncio', async () => {
      const r = await Anuncios.ver();
      this.detalle = null;
      this.hacer(() => r !== 'cortado' ? p.comprar(i, true) : 'Cerraste el anuncio: no se compró nada', 'compra')();
    }, { principal: true, anuncio: true, tam: 38 });
    UI.boton(this, W / 2, y + 666, 640, 92, 'Cancelar', cerrar, { tam: 34 });
  }

  // Ventana con el detalle de una torreta o de un item que ya tenés, la lista de items o las estadísticas.
  dibujarDetalle(W, H) {
    const p = this.p, d = this.detalle, cerrar = () => { this.detalle = null; this.dibujar(); };
    if (d.anuncio !== undefined) { this.dibujarAnuncio(W, H, d.anuncio, cerrar); return; }
    if (d.datos) {
      const alto = UI.altoEstadisticas(p), y = UI.marco(this, 'Estadísticas', alto + 226, cerrar);
      UI.estadisticas(this, 50, y, 620, p); UI.boton(this, W / 2, y + alto + 62, 620, 92, 'Cerrar', cerrar, { tam: 34 });
      return;
    }
    if (d.item) {
      const it = CFG.items.find(o => o.id === d.item), volver = d.lista !== undefined ? () => { this.detalle = { lista: d.lista }; this.dibujar(); } : cerrar, y = UI.marco(this, '', 434, volver);
      UI.tarjeta(this, W / 2, y + 138, 656, 276, { rareza: it.rareza - 1, icono: 'i_' + it.id, nombre: it.nombre, tipo: this.tipoDe({ item: it, rareza: it.rareza - 1 }), lineas: Partida.lineasItem(it) });
      UI.boton(this, W / 2, y + 340, 656, 92, 'Cerrar', volver, { tam: 34 });
      return;
    }
    if (d.lista !== undefined) {
      const cuenta = this.contar(), ids = Object.keys(cuenta), por = 30, y = UI.marco(this, T('Items ({0})', p.items.length), 100 + 5 * 110 + 226, cerrar), hojas = Math.ceil(ids.length / por);
      ids.slice(d.lista * por, (d.lista + 1) * por).forEach((id, i) => this.dibujarItem(id, cuenta[id], 85 + (i % 6) * 110, y + 52 + Math.floor(i / 6) * 110, 100));
      UI.paginas(this, y + 5 * 110 + 46, hojas, d.lista, n => { this.detalle = { lista: n }; this.dibujar(); });
      UI.boton(this, W / 2, y + 5 * 110 + 156, 640, 92, 'Cerrar', cerrar, { tam: 34 });
      return;
    }
    const i = d.torreta, t = p.torretas[i], c = CFG.torretas[t.tipo], f = CFG.familias[c.familia], par = p.parejaDe(i), n = par >= 0 ? 4 : 3;
    let y = UI.marco(this, '', 366 + n * 106, cerrar);
    UI.tarjeta(this, W / 2, y + 156, 656, 312, { rareza: t.nivel - 1, icono: 't_' + t.tipo, nombre: T('{0} nivel {1}', c.nombre, t.nivel), tipo: T('Familia {0}', f.nombre),
      lineas: [...p.lineasTorreta(t), { t: T('Con otra de la familia: {0}', Partida.lineas(f.da).map(l => l.t).join(', ')), bueno: true, largo: true }] });
    y += 370;
    const opcion = (r, fn, o) => { UI.boton(this, W / 2, y, 656, 94, r, this.hacer(() => { this.detalle = null; return fn(); }, o && o.principal ? 'nivel' : ''), { tam: 34, ...o }); y += 106; };
    if (par >= 0) opcion(T('Combinar en nivel {0}', t.nivel + 1), () => p.combinar(i), { principal: true });
    if (p.lugares.length > 1) opcion('Mover de lugar', () => { this.moviendo = i; });
    opcion('Reciclar', () => p.vender(i), { precio: '+' + p.valorVenta(i) });
    opcion('Cerrar', () => '');
  }
}
