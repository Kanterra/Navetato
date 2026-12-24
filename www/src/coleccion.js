// Todos los items y torretas del juego. De los bloqueados se dice cómo se consiguen.
class Coleccion extends Phaser.Scene {
  constructor() { super('Coleccion'); }
  create() { Pantalla.poner(this); this.solapa = 'items'; this.elegido = 0; this.dibujar(); this.cameras.main.fadeIn(200, 5, 8, 20); }

  dibujar() {
    UI.vaciar(this);
    const { W, H } = Pantalla, aire = Math.max(0, H - 1152), items = this.solapa === 'items';
    UI.fondo(this, 'violeta', 0.5, [0.86, 0.94, 1.3]);
    titulo(this, 22, 44, 'Objetos', 40).setOrigin(0, 0.5);
    UI.boton(this, W - 92, 46, 144, 60, 'Volver', () => this.scene.start('Menu'), { tam: 24 });

    const abiertos = CFG.items.filter(i => Progreso.itemAbierto(i)).length, tipos = Object.keys(CFG.torretas);
    [['items', T('Items {0}/{1}', abiertos, CFG.items.length)], ['torretas', T('Torretas {0}', tipos.length)]].forEach(([s, t], i) =>
      UI.boton(this, 190 + i * 340, 118, 326, 62, t, () => { this.solapa = s; this.elegido = 0; this.dibujar(); }, { principal: this.solapa === s, tam: 25 }));

    // Ordenados por rareza
    const lista = items ? [...CFG.items].sort((a, b) => a.rareza - b.rareza) : tipos, cols = items ? 8 : 5, lado = items ? 78 : 118, px = items ? 86.5 : 136, paso = (items ? 88 : 134) + aire * 0.02, y0 = 160 + lado / 2 + 10 + aire * 0.05;
    lista.forEach((o, i) => {
      const x = W / 2 + (i % cols - (cols - 1) / 2) * px, y = y0 + Math.floor(i / cols) * paso, tocar = () => { this.elegido = i; this.dibujar(); };
      if (!items) UI.icono(this, x, y, lado, 't_' + o, 0, tocar);
      else if (Progreso.itemAbierto(o)) UI.icono(this, x, y, lado, 'i_' + o.id, o.rareza - 1, tocar);
      else { UI.caja(this, x, y, lado, lado, { color: CFG.color.panelOscuro, alfa: 0.85, borde: 0x3a4a78, accion: tocar, sombra: false }); UI.candado(this, x, y - 5, 0.95, false, 0.65); }
      if (i === this.elegido) UI.placa(this, 'ui_borde', x, y, lado + 8, lado + 8, 16, 0xffffff);
    });

    const o = lista[this.elegido], y = H - 142;
    if (!items) {
      const c = CFG.torretas[o], f = CFG.familias[c.familia], neutra = new Partida('explorador', 0);
      for (const k of Partida.DATOS) neutra.mejoras[k] = 0;
      neutra.regla = ''; neutra.torretas = [null, null, null, null]; neutra.recalcular();
      UI.tarjeta(this, W / 2, y, 660, 236, { rareza: 0, icono: 't_' + o, nombre: c.nombre, tipo: T('Familia {0}', f.nombre),
        lineas: [...neutra.lineasTorreta({ tipo: o, nivel: 1 }), { t: T('Con otra de la familia: {0}', Partida.lineas(f.da).map(l => l.t).join(', ')), bueno: true }] });
    } else if (Progreso.itemAbierto(o)) {
      UI.tarjeta(this, W / 2, y, 660, 220, { rareza: o.rareza - 1, icono: 'i_' + o.id, nombre: o.nombre, tipo: CFG.rarezas[o.rareza - 1].nombre, lineas: Partida.lineasItem(o) });
    } else {
      const c = CFG.clases.find(k => k.id === o.clase);
      UI.caja(this, W / 2, y, 660, 220, { color: CFG.color.panel, borde: 0x3a4a78 });
      UI.candado(this, W / 2, y - 72, 1.2, false, 0.8);
      titulo(this, W / 2, y - 16, o.nombre, 30);
      UI.ajustado(this, W / 2, y + 32, T('Ganá la campaña con la nave {0}', c.nombre), 26, 610, CFG.color.oro, '800');
      if (!Progreso.claseAbierta(c.id)) UI.ajustado(this, W / 2, y + 72, T('Para abrir esa nave: {0}', Progreso.comoSeAbre(c)[0]), 20, 610, CFG.color.suave);
    }
  }
}
