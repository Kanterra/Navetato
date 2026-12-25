// Volumen, calidad gráfica e idioma. Se abre encima del menú o de la pausa.
class Opciones extends Phaser.Scene {
  constructor() { super('Opciones'); }
  create() { Pantalla.poner(this); this.cameras.main.setBackgroundColor('rgba(0,0,0,0)'); this.scene.bringToTop(); this.dibujar(); }

  dibujar() {
    UI.vaciar(this);
    const { W, H } = Pantalla, y0 = H / 2 - 470;
    this.add.rectangle(W / 2, H / 2, W, H, 0x04060f, 0.9).setInteractive();
    UI.caja(this, W / 2, H / 2, 680, 980, { color: CFG.color.panelOscuro, borde: 0x3d5a94 });
    titulo(this, W / 2, y0 + 50, 'Opciones', 50);
    this.control(W, y0 + 122, 'Música', 'musica');
    this.control(W, y0 + 254, 'Disparos', 'disparos');
    this.control(W, y0 + 386, 'Otros sonidos', 'efectos');
    const elegir = (y, lista, actual, poner) => lista.forEach(([v, t], i) => UI.boton(this, 215 + i * 290, y, 276, 68, t, () => { poner(v); this.dibujar(); }, { principal: actual === v, tam: 26 }));
    texto(this, 70, y0 + 524, 'Gráficos', 29, '#ffffff', '800').setOrigin(0, 0.5);
    elegir(y0 + 584, [['alta', 'Alta'], ['fluida', 'Más fluida']], Progreso.calidad, v => { Progreso.calidad = v; Progreso.guardar(); });
    texto(this, W / 2, y0 + 646, 'Si el juego se traba, elegí "Más fluida". La nitidez cambia al volver al menú.', 17, CFG.color.suave).setWordWrapWidth(600);
    texto(this, 70, y0 + 706, 'Idioma', 29, '#ffffff', '800').setOrigin(0, 0.5);
    elegir(y0 + 766, Idiomas.LISTA, Progreso.idioma, v => this.idioma(v));
    UI.boton(this, W / 2, y0 + 876, 440, 82, 'Listo', () => { Progreso.guardar(); this.scene.stop(); }, { principal: true, tam: 30 });
    if (Anuncios.enPrueba && Trabas.activo) texto(this, W / 2, H / 2 + 516, 'FPS ' + Math.round(this.game.loop.actualFps) + '  ·  ' + Progreso.calidad + '  ·  ' + Trabas.texto(), 16, CFG.color.suave).setWordWrapWidth(690);
  }

  idioma(v) {   // también cambia lo que quedó detrás: el menú o la pausa
    if (v === Progreso.idioma) return;
    Idiomas.poner(v);
    if (this.scene.isActive('Menu')) this.scene.get('Menu').scene.restart();
    else if (this.scene.isActive('Juego')) this.scene.get('Juego').traducir();
  }

  control(W, y, nombre, dato) {
    const v = Progreso[dato], poner = n => { Progreso[dato] = Phaser.Math.Clamp(n, 0, 10); Sonido.volumen(); this.dibujar(); if (dato === 'efectos') Sonido.tocar('pieza'); if (dato === 'disparos') Sonido.tocar('d_basica'); };
    texto(this, 70, y, nombre, 29, '#ffffff', '800').setOrigin(0, 0.5);
    texto(this, W - 70, y, v ? v * 10 + '%' : 'Apagado', 26, v ? CFG.color.oro : CFG.color.suave, '800').setOrigin(1, 0.5);
    UI.boton(this, 108, y + 64, 76, 70, '−', () => poner(v - 1), { tam: 42 });
    UI.boton(this, W - 108, y + 64, 76, 70, '+', () => poner(v + 1), { tam: 42 });
    for (let i = 1; i <= 10; i++) UI.caja(this, 138 + i * 40.5, y + 64, 34, 56, { color: i <= v ? CFG.color.principal : 0x34405f, accion: () => poner(i), sombra: false });
  }
}
