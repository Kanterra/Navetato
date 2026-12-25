class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    Pantalla.medir();
    const [W, H] = Pantalla.poner(this);
    Sonido.musica('menu'); Sonido.atenuar(false); Anuncios.reponer();
    UI.fondo(this, 'azul', 0.12, [0.78, 0.3, 1.9]);
    this.estrellas = [];
    for (let i = 0; i < 26; i++) { const p = Math.random(); this.estrellas.push(Arte.imagen(this, Math.random() * W, Math.random() * H, 'chispa', 0.3 + p * 0.7).setRotation(Math.PI / 2).setAlpha(0.15 + p * 0.35).setTint(0xbfe4ff).setData('v', 300 + p * 900)); }

    // Título con degradado y resplandor
    Arte.imagen(this, W / 2, H * 0.15, 'brillo', 5.5).setScale(5.5, 1.7).setTint(0x2f8fff).setAlpha(0.45).setBlendMode(1);
    const t = titulo(this, W / 2, H * 0.15, 'SPACEDRONE', 118), g = t.context.createLinearGradient(0, 10, 0, 130);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#8fe9ff'); g.addColorStop(0.52, '#2fa8f0'); g.addColorStop(1, '#1f5fd8');
    t.setFill(g).setStroke('#071226', 14);
    if (t.width > W - 30) t.setScale((W - 30) / t.width);

    const clase = CFG.clases.find(c => c.id === Progreso.clase), ny = H * 0.375, z = 4.4;
    const llama = [-1, 1].map(k => Arte.imagen(this, W / 2 + k * 32, ny + 88, 'chispa', 3).setOrigin(0.12, 0.5).setRotation(Math.PI / 2).setTint(clase.color).setBlendMode(1));
    const halo = Arte.imagen(this, W / 2, ny, 'brillo', 4.6).setTint(clase.color).setAlpha(0.4).setBlendMode(1);
    const nave = this.add.container(0, 0, [halo, ...llama, ...Arte.nave(this, W / 2, ny, clase.id, clase.torretas, z)]);
    this.tweens.add({ targets: nave, y: 16, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const mover = (_, ms) => {
      for (const e of this.estrellas) { e.y += e.getData('v') * Math.min(ms, 50) / 1000; if (e.y > H + 30) { e.y = -30; e.x = Math.random() * W; } }
      for (const l of llama) l.setScale(2.6 + Math.random() * 0.9, 2.6);
    };
    this.events.on('update', mover);
    this.events.once('shutdown', () => this.events.off('update', mover));

    // El primer toque pasa a pantalla completa, si el celular lo permite.
    let saliendo = false;
    const ir = (escena, datos) => () => {
      if (saliendo) return;
      saliendo = true; clearTimeout(this.espera);
      Pantalla.preparar().then(() => { Pantalla.medir(); if (escena === 'Juego') Carga.partida(datos); else this.scene.start(escena, datos); });
    };
    const guardada = Progreso.leerPartida(), yb = H * 0.6, y1 = guardada ? yb + 112 : yb;
    if (guardada) {
      UI.boton(this, W / 2, yb - 14, 460, 112, '', ir('Juego', { guardada }), { principal: true });
      titulo(this, W / 2, yb - 32, 'Continuar', 38);
      texto(this, W / 2, yb + 12, T('{0} · {1} · Oleada {2}', CFG.clases.find(c => c.id === guardada.clase).nombre, CFG.dificultades[guardada.dificultad].nombre, guardada.oleada) + (guardada.infinito ? ' ∞' : ''), 20, '#e6f6ff', '800');
    }
    UI.boton(this, W / 2, y1, 460, guardada ? 80 : 100, guardada ? 'Partida nueva' : 'Jugar', ir('Hangar'), { principal: !guardada, tam: guardada ? 30 : 42 });
    UI.boton(this, W / 2, y1 + (guardada ? 94 : 112), 460, 80, 'Objetos', ir('Coleccion'), { tam: 30 });
    const yo = y1 + (guardada ? 188 : 206);
    UI.boton(this, W / 2 - 118, yo, 224, 80, 'Opciones', () => this.scene.launch('Opciones'), { tam: 28 });
    let aviso = null;
    UI.boton(this, W / 2 + 118, yo, 224, 80, 'Salir', () => {   // en el navegador no se puede cerrar la pestaña
      if (!Aplicacion.salir() && !aviso) aviso = texto(this, W / 2, yo + 64, 'En la aplicación, este botón la cierra.', 21, '#ffffff').setStroke('#0a0e1a', 5);
    }, { tam: 28 });
    this.cameras.main.fadeIn(350, 5, 8, 20);

    // Si cambia el tamaño de la pantalla, el menú se vuelve a acomodar.
    const alCambiar = () => {
      Pantalla.revisarGiro(); clearTimeout(this.espera);
      this.espera = setTimeout(() => { if (!saliendo && this.scene.isActive() && !this.scene.isActive('Opciones')) this.scene.restart(); }, 200);
    };
    Pantalla.revisarGiro();
    window.addEventListener('resize', alCambiar);
    this.events.once('shutdown', () => { clearTimeout(this.espera); window.removeEventListener('resize', alCambiar); });
  }
}
