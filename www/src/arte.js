// Carga las imágenes de assets/arte.js y las muestra al tamaño que corresponde.
// Cada imagen está guardada al doble o más, para que se vea nítida. Si cambiás el arte, ajustá la hitbox en CFG.nave.radio.
window.Arte = {
  de: {},     // nombre → { atlas, r }  (r = cuántas veces más grande está guardada)

  cargar(juego) {   // devuelve una promesa
    const t = juego.textures, esperar = (k, datos) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => { t.addImage(k, i); ok(); }; i.onerror = mal; i.src = datos; });
    const tareas = Object.keys(ARTE.atlas).map(a => esperar(a, ARTE.atlas[a].datos).then(() => {
      const c = ARTE.atlas[a].cuadros, tx = t.get(a);
      for (const n in c) { tx.add(n, 0, c[n][0], c[n][1], c[n][2], c[n][3]); this.de[n] = { atlas: a, r: c[n][4] }; }
    }));
    for (const f in ARTE.fondos) tareas.push(esperar('fondo_' + f, ARTE.fondos[f]));
    return Promise.all(tareas).then(() => { this.numeros(juego); window.ARTE = null; });
  },

  imagen(e, x, y, n, escala = 1) { const d = this.de[n], i = e.add.image(x, y, d.atlas, n); i.nombre = n; return i.setScale(escala / d.r); },
  cambiar(i, n, escala = 1) { const d = this.de[n]; i.setTexture(d.atlas, n).setScale(escala / d.r); i.nombre = n; return i; },
  escalar(i, escala) { return i.setScale(escala / this.de[i.nombre].r); },

  // Nave con sus torretas puestas. Devuelve la lista de imágenes.
  nave(e, x, y, clase, torretas, escala, modulos) {
    const s = [this.imagen(e, x, y, 'naveG_' + clase, escala)], l = Partida.lugaresDe(CFG.clases.find(c => c.id === clase)), k = l.length === 2 ? 0.65 : 0.5;
    if (modulos) s.push(...this.modulos(e, x, y, modulos, escala));
    torretas.forEach((t, i) => { if (t) s.push(this.imagen(e, x + l[i].x * escala, y + l[i].y * escala, 't_' + (t.tipo || t), k * escala).setRotation((l[i].angulo - 90) * Math.PI / 180)); });
    return s;
  },

  // Los módulos comprados (ver Partida.modulos). Cada imagen guarda en dx y dy su lugar respecto del centro de la nave.
  modulos(e, x, y, m, escala = 1) {
    const s = Object.keys(m.partes).map(k => { const i = this.imagen(e, x, y, `m_${k}_${m.partes[k]}`, escala); i.dx = i.dy = 0; return i; });
    m.luces.forEach((c, k) => { const [dx, dy] = CFG.nucleos[k], i = this.imagen(e, x + dx * escala, y + dy * escala, 'm_nucleo', escala * 0.8).setTint(c); i.dx = dx; i.dy = dy; s.push(i); });
    for (const i of s) i.ancho = i.scaleX;
    return s;
  },

  // Los números de daño se dibujan una sola vez: así no traban el celular.
  numeros(juego) {
    const letras = '0123456789+-', an = 40, al = 60, t = juego.textures.createCanvas('numeros', an * letras.length, al), x = t.getContext();
    x.font = "52px 'Russo One', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 10; x.strokeStyle = '#060913'; x.lineJoin = 'round';
    const g = x.createLinearGradient(0, 8, 0, 52); g.addColorStop(0.45, '#fff'); g.addColorStop(1, '#b9c4dd');
    [...letras].forEach((l, i) => { x.strokeText(l, an * i + an / 2, al / 2 + 2); x.fillStyle = g; x.fillText(l, an * i + an / 2, al / 2 + 2); });
    t.refresh();
    juego.cache.bitmapFont.add('numeros', Phaser.GameObjects.RetroFont.Parse({ sys: { textures: juego.textures } }, { image: 'numeros', width: an, height: al, chars: letras, charsPerRow: letras.length, spacing: { x: 0, y: 0 }, offset: { x: 0, y: 0 } }));
  }
};
