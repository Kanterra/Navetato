// Elección de nave, dificultad y modo.
class Hangar extends Phaser.Scene {
  constructor() { super('Hangar'); }

  create() {
    Pantalla.poner(this); Sonido.musica('menu'); Sonido.atenuar(false);
    this.elegida = Progreso.clase; this.dif = Progreso.dificultad; this.infinito = Progreso.infinito;
    this.guardada = Progreso.leerPartida(); this.ventana = null;       // ventana abierta: 'dificultad', 'modo' o 'perder'
    // 3 filas de 4 en pantallas altas y 2 de 3 en las cortas: con 36 naves, todas las páginas quedan llenas
    this.filas = Pantalla.H >= 1440 ? 3 : 2; this.col = this.filas > 2 ? 4 : 3; this.porPagina = this.filas * this.col; this.paginas = Math.ceil(CFG.clases.length / this.porPagina);
    this.pagina = Math.floor(CFG.clases.findIndex(c => c.id === this.elegida) / this.porPagina);
    this.dibujar(); this.cameras.main.fadeIn(200, 5, 8, 20);
    UI.deslizar(this, () => this.ventana ? [0, 0] : [104, this.finGrilla], d => { this.pagina = (this.pagina + d + this.paginas) % this.paginas; this.dibujar(); });
    const girar = () => Pantalla.revisarGiro();
    window.addEventListener('resize', girar);
    this.events.once('shutdown', () => window.removeEventListener('resize', girar));
  }

  dibujar() {
    UI.vaciar(this);
    const { W, H } = Pantalla, c = CFG.clases.find(k => k.id === this.elegida), abierta = Progreso.claseAbierta(c.id);
    UI.fondo(this, 'azul', 0.45, [0.1, 0.92, 1.5]);
    titulo(this, 22, 54, 'Elegí tu nave', 44).setOrigin(0, 0.5);
    texto(this, W - 186, 56, CFG.clases.filter(k => Progreso.claseAbierta(k.id)).length + '/' + CFG.clases.length, 30, CFG.color.suave, '800').setOrigin(1, 0.5);
    UI.boton(this, W - 92, 54, 160, 88, 'Volver', () => this.scene.start('Menu'), { tam: 32 });

    // Las naves, de a páginas. De las bloqueadas no se muestra cómo son.
    const alto = H < 1240 ? 124 : 156, paso = alto + 8, y0 = 112 + alto / 2;
    CFG.clases.slice(this.pagina * this.porPagina, (this.pagina + 1) * this.porPagina).forEach((k, i) => {
      const an = 704 / this.col, x = 8 + an * (i % this.col + 0.5), y = y0 + Math.floor(i / this.col) * paso, si = Progreso.claseAbierta(k.id), sel = k.id === this.elegida;
      UI.caja(this, x, y, an - 8, alto, { color: sel ? 0x3a78b8 : si ? CFG.color.panel : CFG.color.panelOscuro, alfa: si ? 1 : 0.8, borde: sel ? 0x9ff0ff : 0x3a4a78, accion: () => { this.elegida = k.id; this.dibujar(); } });
      if (si) { Arte.imagen(this, x, y - 16, 'brillo', alto / 92).setTint(k.color).setAlpha(0.26).setBlendMode(1); Arte.nave(this, x, y - 15, k.id, k.torretas, alto / 96); UI.ajustado(this, x, y + alto / 2 - 20, k.nombre, this.col < 4 ? 28 : 24, an - 20, sel ? '#ffffff' : '#c9d6f4', '800'); }
      else { titulo(this, x, y - 14, '?', alto * 0.38, '#4a5a88'); UI.candado(this, x, y + alto / 2 - 30, 1, false, 0.65); }
      const v = Progreso.victorias[k.id] || 0;      // un punto por dificultad ganada con esta nave
      for (let q = 0; q < v; q++) this.add.circle(x - an / 2 + 22 + q * 22, y - alto / 2 + 18, 8, CFG.dificultades[q].color).setStrokeStyle(2, 0xffffff, 0.8);
    });
    this.finGrilla = 112 + this.filas * paso;
    UI.paginas(this, this.finGrilla + 44, this.paginas, this.pagina, n => { this.pagina = n; this.dibujar(); });

    // Abajo: dificultad, modo y despegar
    const yb = H - 64, y2 = yb - 122, d = CFG.dificultades[this.dif];
    const elegir = (x, rotulo, valor, color, cual) => {
      UI.caja(this, x, y2, 342, 108, { color, borde: 0x9fb4e8, accion: () => { this.ventana = cual; this.dibujar(); } });
      texto(this, x - 152, y2 - 26, rotulo, 24, '#e8eeff').setOrigin(0, 0.5); UI.ajustado(this, x - 152, y2 + 16, valor, 34, 260, '#ffffff', '800').setOrigin(0, 0.5);
      this.add.graphics({ x: x + 136, y: y2 }).fillStyle(0xffffff, 0.9).fillTriangle(-14, -8, 14, -8, 0, 12);
    };
    elegir(183, 'Dificultad', d.nombre, d.color, 'dificultad');
    elegir(537, 'Modo', this.infinito ? 'Infinito' : 'Campaña', this.infinito ? 0x7a4fd0 : 0x2f6fb8, 'modo');
    if (abierta) UI.boton(this, W / 2, yb, 696, 104, 'Despegar', () => { if (this.guardada) { this.ventana = 'perder'; this.dibujar(); } else this.despegar(); }, { principal: true, tam: 44 });
    else UI.boton(this, W / 2, yb, 696, 104, 'Nave bloqueada', () => {}, { color: 0x303a5c, tam: 36 });

    this.dibujarNave(c, abierta, this.finGrilla + 94, y2 - 68);
    if (this.ventana) this.dibujarVentana();
  }

  // Todo lo de la nave elegida, entre las alturas arr y aba.
  dibujarNave(c, abierta, arr, aba) {
    const W = Pantalla.W, alto = aba - arr, amplio = alto > 540, m = arr + alto / 2;
    UI.caja(this, W / 2, m, 696, alto, { color: CFG.color.panel, alfa: 0.94, borde: abierta ? 0x4f86c8 : 0x3a4a78 });
    if (!abierta) {
      const [como, marca] = Progreso.comoSeAbre(c);
      UI.candado(this, W / 2, m - 136, 2.2, false, 0.8);
      titulo(this, W / 2, m - 52, c.nombre, 48);
      texto(this, W / 2, m + 6, 'Para desbloquearla:', 28, CFG.color.suave);
      UI.ajustado(this, W / 2, m + 66, como, 32, 650, CFG.color.oro, '800', 2);
      if (marca) texto(this, W / 2, m + 130, marca, 28, CFG.color.suave);
      return;
    }
    const lado = amplio ? 250 : alto < 400 ? 132 : 176, cx = 24 + lado / 2, xt = lado + 40, z = lado / 72;
    Arte.imagen(this, cx, arr + 14 + lado / 2, 'brillo', lado / 72).setTint(c.color).setAlpha(0.4).setBlendMode(1);
    Arte.nave(this, cx, arr + 14 + lado / 2, c.id, c.torretas, z);
    const yn = arr + (amplio ? 62 : 44);
    UI.ajustado(this, xt, yn, c.nombre, amplio ? 50 : 44, 690 - xt, '#ffffff', '800').setOrigin(0, 0.5);
    const empieza = UI.ajustado(this, xt, yn + (amplio ? 42 : 32), T('Empieza con: {0}', c.torretas.map(t => T(CFG.torretas[t].nombre)).join(T(' y '))), 27, 690 - xt, '#c9d6f4', '700', 2).setOrigin(0, 0).setAlign('left');
    const v = Progreso.victorias[c.id] || 0;
    if (v) UI.ajustado(this, xt, empieza.y + empieza.height + 22, T('Ganada en {0}', CFG.dificultades[v - 1].nombre), 26, 690 - xt, CFG.color.bueno, '800').setOrigin(0, 0.5);

    // Reglas y datos: tan grandes como entren
    const it = CFG.items.find(k => k.clase === c.id), listo = Progreso.itemAbierto(it), yi = aba - 46, y0 = arr + lado + 26, cabe = yi - 46 - y0;
    for (let tam = 30; ; tam--) {
      let y = y0, x = 30; const l = [];
      for (const r of c.reglas) { const t = texto(this, 30, y, '• ' + T(r), tam, CFG.color.oro, '700').setOrigin(0, 0).setAlign('left').setLineSpacing(-3).setWordWrapWidth(660); y += t.height + 3; l.push(t); }
      y += 6;
      for (const o of Partida.lineasNave(c)) { const t = texto(this, x, y, o.t, tam - 1, o.bueno ? CFG.color.bueno : CFG.color.malo, '800').setOrigin(0, 0); if (x + t.width > 692) { x = 30; y += tam + 8; t.setPosition(x, y); } x += t.width + 24; l.push(t); }
      if (y + tam + 8 - y0 <= cabe || tam <= 21) break;
      l.forEach(t => t.destroy());
    }
    if (listo) UI.icono(this, 62, yi, 70, 'i_' + it.id, it.rareza - 1); else UI.candado(this, 62, yi - 6, 1.3, false, 0.8);
    UI.ajustado(this, 110, yi, listo ? T('{0}: ya aparece en la tienda', it.nombre) : T('Ganá con esta nave para sumar a la tienda: {0}', it.nombre), 27, 580, listo ? CFG.color.bueno : '#dfe8ff', '700', 2).setOrigin(0, 0.5).setAlign('left');
  }

  dibujarVentana() {
    const { W } = Pantalla, cerrar = () => { this.ventana = null; this.dibujar(); }, rec = Progreso.records[this.elegida];
    if (this.ventana === 'perder') {
      const y = UI.marco(this, 'Partida guardada', 440, cerrar);
      texto(this, W / 2, y + 50, T('Vas a perder tu partida guardada (oleada {0})', this.guardada.oleada), 32, '#ffb48a', '800').setWordWrapWidth(630);
      UI.boton(this, W / 2, y + 162, 620, 96, 'Empezar igual', () => this.despegar(), { principal: true, tam: 36 });
      UI.boton(this, W / 2, y + 272, 620, 96, 'Volver', cerrar, { tam: 34 });
      return;
    }
    const dif = this.ventana === 'dificultad';
    const l = dif ? CFG.dificultades.map((d, i) => { const ok = Progreso.dificultadAbierta(i); return { n: d.nombre, t: ok ? d.texto : T('Superá {0}', CFG.dificultades[i - 1].nombre), color: d.color, ok, sel: i === this.dif, poner: () => { this.dif = i; } }; })
      : [{ n: 'Campaña', t: '20 oleadas y jefe final', color: 0x2f6fb8, ok: true, sel: !this.infinito, poner: () => { this.infinito = false; } }, { n: 'Infinito', t: rec ? T('Récord: oleada {0}', rec) : 'Sin final: ¿hasta dónde llegás?', color: 0x7a4fd0, ok: true, sel: this.infinito, poner: () => { this.infinito = true; } }];
    const y = UI.marco(this, dif ? 'Dificultad' : 'Modo', 130 + l.length * 150 + 116, cerrar);
    l.forEach((o, i) => {
      const cy = y + 66 + i * 150;
      UI.caja(this, W / 2, cy, 644, 136, { color: o.ok ? o.color : CFG.color.panelOscuro, alfa: o.ok ? 1 : 0.85, borde: o.sel ? 0xffffff : 0x3a4a78, accion: () => { if (o.ok) { o.poner(); cerrar(); } } });
      titulo(this, W / 2, cy - 24, o.n, 42, o.ok ? '#ffffff' : '#8f9dca');
      UI.ajustado(this, W / 2, cy + 32, o.t, 28, 600, o.ok ? '#f2f6ff' : '#a9b7da');
      if (!o.ok) UI.candado(this, 90, cy - 6, 1.5, false, 0.7);
    });
    UI.boton(this, W / 2, y + l.length * 150 + 52, 644, 92, 'Volver', cerrar, { tam: 34 });
  }

  despegar() {
    Progreso.clase = this.elegida; Progreso.dificultad = this.dif; Progreso.infinito = this.infinito; Progreso.guardar();
    Carga.partida({ clase: this.elegida, dificultad: this.dif, infinito: this.infinito });
  }
}
