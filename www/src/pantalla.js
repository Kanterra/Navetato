// Tamaño, nitidez y orientación. El juego trabaja siempre con 720 de ancho; R es cuántos píxeles reales usa por cada uno.
window.Pantalla = {
  tactil: window.matchMedia('(pointer: coarse)').matches,
  W: 720, H: 1280, R: 1,

  medir() {
    const z = document.getElementById('juego'), an = z.clientWidth || innerWidth, al = z.clientHeight || innerHeight;      // lo que queda libre de la cámara y de la barra de gestos
    const a = al / an, ancho = Math.min(an, al / 1.6) * (window.devicePixelRatio || 1);
    this.H = a > 1 ? Math.round(720 * Phaser.Math.Clamp(a, 1.6, 2.25)) : 1280;
    this.R = Progreso.calidad === 'alta' ? Phaser.Math.Clamp(Math.round(ancho / 720 * 4) / 4, 1, 1.5) : 1;
  },
  // Aplica las medidas a la escena: la cámara agranda todo R veces.
  poner(e) {
    const w = Math.round(this.W * this.R), h = Math.round(this.H * this.R);
    if (e.scale.width !== w || e.scale.height !== h) e.scale.setGameSize(w, h);
    e.cameras.main.setSize(w, h).setOrigin(0, 0).setZoom(this.R).setScroll(0, 0).setBackgroundColor(CFG.color.fondo);
    return [this.W, this.H];
  },

  preparar() {   // pantalla completa y giro, si el celular lo permite
    if (!this.tactil || document.fullscreenElement || Aplicacion.plugin) return Promise.resolve();   // la aplicación ya abre a pantalla completa
    const el = document.documentElement;
    const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : Promise.resolve();
    return Promise.race([Promise.resolve(p), new Promise(r => setTimeout(r, 1200))])      // si el celular no contesta, se sigue igual
      .then(() => screen.orientation && screen.orientation.lock('portrait'))
      .catch(() => {})
      .then(() => new Promise(r => setTimeout(r, 350)));
  },

  // Con el celular acostado se tapa el juego y se pide girarlo.
  revisarGiro() {
    const mal = this.tactil && innerWidth > innerHeight;
    document.getElementById('girar').style.display = mal ? 'flex' : 'none';
    return mal;
  }
};

window.texto = (e, x, y, t, tam, color, peso) => e.add.text(x, y, T(t), {
  fontFamily: "'Exo 2', system-ui, sans-serif", fontSize: tam + 'px', fontStyle: peso || '700', color: color || CFG.color.texto, align: 'center'
}).setResolution(Pantalla.R).setOrigin(0.5);
window.titulo = (e, x, y, t, tam, color) => e.add.text(x, y, T(t), {
  fontFamily: "'Russo One', system-ui, sans-serif", fontSize: tam + 'px', color: color || '#ffffff', align: 'center'
}).setResolution(Pantalla.R).setShadow(0, Math.max(2, tam * 0.06), '#04060f', tam * 0.12, false, true).setOrigin(0.5).setPadding(4, 4, 4, tam * 0.2);
