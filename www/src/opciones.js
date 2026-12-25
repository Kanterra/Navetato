// Volumen, calidad gráfica e idioma. Se abre encima del menú o de la pausa.
class Opciones extends Phaser.Scene {
  constructor() { super('Opciones'); }
  create() { Pantalla.poner(this); this.cameras.main.setBackgroundColor('rgba(0,0,0,0)'); this.scene.bringToTop(); this.dibujar(); }

  dibujar() {
    UI.vaciar(this);
    const { W, H } = Pantalla, y0 = H / 2 - 555;
    this.add.rectangle(W / 2, H / 2, W, H, 0x04060f, 0.92).setInteractive();
    UI.caja(this, W / 2, H / 2 - 20, 700, 1070, { color: CFG.color.panelOscuro, borde: 0x3d5a94 });
    titulo(this, W / 2, y0 + 50, 'Opciones', 54);
    this.control(W, y0 + 118, 'Música', 'musica');
    this.control(W, y0 + 266, 'Disparos', 'disparos');
    this.control(W, y0 + 414, 'Otros sonidos', 'efectos');
    const elegir = (y, lista, actual, poner) => lista.forEach(([v, t], i) => UI.boton(this, 198 + i * 324, y, 314, 88, t, () => { poner(v); this.dibujar(); }, { principal: actual === v, tam: 33 }));
    texto(this, 40, y0 + 570, 'Gráficos', 33, '#ffffff', '800').setOrigin(0, 0.5);
    elegir(y0 + 640, [['alta', 'Alta'], ['fluida', 'Más fluida']], Progreso.calidad, v => { Progreso.calidad = v; Progreso.guardar(); });
    texto(this, W / 2, y0 + 724, 'Si el juego se traba, elegí "Más fluida". La nitidez cambia al volver al menú.', 25, '#c9d6f4').setWordWrapWidth(630).setLineSpacing(-3);
    texto(this, 40, y0 + 786, 'Idioma', 33, '#ffffff', '800').setOrigin(0, 0.5);
    elegir(y0 + 856, Idiomas.LISTA, Progreso.idioma, v => this.idioma(v));
    UI.boton(this, 198, y0 + 990, 314, 104, 'Privacidad', () => Privacidad.abrir(), { tam: 33 });
    UI.boton(this, 522, y0 + 990, 314, 104, 'Listo', () => { Progreso.guardar(); this.scene.stop(); }, { principal: true, tam: 42 });
    if (Anuncios.enPrueba && Trabas.activo) texto(this, W / 2, y0 + 1084, 'FPS ' + Math.round(this.game.loop.actualFps) + '  ·  ' + Progreso.calidad + '  ·  ' + Trabas.texto(), 22, CFG.color.suave).setWordWrapWidth(700).setLineSpacing(-4);
  }

  idioma(v) {   // también cambia lo que quedó detrás: el menú o la pausa
    if (v === Progreso.idioma) return;
    Idiomas.poner(v);
    if (this.scene.isActive('Menu')) this.scene.get('Menu').scene.restart();
    else if (this.scene.isActive('Juego')) this.scene.get('Juego').traducir();
  }

  control(W, y, nombre, dato) {
    const v = Progreso[dato], poner = n => { Progreso[dato] = Phaser.Math.Clamp(n, 0, 10); Sonido.volumen(); this.dibujar(); if (dato === 'efectos') Sonido.tocar('pieza'); if (dato === 'disparos') Sonido.tocar('d_basica'); };
    texto(this, 40, y, nombre, 33, '#ffffff', '800').setOrigin(0, 0.5);
    texto(this, W - 40, y, v ? v * 10 + '%' : 'Apagado', 31, v ? CFG.color.oro : '#c9d6f4', '800').setOrigin(1, 0.5);
    UI.boton(this, 88, y + 74, 96, 88, '−', () => poner(v - 1), { tam: 54 });
    UI.boton(this, W - 88, y + 74, 96, 88, '+', () => poner(v + 1), { tam: 54 });
    for (let i = 1; i <= 10; i++) UI.placa(this, 'ui_panel', 124 + i * 42.9, y + 74, 38, 66, 14, i <= v ? CFG.color.principal : 0x34405f);
    // Toda la barra se puede tocar: elige el valor del lugar tocado.
    const zona = this.add.zone(W / 2, y + 74, 432, 88).setInteractive(); zona.on('pointerdown', p => poner(Math.ceil((p.x / Pantalla.R - 145) / 42.9)));
  }
}
