// Todos los items y torretas del juego. De los bloqueados se dice cómo se consiguen.
class Coleccion extends Phaser.Scene {
  constructor() { super('Coleccion'); }
  create() {
    Pantalla.poner(this); this.solapa = 'items'; this.elegido = 0; this.pagina = 0; this.dibujar(); this.cameras.main.fadeIn(200, 5, 8, 20);
    UI.deslizar(this, () => [200, this.finGrilla], d => { if (this.paginas > 1) { this.pagina = (this.pagina + d + this.paginas) % this.paginas; this.dibujar(); } });
  }

  dibujar() {
    UI.vaciar(this);
    const { W, H } = Pantalla, items = this.solapa === 'items', altoFicha = 286;
    UI.fondo(this, 'violeta', 0.5, [0.86, 0.94, 1.3]);
    titulo(this, 22, 54, 'Objetos', 46).setOrigin(0, 0.5);
    UI.boton(this, W - 92, 54, 160, 88, 'Volver', () => this.scene.start('Menu'), { tam: 32 });

    const abiertos = CFG.items.filter(i => Progreso.itemAbierto(i)).length, tipos = Object.keys(CFG.torretas);
    [['items', T('Items {0}/{1}', abiertos, CFG.items.length)], ['torretas', T('Torretas {0}', tipos.length)]].forEach(([s, t], i) =>
      UI.boton(this, 184 + i * 352, 150, 340, 88, t, () => { this.solapa = s; this.elegido = 0; this.pagina = 0; this.dibujar(); }, { principal: this.solapa === s, tam: 32 }));

    // Ordenados por rareza, de a páginas
    const lista = items ? [...CFG.items].sort((a, b) => a.rareza - b.rareza) : tipos, cols = items ? 6 : 4, y0 = 208, cabe = H - altoFicha - 24 - y0;
    // Los items van siempre en 5 filas de 6: con 90, todas las páginas quedan llenas
    const paso = items ? 116 : 176, pasoY = items ? Phaser.Math.Clamp(Math.floor((cabe - 100) / 5), 100, 126) : paso, lado = items ? Math.min(108, pasoY - 8) : 156, filas = items ? 5 : (n => Math.max(1, Math.floor((cabe - (Math.ceil(lista.length / cols) * n > cabe ? 100 : 0)) / n)))(paso), por = filas * cols;
    this.paginas = Math.ceil(lista.length / por); this.pagina = Math.min(this.pagina, this.paginas - 1); this.finGrilla = y0 + filas * pasoY;
    lista.slice(this.pagina * por, (this.pagina + 1) * por).forEach((o, k) => {
      const i = this.pagina * por + k, x = W / 2 + (k % cols - (cols - 1) / 2) * paso, y = y0 + lado / 2 + 4 + Math.floor(k / cols) * pasoY, tocar = () => { this.elegido = i; this.dibujar(); };
      if (!items) UI.icono(this, x, y, lado, 't_' + o, 0, tocar);
      else if (Progreso.itemAbierto(o)) UI.icono(this, x, y, lado, 'i_' + o.id, o.rareza - 1, tocar);
      else { UI.caja(this, x, y, lado, lado, { color: CFG.color.panelOscuro, alfa: 0.85, borde: 0x3a4a78, accion: tocar, sombra: false }); UI.candado(this, x, y - 7, 1.4, false, 0.65); }
      if (i === this.elegido) UI.placa(this, 'ui_borde', x, y, lado + 10, lado + 10, 16, 0xffffff);
    });
    UI.paginas(this, this.finGrilla + 50, this.paginas, this.pagina, n => { this.pagina = n; this.dibujar(); });

    const o = lista[this.elegido], y = H - altoFicha / 2 - 14;
    if (!items) {
      const c = CFG.torretas[o], f = CFG.familias[c.familia], neutra = new Partida('explorador', 0);
      for (const k of Partida.DATOS) neutra.mejoras[k] = 0;
      neutra.regla = ''; neutra.torretas = [null, null, null, null]; neutra.recalcular();
      UI.tarjeta(this, W / 2, y, 696, altoFicha, { rareza: 0, icono: 't_' + o, nombre: c.nombre, tipo: T('Familia {0}', f.nombre),
        lineas: [...neutra.lineasTorreta({ tipo: o, nivel: 1 }), { t: T('Con otra de la familia: {0}', Partida.lineas(f.da).map(l => l.t).join(', ')), bueno: true }] });
    } else if (Progreso.itemAbierto(o)) {
      UI.tarjeta(this, W / 2, y, 696, altoFicha, { rareza: o.rareza - 1, icono: 'i_' + o.id, nombre: o.nombre, tipo: T(CFG.rarezas[o.rareza - 1].nombre) + (CFG.topes[o.efecto] ? ' · ' + T('hasta {0} por partida', CFG.topes[o.efecto]) : ''), lineas: Partida.lineasItem(o) });
    } else {
      const c = CFG.clases.find(k => k.id === o.clase);
      UI.caja(this, W / 2, y, 696, altoFicha, { color: CFG.color.panel, borde: 0x3a4a78 });
      UI.candado(this, W / 2, y - 100, 1.5, false, 0.8);
      titulo(this, W / 2, y - 38, o.nombre, 38);
      UI.ajustado(this, W / 2, y + 14, T('Ganá la campaña con la nave {0}', c.nombre), 31, 660, CFG.color.oro, '800');
      if (!Progreso.claseAbierta(c.id)) UI.ajustado(this, W / 2, y + 86, T('Para abrir esa nave: {0}', Progreso.comoSeAbre(c)[0]), 27, 660, '#c9d6f4', '700', 2);
    }
  }
}
