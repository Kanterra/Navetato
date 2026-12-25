// Elección de nave, dificultad y modo.
class Hangar extends Phaser.Scene {
  constructor() { super('Hangar'); }

  create() {
    Pantalla.poner(this); Sonido.musica('menu'); Sonido.atenuar(false);
    this.elegida = Progreso.clase; this.dif = Progreso.dificultad; this.infinito = Progreso.infinito;
    this.guardada = Progreso.leerPartida(); this.seguro = false;
    this.dibujar(); this.cameras.main.fadeIn(200, 5, 8, 20);
    const girar = () => Pantalla.revisarGiro();
    window.addEventListener('resize', girar);
    this.events.once('shutdown', () => window.removeEventListener('resize', girar));
  }

  dibujar() {
    UI.vaciar(this);
    const { W, H } = Pantalla, aire = Math.max(0, H - 1152), c = CFG.clases.find(k => k.id === this.elegida), abierta = Progreso.claseAbierta(c.id);
    UI.fondo(this, 'azul', 0.45, [0.1, 0.92, 1.5]);
    titulo(this, 22, 44, 'Elegí tu nave', 40).setOrigin(0, 0.5);
    texto(this, W - 178, 46, CFG.clases.filter(k => Progreso.claseAbierta(k.id)).length + '/' + CFG.clases.length, 24, CFG.color.suave, '800').setOrigin(1, 0.5);
    UI.boton(this, W - 92, 46, 144, 60, 'Volver', () => this.scene.start('Menu'), { tam: 24 });

    // Las naves. De las bloqueadas no se muestra cómo son.
    const y0 = 134 + aire * 0.03, paso = 90 + aire * 0.04;
    CFG.clases.forEach((k, i) => {
      const x = 48.5 + (i % 8) * 89, y = y0 + Math.floor(i / 8) * paso, si = Progreso.claseAbierta(k.id), sel = k.id === this.elegida;
      UI.caja(this, x, y, 84, 84, { color: sel ? 0x3a78b8 : si ? CFG.color.panel : CFG.color.panelOscuro, alfa: si ? 1 : 0.8, borde: sel ? 0x9ff0ff : 0x3a4a78, accion: () => { this.elegida = k.id; this.dibujar(); } });
      if (si) { Arte.imagen(this, x, y, 'brillo', 1.1).setTint(k.color).setAlpha(0.22).setBlendMode(1); Arte.nave(this, x, y + 1, k.id, k.torretas, 1.06); }
      else { titulo(this, x, y - 8, '?', 34, '#4a5a88'); UI.candado(this, x, y + 21, 0.55, false, 0.6); }
      const v = Progreso.victorias[k.id] || 0;      // un punto por dificultad ganada con esta nave
      for (let q = 0; q < v; q++) this.add.circle(x - 32 + q * 13, y - 32, 5, CFG.dificultades[q].color).setStrokeStyle(2, 0xffffff, 0.8);
    });

    // Detalle de la elegida
    const alto = 372 + aire * 0.12, y1 = y0 + paso * 2 + 54 + aire * 0.03 + alto / 2, arr = y1 - alto / 2;
    UI.caja(this, W / 2, y1, 688, alto, { color: CFG.color.panel, alfa: 0.94, borde: abierta ? 0x4f86c8 : 0x3a4a78 });
    const izq = (x, y, t, tam, color, peso, ancho) => UI.ajustado(this, x, y, t, tam, ancho || 440, color, peso).setOrigin(0, 0.5);
    if (abierta) {
      Arte.imagen(this, 124, arr + 122, 'brillo', 3.4).setTint(c.color).setAlpha(0.35).setBlendMode(1);
      Arte.nave(this, 124, arr + 122, c.id, c.torretas, 2.9);
      titulo(this, 240, arr + 38, c.nombre, 36).setOrigin(0, 0.5);
      izq(240, arr + 76, T('Empieza con: {0}', c.torretas.map(t => T(CFG.torretas[t].nombre)).join(T(' y '))), 21, CFG.color.suave, '700', 440);
      let y = arr + 104;
      for (const r of c.reglas) { const t = texto(this, 240, y, '• ' + T(r), 20, CFG.color.oro, '700').setOrigin(0, 0).setAlign('left').setWordWrapWidth(444); y += t.height + 4; }
      const datos = Partida.lineas(c.da); let x = 240; y += 6;
      for (const l of datos) { const t = texto(this, x, y, l.t, 19, l.bueno ? CFG.color.bueno : CFG.color.malo, '800').setOrigin(0, 0); if (x + t.width > 684) { x = 240; y += 26; t.setPosition(x, y); } x += t.width + 18; }
      const it = CFG.items.find(k => k.clase === c.id), listo = Progreso.itemAbierto(it), yi = arr + alto - 38;
      if (listo) UI.icono(this, 56, yi, 54, 'i_' + it.id, it.rareza - 1); else UI.candado(this, 56, yi - 4, 1, false, 0.8);
      izq(96, yi, listo ? T('{0}: ya aparece en la tienda', it.nombre) : T('Ganá con esta nave para sumar a la tienda: {0}', it.nombre), 21, listo ? CFG.color.bueno : '#dfe8ff', '700', 580);
    } else {
      const [como, marca] = Progreso.comoSeAbre(c), m = arr + alto / 2;
      UI.candado(this, W / 2, m - 118, 1.9, false, 0.8);
      titulo(this, W / 2, m - 36, c.nombre, 42);
      texto(this, W / 2, m + 18, 'Para desbloquearla:', 22, CFG.color.suave);
      UI.ajustado(this, W / 2, m + 54, como, 27, 640, CFG.color.oro, '800');
      if (marca) texto(this, W / 2, m + 98, marca, 22, CFG.color.suave);
    }

    // Dificultad y modo
    const y2 = arr + alto + 66 + aire * 0.06;
    CFG.dificultades.forEach((d, i) => {
      const x = 130 + i * 230, ok = Progreso.dificultadAbierta(i), sel = i === this.dif;
      UI.caja(this, x, y2, 218, 92, { color: ok ? (sel ? d.color : CFG.color.panel) : CFG.color.panelOscuro, alfa: ok ? 1 : 0.8, borde: sel ? 0xffffff : 0x3a4a78, accion: () => { if (ok) { this.dif = i; this.dibujar(); } } });
      titulo(this, x, y2 - 16, d.nombre, 25, ok ? '#ffffff' : '#6f7fae');
      UI.ajustado(this, x, y2 + 22, ok ? d.texto : T('Superá {0}', CFG.dificultades[i - 1].nombre), 17, 200, ok ? '#e8eeff' : '#8492be');
    });
    const y3 = y2 + 98 + aire * 0.04, rec = Progreso.records[c.id];
    [[false, 'Campaña', '20 oleadas y jefe final'], [true, 'Infinito', rec ? T('Récord: oleada {0}', rec) : 'Sin final: ¿hasta dónde llegás?']].forEach(([v, n, t], i) => {
      const x = 187 + i * 346, sel = this.infinito === v;
      UI.caja(this, x, y3, 334, 84, { color: sel ? 0x7a4fd0 : CFG.color.panel, borde: sel ? 0xffffff : 0x3a4a78, accion: () => { this.infinito = v; this.dibujar(); } });
      titulo(this, x, y3 - 14, n, 25); UI.ajustado(this, x, y3 + 20, t, 17, 310, '#e8eeff');
    });

    if (this.seguro) UI.ajustado(this, W / 2, H - 116, T('Vas a perder tu partida guardada (oleada {0})', this.guardada.oleada), 21, 660, '#ffb48a', '800').setStroke('#0a0e1a', 5);
    if (abierta) UI.boton(this, W / 2, H - 56, 500, 86, this.seguro ? 'Empezar igual' : 'Despegar', () => {
      if (this.guardada && !this.seguro) { this.seguro = true; this.dibujar(); return; }
      Progreso.clase = this.elegida; Progreso.dificultad = this.dif; Progreso.infinito = this.infinito; Progreso.guardar();
      this.scene.start('Juego', { clase: this.elegida, dificultad: this.dif, infinito: this.infinito });
    }, { principal: true, tam: 34 });
    else UI.boton(this, W / 2, H - 56, 500, 86, 'Nave bloqueada', () => {}, { color: 0x303a5c, tam: 28 });
  }
}
