// Pantalla de carga. Hace por adelantado todo lo pesado, para que después el juego no se trabe:
// imágenes, sonidos y música, una pelea de prueba invisible y el primer anuncio.
// No dura un tiempo fijo: termina cuando todo está listo y el juego corre parejo.
window.Carga = {
  minimo: 2200,          // ms: que se llegue a leer el nombre del estudio
  maximoAnuncio: 7000,   // ms desde el comienzo: si el anuncio tarda más, se sigue sin él (se carga después, en un menú)
  maximoCalma: 3000,     // ms esperando que el juego corra parejo
  inicio: performance.now(), avance: 0,

  poner(v) { this.avance = Math.max(this.avance, v); const b = document.getElementById('avance'); if (b) b.style.transform = `scaleX(${this.avance})`; },
  pausa: ms => new Promise(f => setTimeout(f, ms || 0)),
  cuadro: () => new Promise(f => requestAnimationFrame(f)),

  async empezar(j) {
    Aplicacion.preparar();
    const anuncio = Anuncios.preparar();
    document.getElementById('cargando').textContent = T('Cargando…');
    this.poner(0.08); await this.pausa(30);
    await Arte.cargar(j); this.poner(0.35);
    await Sonido.preparar(p => this.poner(0.35 + 0.35 * p));
    try { await this.ensayar(j); } catch (e) { console.warn(e); } finally { Progreso.ensayo = false; Sonido.mudo = false; }
    this.poner(0.88);
    await Promise.race([anuncio, this.pausa(Math.max(0, this.maximoAnuncio - (performance.now() - this.inicio)))]);
    this.poner(0.95);
    j.scene.start('Menu');
    await this.calma();
    await this.pausa(this.minimo - (performance.now() - this.inicio));
    this.poner(1); await this.pausa(180);
    const c = document.getElementById('carga'); c.style.opacity = 0; setTimeout(() => c.remove(), 350);
  },

  // Una pelea que no se ve ni se guarda: prepara las imágenes en la placa de video y deja el código "en caliente".
  async ensayar(j) {
    Progreso.ensayo = true; Sonido.mudo = true;
    j.scene.start('Juego', { clase: 'explorador', dificultad: 2, infinito: false });
    await this.cuadro(); await this.cuadro();
    const s = j.scene.getScene('Juego'), tipos = Object.keys(CFG.enemigos), zonas = ['violeta', 'verde', 'fuego', 'vacio', 'azul'];
    s.p.torretas = ['misil', 'electrica', 'escuadron', 'lanzadera'].map(tipo => ({ tipo, nivel: 1 })); s.vestirNave();
    for (let k = 0; k < 40; k++) {
      s.invulnerable = 9; s.p.hp = s.p.hpMax; s.p.exp = 0;
      if (k < tipos.length) s.crearEnemigo(tipos[k], 60 + k * 50, 200 + k * 20);
      if (k % 8 === 0) s.cielo.setTexture('fondo_' + zonas[k / 8]);
      if (k % 6 === 0) { s.explosion(200 + k * 8, 400, 70); s.balaEnemiga(300, 200, 1, 200, 1, k % 4 === 0); s.numero(300, 300, 12, 0xffffff); }
      if (k > 14 && s.enemigos.length) s.danar(s.enemigos[0], 999, {});
      await this.cuadro();
      if (k % 10 === 0) this.poner(0.7 + 0.16 * k / 40);
    }
    j.scene.start('Tienda', { juego: s });
    await this.cuadro(); await this.cuadro();
    j.scene.stop('Tienda'); j.scene.stop('Juego'); await this.cuadro();
  },

  // Espera 20 cuadros seguidos sin tirones.
  async calma() {
    const hasta = performance.now() + this.maximoCalma; let antes = await this.cuadro(), bien = 0;
    while (bien < 20 && performance.now() < hasta) { const t = await this.cuadro(); bien = t - antes < 34 ? bien + 1 : 0; antes = t; }
  }
};
