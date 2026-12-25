// Presentación del estudio al abrir, y pantalla de carga al empezar la primera partida.
// La carga hace por adelantado lo pesado, para que la pelea no se trabe: la música, una pelea de prueba que no se ve y el anuncio.
// No dura un tiempo fijo: termina cuando el juego corre parejo. Solo hace falta una vez por cada vez que se abre el juego.
window.Carga = {
  presentacion: 2700,    // ms que dura la animación del nombre del estudio, con su sonido
  minimo: 900,           // ms de la pantalla de carga, para que no sea un parpadeo
  maximoCalma: 3000,     // ms esperando que el juego corra parejo
  maximoAnuncio: 3000,   // ms esperando que arranque el sistema de anuncios (el anuncio en sí se pide recién en la tienda)
  lento: 24,             // si en la pelea de prueba un cuadro típico tarda más que esto (ms), se juega con gráficos más fluidos
  listo: false, activa: false,

  pausa: ms => new Promise(f => setTimeout(f, Math.max(0, ms || 0))),
  cuadro: () => new Promise(f => requestAnimationFrame(f)),

  // Al abrir: mientras se ve el nombre del estudio se preparan las imágenes, los sonidos y la música del menú.
  async abrir(j) {
    const t0 = performance.now();
    Aplicacion.preparar(); this.anuncio = Anuncios.preparar();
    await Sonido.presentar();                                     // el sonido y la animación arrancan juntos
    document.getElementById('estudio').className = 'va';
    await this.cuadro(); await this.pausa(60);
    await Arte.cargar(j);
    await Sonido.preparar();
    await this.pausa(this.presentacion - (performance.now() - t0));
    j.scene.start('Menu'); await this.cuadro(); await this.cuadro();
    const c = document.getElementById('estudio'); c.style.opacity = 0; setTimeout(() => c.remove(), 450);
  },

  // Empieza una partida. datos = lo que recibe la escena Juego.
  async partida(datos) {
    const s = juego.scene;
    if (this.activa) return;
    if (this.listo) { for (const e of s.getScenes(true)) s.stop(e); s.start('Juego', datos); return; }
    this.activa = true;
    const t0 = performance.now(), c = this.pantalla(datos.guardada ? datos.guardada.clase : datos.clase);
    await this.cuadro(); await this.pausa(40);
    for (const e of s.getScenes(true)) s.stop(e);
    c.poner(0.08);
    await Sonido.musicas(p => c.poner(0.08 + 0.27 * p));
    try { await this.ensayar(p => c.poner(0.35 + 0.5 * p)); } catch (e) { console.warn(e); } finally { Progreso.ensayo = false; Sonido.mudo = false; if (this.bajar) { this.bajar = false; Progreso.guardar(); } }
    c.poner(0.88);
    await Promise.race([this.anuncio, this.pausa(this.maximoAnuncio)]);
    await this.pausa(this.minimo - (performance.now() - t0));
    c.poner(1); await this.pausa(150);
    this.listo = true; this.activa = false;
    s.start('Juego', datos); await this.cuadro(); await this.cuadro();
    c.quitar(); Trabas.empezar();
  },

  pantalla(clase) {
    const d = document.createElement('div'); d.id = 'carga';
    // Fondo: el espacio del juego que baja, un planeta, estrellas fugaces y la nave en vuelo
    const zona = ['azul', 'violeta', 'verde', 'fuego', 'vacio'][Math.floor(Math.random() * 5)], color = '#' + CFG.clases.find(k => k.id === clase).color.toString(16).padStart(6, '0');
    const estrellas = Array.from({ length: 12 }, (_, i) => `<hr style="left:${(i * 37 + 11) % 100}%;opacity:${0.25 + (i % 4) * 0.17};animation-duration:${0.75 + (i * 7 % 9) * 0.13}s;animation-delay:-${(i * 0.31).toFixed(2)}s">`).join('');
    d.innerHTML = `<div class="cielo"></div><canvas class="planeta"></canvas>${estrellas}<div class="velo"></div><div class="nave" style="--fuego:${color}"><i style="left:36%"></i><i style="left:55%"></i><canvas></canvas></div><b>${T('Cargando…')}</b><div id="barra"><div id="avance"></div></div>`;
    for (let i = 0; i < 2; i++) d.querySelector('.cielo').append(juego.textures.get('fondo_' + zona).getSourceImage().cloneNode());
    const copiar = (n, l) => { const m = juego.textures.getFrame('grande', n); l.width = m.cutWidth; l.height = m.cutHeight; l.getContext('2d').drawImage(m.source.image, m.cutX, m.cutY, m.cutWidth, m.cutHeight, 0, 0, m.cutWidth, m.cutHeight); };
    copiar('naveG_' + clase, d.querySelector('.nave canvas')); copiar('p_' + zona, d.querySelector('.planeta'));
    document.body.appendChild(d);
    let v = 0; const b = d.querySelector('#avance');
    return { poner: x => { v = Math.max(v, x); b.style.transform = `scaleX(${v})`; }, quitar: () => { d.style.opacity = 0; setTimeout(() => d.remove(), 350); } };
  },

  // Una pelea que no se ve ni se guarda: prepara las imágenes en la placa de video y deja el código "en caliente".
  // Sigue hasta que pasan 15 cuadros seguidos sin tirones.
  async ensayar(avisar) {
    const j = juego;
    Progreso.ensayo = true; Sonido.mudo = true;
    j.scene.start('Juego', { clase: 'explorador', dificultad: 2, infinito: false });
    await this.cuadro(); await this.cuadro();
    const s = j.scene.getScene('Juego'), tipos = Object.keys(CFG.enemigos), zonas = ['violeta', 'verde', 'fuego', 'vacio', 'azul'];
    s.p.torretas = ['misil', 'electrica', 'escuadron', 'lanzadera'].map(tipo => ({ tipo, nivel: 1 })); s.vestirNave();
    const tiempos = []; let antes = await this.cuadro(), bien = 0, limite = Infinity;
    for (let k = 0; k < 40 || (bien < 15 && performance.now() < limite); k++) {
      s.invulnerable = 9; s.p.hp = s.p.hpMax; s.p.exp = 0;
      if (k < tipos.length) s.crearEnemigo(tipos[k], 60 + k * 50, 200 + k * 20);
      if (k < 40 && k % 8 === 0) s.cielo.setTexture('fondo_' + zonas[k / 8]);
      if (k % 6 === 0) { s.explosion(200 + k % 40 * 8, 400, 70); s.balaEnemiga(300, 200, 1, 200, 1, k % 4 === 0); s.numero(300, 300, 12, 0xffffff); }
      if (k > 14 && s.enemigos.length) s.danar(s.enemigos[0], 999, {});
      const t = await this.cuadro(); bien = t - antes < 34 ? bien + 1 : 0; if (k > 14) tiempos.push(t - antes); antes = t;
      if (k === 22) { s.p.torretas = ['lanzallamas', 'criogenica', 'bumeran', 'laser'].map(tipo => ({ tipo, nivel: 1 })); s.p.efectos.cabeza = 1; s.vestirNave(); s.recargas = [0, 0, 0, 0]; s.rayo(200, 0); }
      if (k % 13 === 5) s.cartel(T('¡Nivel {0}!', k), '#8df07a');
      if (k === 39) limite = performance.now() + this.maximoCalma;
      if (k % 5 === 0) avisar(Math.min(1, k / 55));
    }
    // La calidad se decide acá, con la pantalla tapada, y no en plena pelea.
    tiempos.sort((a, b) => a - b);
    if (Progreso.calidad === 'alta' && tiempos[tiempos.length >> 1] > this.lento) { Progreso.calidad = 'fluida'; Pantalla.medir(); this.bajar = true; }
    j.scene.start('Tienda', { juego: s });
    await this.cuadro(); await this.cuadro();
    j.scene.stop('Tienda'); j.scene.stop('Juego'); await this.cuadro();
  }
};
