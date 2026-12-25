// Pantallas entre oleadas, en orden: item del jefe, mejoras de nivel y tienda.
class Tienda extends Phaser.Scene {
  constructor() { super('Tienda'); }

  create(d) {
    Pantalla.poner(this); Sonido.musica('tienda');
    this.juego = d.juego; this.p = d.juego.p; this.mensaje = '';
    const x = d.extra || {};      // al retomar una partida, las mismas mejoras y el mismo item de la caja
    this.opciones = x.opciones || null; this.botin = CFG.items.find(i => i.id === x.botin) || null;
    Anuncios.reponer();
    this.moviendo = -1;     // torreta que se está cambiando de lugar
    this.detalle = null;    // ventana abierta: { torreta: i } o { item: id }
    this.dibujar(); this.cameras.main.fadeIn(200, 5, 8, 20);
  }

  // Redibuja todo tras cada toque: es una pantalla quieta y así no se desincroniza nada.
  dibujar() {
    for (const c of Progreso.revisar(this.p)) { this.juego.novedades.push(T('Nave nueva: {0}', c.nombre)); this.mensaje = T('★ ¡Nave nueva: {0}!', c.nombre); }
    UI.vaciar(this);
    const { W, H } = Pantalla;
    UI.fondo(this, Oleadas.fondo(this.p.oleada), 0.55);
    if (this.p.cofres.length) this.dibujarBotin(W, H);
    else if (this.p.porElegir > 0) this.dibujarNivel(W, H);
    else this.dibujarTienda(W, H);
    Progreso.guardarPartida(this.p, 'tienda', { opciones: this.opciones, botin: this.botin && this.botin.id });
  }

  hacer(f, sonido) { return () => { this.mensaje = f() || ''; Sonido.tocar(this.mensaje ? 'error' : sonido || 'boton'); this.dibujar(); }; }

  // ---------- Item que soltó un jefe ----------
  dibujarBotin(W, H) {
    const p = this.p;
    if (!this.botin) this.botin = p.itemAlAzar(p.cofres[0]);
    const i = this.botin, listo = () => { p.cofres.shift(); this.botin = null; }, r = CFG.rarezas[i.rareza - 1];
    Arte.imagen(this, W / 2, H * 0.27, 'brillo', 4.6).setTint(r.color).setAlpha(0.4).setBlendMode(1);
    titulo(this, W / 2, H * 0.12, '¡Caja abierta!', 54, '#ffb85a');
    Arte.imagen(this, W / 2, H * 0.25, 'i_' + i.id, 2.4);
    UI.tarjeta(this, W / 2, H * 0.36 + 125, 500, 240, { rareza: i.rareza - 1, icono: 'i_' + i.id, nombre: i.nombre, tipo: T('Item · {0}', r.nombre), lineas: Partida.lineasItem(i) });
    UI.boton(this, W / 2, H * 0.36 + 304, 500, 80, 'Quedármelo', this.hacer(() => { p.sumarItem(i); listo(); }, 'compra'), { principal: true });
    UI.boton(this, W / 2, H * 0.36 + 396, 500, 72, 'Desarmar', this.hacer(() => { p.piezas += p.valorItem(i); listo(); }), { precio: '+' + p.valorItem(i) });
  }

  // ---------- Subir de nivel ----------
  dibujarNivel(W, H) {
    const p = this.p, aire = (H - 1152) / 4;
    this.opciones = this.opciones || p.opcionesDeNivel();
    UI.piezas(this, W - 24, 46, p.piezas);
    titulo(this, 24, 46, T('¡Nivel {0}!', p.nivel - p.porElegir + 1), 46, '#8df07a').setOrigin(0, 0.5);
    texto(this, 24, 96, T('+{0} HP máximo. Elegí una mejora:', CFG.exp.hp), 23, CFG.color.suave).setOrigin(0, 0.5);
    this.opciones.forEach((o, i) => UI.tarjeta(this, i % 2 ? 533 : 187, 216 + aire * 0.4 + Math.floor(i / 2) * 178, 334, 166, {
      ...o, tipo: CFG.rarezas[o.rareza].nombre, lineas: Partida.lineas(o.da),
      accion: this.hacer(() => { p.aplicar(o.da); p.porElegir--; this.opciones = null; }, 'compra') }));
    const y = 530 + aire * 0.6;
    UI.boton(this, W / 2, y, 420, 68, 'Renovar mejoras', this.hacer(() => {
      if (!p.pagarRenovarNivel()) return 'No te alcanzan las piezas';
      this.opciones = null;
    }), { precio: p.costoNivel, alcanza: p.piezas >= p.costoNivel });
    if (this.mensaje) texto(this, W / 2, y + 56, this.mensaje, 23, '#ffb48a');
    UI.estadisticas(this, W / 2 - 170, y + 90, 340, p);
  }

  // ---------- Tienda ----------
  dibujarTienda(W, H) {
    const p = this.p, aire = Math.max(0, H - 1152), alto = 244 + aire * 0.14;
    titulo(this, 22, 34, 'Tienda', 38).setOrigin(0, 0.5);
    texto(this, 24, 72, T('Oleada {0} superada', p.oleada), 19, CFG.color.suave).setOrigin(0, 0.5);
    UI.piezas(this, W - 268, 48, p.piezas);
    const c = p.costoRenovar;
    UI.boton(this, W - 133, 48, 226, 66, 'Renovar', this.hacer(() => p.renovar()), { precio: c, alcanza: p.piezas >= c, tam: 25 });

    p.ofertas.forEach((o, i) => this.dibujarOferta(o, i, i % 2 ? 533 : 187, 94 + alto / 2 + Math.floor(i / 2) * (alto + 10), 334, alto));

    const y = 94 + alto * 2 + 30 + aire * 0.08, xs = 482;
    this.dibujarTorretas(y);
    this.dibujarItems(y + 168 + aire * 0.05, aire);
    texto(this, xs, y, 'Estadísticas', 22, '#ffffff', '800').setOrigin(0, 0.5);
    UI.estadisticas(this, xs, y + 18, 222, p);

    const viene = Oleadas.anuncio(p);
    if (this.mensaje) texto(this, W / 2, H - 110, this.mensaje, 23, '#ffb48a', '800');
    else if (viene) texto(this, W / 2, H - 110, T('Próxima: {0}', viene), 23, '#ff9db4', '800');
    UI.boton(this, 98, H - 54, 164, 82, 'Guardar\ny salir', () => this.salir(), { tam: 21 });
    UI.boton(this, 446, H - 54, 508, 82, viene === 'Jefe final' ? 'Ir contra el jefe' : T('Empezar oleada {0}', p.oleada + 1),
      () => { this.scene.stop(); this.juego.siguienteOleada(); }, { principal: true, tam: 30 });
    if (this.detalle) this.dibujarDetalle(W, H);
  }

  salir() { this.scene.stop('Juego'); this.scene.start('Menu'); }   // ya está guardada

  dibujarOferta(o, i, x, y, w, h) {
    if (!o) { UI.caja(this, x, y, w, h, { color: CFG.color.panelOscuro, alfa: 0.6 }); texto(this, x, y, 'Comprado', 24, '#5f6f9a'); return; }
    const p = this.p, by = y + h / 2 - 35, anuncio = p.conAnuncio(i);
    const comprar = anuncio ? this.hacer(() => { const m = p.sinLugar(i); if (!m) this.detalle = { anuncio: i }; return m; }) : this.hacer(() => p.comprar(i), 'compra');
    UI.tarjeta(this, x, y, w, h, { rareza: o.rareza, icono: o.icono, nombre: o.nombre, accion: comprar,
      tipo: o.arma ? T('{0} · Nivel {1}', CFG.familias[CFG.torretas[o.tipo].familia].nombre, o.nivel) : T('Item · {0}', CFG.rarezas[o.rareza].nombre),
      lineas: o.arma ? p.lineasTorreta(o) : Partida.lineasItem(o.item) });
    UI.boton(this, x - 36, by, w - 100, 50, '', comprar, { precio: o.precio, alcanza: p.piezas >= o.precio, color: anuncio ? 0x5a35b8 : p.piezas >= o.precio ? 0x2f8f56 : 0x3a4262, tam: 27, anuncio });
    UI.caja(this, x + w / 2 - 44, by, 62, 50, { color: o.bloqueada ? 0xd9982a : 0x3a4262, boton: true, accion: this.hacer(() => p.bloquear(i)) });
    UI.candado(this, x + w / 2 - 44, by - 3, 0.85, !o.bloqueada, o.bloqueada ? 1 : 0.7);
  }

  dibujarTorretas(y) {
    const p = this.p, moviendo = this.moviendo, n = p.lugares.length, seis = n === 6, lado = seis ? 68 : 98, paso = seis ? 75 : 112;
    texto(this, 22, y, moviendo >= 0 ? 'Tocá el lugar nuevo' : T('Torretas ({0}/{1})', p.torretas.filter(t => t).length, n), 22, moviendo >= 0 ? CFG.color.oro : '#ffffff', '800').setOrigin(0, 0.5);
    (seis ? [4, 2, 0, 1, 3, 5] : [2, 0, 1, 3]).forEach((l, i) => {     // en el orden en que se ven en la nave
      const x = 22 + lado / 2 + i * paso, cy = y + 20 + 49, t = p.torretas[l];
      const accion = () => {
        this.mensaje = '';
        if (moviendo >= 0) { if (l !== moviendo) p.mover(moviendo, l); this.moviendo = -1; }
        else if (t) this.detalle = { torreta: l };
        this.dibujar();
      };
      if (t) { UI.icono(this, x, cy, lado, 't_' + t.tipo, t.nivel - 1, accion); if (p.parejaDe(l) >= 0) texto(this, x + lado / 2 - 6, cy - lado / 2 + 13, '⇧', 22, '#8df07a', '800').setOrigin(1, 0.5); }
      else UI.caja(this, x, cy, lado, lado, { color: CFG.color.panelOscuro, alfa: 0.75, borde: moviendo >= 0 ? 0xffd84a : 0x3a4a78, accion, sombra: false });
      if (t && l === moviendo) UI.caja(this, x, cy, lado, lado, { color: 0xffd84a, alfa: 0.25, sombra: false });
      texto(this, x, cy + 60, p.lugares[l].nombre, seis ? 13 : 16, CFG.color.suave);
    });
  }

  dibujarItems(y, aire) {
    const p = this.p, cuenta = {};
    for (const id of p.items) cuenta[id] = (cuenta[id] || 0) + 1;
    const ids = Object.keys(cuenta), filas = aire > 260 ? 5 : aire > 130 ? 4 : 3, lado = ids.length > filas * 7 ? 47 : 56, cols = lado === 47 ? 9 : 7, paso = lado === 47 ? 50 : 63, f = Math.floor(filas * 63 / paso);
    texto(this, 22, y, T('Items ({0})', p.items.length), 22, '#ffffff', '800').setOrigin(0, 0.5);
    if (!ids.length) texto(this, 22, y + 38, 'Los que compres se guardan acá.', 19, CFG.color.suave).setOrigin(0, 0.5);
    const ver = ids.slice(-f * cols);
    ver.forEach((id, i) => {
      const it = CFG.items.find(o => o.id === id), x = 22 + lado / 2 + (i % cols) * paso, cy = y + 18 + lado / 2 + Math.floor(i / cols) * paso;
      UI.icono(this, x, cy, lado, 'i_' + id, it.rareza - 1, () => { this.detalle = { item: id }; this.dibujar(); });
      if (cuenta[id] > 1) texto(this, x + lado / 2 - 2, cy + lado / 2 - 9, '×' + cuenta[id], 18, '#ffffff', '800').setOrigin(1, 0.5).setStroke('#060913', 5);
    });
    p.bonusFamilias().forEach((b, i) => UI.ajustado(this, 22, y + 34 + Math.max(1, Math.ceil(ver.length / cols)) * paso + i * 25, `${T(b.nombre)} ×${b.cuantas}: ${Partida.lineas(b.da).map(l => l.t).join(', ')}`, 19, 440, CFG.color.bueno).setOrigin(0, 0.5));
  }

  // Comprar mirando un anuncio lo que no alcanza a pagar.
  dibujarAnuncio(W, cy, i, cerrar) {
    const p = this.p, o = p.ofertas[i];
    UI.tarjeta(this, W / 2, cy, 500, 240, { rareza: o.rareza, icono: o.icono, nombre: o.nombre, tipo: o.arma ? T('{0} · Nivel {1}', CFG.familias[CFG.torretas[o.tipo].familia].nombre, o.nivel) : T('Item · {0}', CFG.rarezas[o.rareza].nombre),
      lineas: o.arma ? p.lineasTorreta(o) : Partida.lineasItem(o.item) });
    UI.caja(this, W / 2, cy + 184, 540, 108, { color: CFG.color.panelOscuro });
    texto(this, W / 2, cy + 184, `${T('Te faltan {0} piezas. Mirá un anuncio y es tuyo.', o.precio - p.piezas)}\n${p.piezas ? T('Se gastan las {0} que te quedan.', p.piezas) + ' ' : ''}${T('Una vez por tienda.')}`, 20, '#ffffff').setLineSpacing(8);
    UI.boton(this, W / 2, cy + 290, 500, 78, 'Ver anuncio', async () => {
      const r = await Anuncios.ver();
      this.detalle = null;
      this.hacer(() => r !== 'cortado' ? p.comprar(i, true) : 'Cerraste el anuncio: no se compró nada', 'compra')();
    }, { principal: true, anuncio: true, tam: 30 });
    UI.boton(this, W / 2, cy + 378, 500, 72, 'Cancelar', cerrar);
  }

  // Ventana con el detalle de una torreta o de un item que ya tenés.
  dibujarDetalle(W, H) {
    const p = this.p, d = this.detalle, cerrar = () => { this.detalle = null; this.dibujar(); }, cy = H * 0.34;
    this.add.rectangle(W / 2, H / 2, W, H, 0x04060f, 0.8).setInteractive().on('pointerup', cerrar);
    if (d.anuncio !== undefined) { this.dibujarAnuncio(W, cy, d.anuncio, cerrar); return; }
    if (d.item) {
      const it = CFG.items.find(o => o.id === d.item);
      UI.tarjeta(this, W / 2, cy, 500, 240, { rareza: it.rareza - 1, icono: 'i_' + it.id, nombre: it.nombre, tipo: T('Item · {0}', CFG.rarezas[it.rareza - 1].nombre), lineas: Partida.lineasItem(it) });
      UI.boton(this, W / 2, cy + 176, 500, 74, 'Cerrar', cerrar);
      return;
    }
    const i = d.torreta, t = p.torretas[i], c = CFG.torretas[t.tipo], f = CFG.familias[c.familia], par = p.parejaDe(i);
    UI.tarjeta(this, W / 2, cy, 500, 270, { rareza: t.nivel - 1, icono: 't_' + t.tipo, nombre: T('{0} nivel {1}', c.nombre, t.nivel), tipo: T('Familia {0}', f.nombre),
      lineas: [...p.lineasTorreta(t), { t: T('Con otra de la familia: {0}', Partida.lineas(f.da).map(l => l.t).join(', ')), bueno: true, largo: true }] });
    let y = cy + 190;
    const opcion = (r, fn, o) => { UI.boton(this, W / 2, y, 500, 74, r, this.hacer(() => { this.detalle = null; return fn(); }, o && o.principal ? 'nivel' : ''), o); y += 86; };
    if (par >= 0) opcion(T('Combinar en nivel {0}', t.nivel + 1), () => p.combinar(i), { principal: true });
    opcion('Mover de lugar', () => { this.moviendo = i; });
    opcion('Reciclar', () => p.vender(i), { precio: '+' + p.valorVenta(i) });
    opcion('Cerrar', () => '');
  }
}
