class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    Pantalla.medir();
    const [W, H] = Pantalla.poner(this);
    Sonido.musica('menu'); Sonido.atenuar(false);
    UI.fondo(this, 'azul', 0.12, [0.78, 0.3, 1.9]);
    this.estrellas = [];
    for (let i = 0; i < 26; i++) { const p = Math.random(); this.estrellas.push(Arte.imagen(this, Math.random() * W, Math.random() * H, 'chispa', 0.3 + p * 0.7).setRotation(Math.PI / 2).setAlpha(0.15 + p * 0.35).setTint(0xbfe4ff).setData('v', 300 + p * 900)); }

    const aire = Math.max(0, H - 1152), logo = Arte.imagen(this, W / 2, 196 + aire * 0.16, 'logo', 0.94);
    this.tweens.add({ targets: logo, scale: logo.scale * 1.018, duration: 2100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    const clase = CFG.clases.find(c => c.id === Progreso.clase), ny = H * 0.41 + 12, z = 3 + aire * 0.002;
    const llama = [-1, 1, -1, 1].map((k, i) => Arte.imagen(this, W / 2 + k * 7 * z, ny + 20 * z, 'fuego').setOrigin(0.06, 0.5).setRotation(Math.PI / 2).setTint(i < 2 ? clase.color : 0xffffff).setBlendMode(1).setData('z', (i < 2 ? 1 : 0.5) * z * 0.48));
    const halo = Arte.imagen(this, W / 2, ny, 'brillo', 4.6).setTint(clase.color).setAlpha(0.4).setBlendMode(1);
    const nave = this.add.container(0, 0, [halo, ...llama, ...Arte.nave(this, W / 2, ny, clase.id, clase.torretas, z)]);
    this.tweens.add({ targets: nave, y: 16, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const mover = (_, ms) => {
      for (const e of this.estrellas) { e.y += e.getData('v') * Math.min(ms, 50) / 1000; if (e.y > H + 30) { e.y = -30; e.x = Math.random() * W; } }
      for (const l of llama) { const q = l.getData('z'); l.setScale(q * (0.95 + Math.random() * 0.25), q); }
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
    const guardada = Progreso.leerPartida(), yb = H * 0.59, y1 = guardada ? yb + 122 : yb;
    if (guardada) {
      UI.boton(this, W / 2, yb, 600, 124, '', ir('Juego', { guardada }), { principal: true });
      titulo(this, W / 2, yb - 22, 'Continuar', 48);
      UI.ajustado(this, W / 2, yb + 31, T('{0} · {1} · Oleada {2}', CFG.clases.find(c => c.id === guardada.clase).nombre, CFG.dificultades[guardada.dificultad].nombre, guardada.oleada) + (guardada.infinito ? ' ∞' : ''), 27, 570, '#e6f6ff', '800');
    }
    UI.boton(this, W / 2, y1, 600, guardada ? 96 : 124, guardada ? 'Partida nueva' : 'Jugar', ir('Hangar'), { principal: !guardada, tam: guardada ? 36 : 54 });
    UI.boton(this, W / 2, y1 + (guardada ? 108 : 122), 600, 96, 'Objetos', ir('Coleccion'), { tam: 36 });
    const yo = y1 + (guardada ? 216 : 230);
    UI.boton(this, W / 2 - 153, yo, 294, 96, 'Opciones', () => this.scene.launch('Opciones'), { tam: 34 });
    let aviso = null;
    UI.boton(this, W / 2 + 153, yo, 294, 96, 'Salir', () => {   // en el navegador no se puede cerrar la pestaña
      if (!Aplicacion.salir() && !aviso) aviso = texto(this, W / 2, yo + 76, 'En la aplicación, este botón la cierra.', 27, '#ffffff').setStroke('#0a0e1a', 5);
    }, { tam: 34 });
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
