// Música y efectos. Todo se genera por código al empezar (no hay archivos de audio) y después solo se reproduce,
// para no cargar al celular durante la partida.
window.Sonido = {
  ctx: null, buffers: {}, ultimo: {}, pistas: {}, actual: null, quiere: null, bajo: false, mudo: false,

  // Crea la salida de audio y toca el sonido del logo. En un navegador que exige un toque para sonar, el logo pasa en silencio.
  async presentar() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C || this.ctx) return;
    try {
      const c = this.ctx = new C(), salida = c.createDynamicsCompressor();
      salida.connect(c.destination);
      this.gMusica = c.createGain(); this.gEfectos = c.createGain(); this.gDisparos = c.createGain();
      for (const g of [this.gMusica, this.gEfectos, this.gDisparos]) g.connect(salida);
      this.volumen();
      const audio = this.logo();
      await Promise.race([c.resume(), new Promise(f => setTimeout(f, 200))]);
      if (c.state !== 'running') return;
      const s = c.createBufferSource(); s.buffer = audio; const g = c.createGain(); g.gain.value = 2; s.connect(g).connect(this.gEfectos); s.start();
    } catch (e) { if (!this.gDisparos) this.ctx = null; }
  },
  // Sigue a la animación: golpe grave con "IKB" (0,2 s), otro más agudo con "ros" (0,5 s) y un acorde que se abre con "Studios" (0,8 s).
  logo() {
    const sr = 22050, PI2 = Math.PI * 2, audio = this.ctx.createBuffer(1, sr * 2.7, sr), d = audio.getChannelData(0);
    const sumar = (t0, dura, f) => { const i0 = Math.round(t0 * sr), n = Math.min(d.length - i0, Math.round(dura * sr)); for (let i = 0; i < n; i++) d[i0 + i] += f(i / sr, i / n); };
    let lp = 0;
    const golpe = (t0, grave, vol) => {
      let fase = 0;
      sumar(t0, 0.6, (t, x) => { fase += PI2 * (grave + grave * 2.2 * Math.exp(-t * 34)) / sr; return Math.sin(fase) * vol * Math.exp(-t * 8) * (1 - x); });
      for (const [k, a] of [[1, 0.5], [2.76, 0.3], [5.4, 0.16]]) sumar(t0, 0.5, t => Math.sin(PI2 * grave * 6 * k * t) * a * vol * 0.4 * Math.exp(-t * (11 + k * 4)));      // timbre metálico
      sumar(t0, 0.06, (t, x) => (Math.random() * 2 - 1) * vol * 0.35 * (1 - x) ** 2);
    };
    sumar(0, 0.22, (t, x) => { lp += (Math.random() * 2 - 1 - lp) * (0.04 + x * 0.3); return lp * x * x * 0.7; });       // aire antes del primer golpe
    golpe(0.2, 62, 0.62); golpe(0.52, 93, 0.42);
    [146.8, 220, 293.7, 370, 440, 587.3].forEach((f, i) => sumar(0.8 + i * 0.055, 1.8, (t, x) => { const v = Math.sin(PI2 * f * t) + 0.4 * Math.sin(PI2 * f * 2.003 * t) + 0.18 * Math.sin(PI2 * f * 3 * t); return v * 0.15 * Math.min(1, t * 40) * Math.exp(-t * 1.9) * (1 - x); }));
    [1174.7, 1480, 1760, 2349.3].forEach((f, i) => sumar(0.95 + i * 0.13, 0.9, (t, x) => Math.sin(PI2 * f * t) * 0.05 * Math.exp(-t * 6) * (1 - x)));      // chispas mientras pasa el brillo
    let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= 0.75 / m;
    return audio;
  },

  // Al abrir el juego: fabrica los sonidos y la música del menú. El resto de la música se hace en la pantalla de carga.
  async preparar() {
    if (!this.ctx) return;
    try { this.crearEfectos(); this.pistas.menu = await this.componer('menu'); } catch (e) { /* sigue sin sonido */ }
  },
  async musicas(avisar) {   // avisar(0 a 1) = cuánto va
    const l = ['pelea', 'tienda', 'jefe', 'pelea2'];
    for (const [i, n] of l.entries()) {
      if (!this.ctx) return;
      await new Promise(f => setTimeout(f));
      try { this.pistas[n] = await this.componer(n); } catch (e) { /* sigue sin esa música */ }
      avisar((i + 1) / l.length);
    }
  },
  iniciar() { if (this.ctx && this.ctx.state === 'suspended' && !document.hidden && !Anuncios.abierto) this.ctx.resume(); },   // los navegadores solo dejan sonar después del primer toque

  volumen() {   // de 0 a 10. La curva cuadrática se siente pareja al oído.
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.gMusica.gain.setTargetAtTime((Progreso.musica / 10) ** 2 * 0.8 * (this.bajo ? 0.35 : 1), t, 0.08);
    this.gEfectos.gain.setTargetAtTime((Progreso.efectos / 10) ** 2 * 0.9, t, 0.02);
    this.gDisparos.gain.setTargetAtTime((Progreso.disparos / 10) ** 2 * 0.9, t, 0.02);
  },
  atenuar(si) { this.bajo = si; this.volumen(); },   // en pausa la música baja

  // ---------- Efectos ----------
  tocar(n, tono = 1, vol = 1) {
    if (this.mudo) return;
    const b = this.buffers[n], c = this.ctx;
    if (!b || c.state !== 'running' ) return;
    const t = c.currentTime;
    if (t - (this.ultimo[n] || -1) < b.espera) return;    // evita que se amontonen
    this.ultimo[n] = t;
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = b.audio; s.playbackRate.value = tono * (1 + (Math.random() - 0.5) * b.varia); g.gain.value = vol * b.vol;
    s.connect(g).connect(n.startsWith('d_') || n === 'impacto' ? this.gDisparos : this.gEfectos); s.start();
  },

  crearEfectos() {
    const sr = 22050, PI2 = Math.PI * 2, ruido = () => Math.random() * 2 - 1;
    // forma(t, x) da la muestra; x va de 0 a 1 a lo largo del sonido.
    const crear = (n, dura, vol, espera, forma, varia = 0.06) => {
      const audio = this.ctx.createBuffer(1, Math.ceil(dura * sr), sr), d = audio.getChannelData(0);
      for (let i = 0; i < d.length; i++) { const x = i / d.length; d[i] = Math.max(-1, Math.min(1, forma(i / sr, x))) * Math.min(1, (1 - x) * 12); }
      this.buffers[n] = { audio, vol, espera, varia };
    };
    const barrido = (f0, f1, k) => { let fase = 0; return x => { fase += PI2 * (f1 + (f0 - f1) * Math.exp(-k * x)) / sr; return fase; }; };
    const cuad = f => Math.sin(f) > 0 ? 1 : -1;
    const notas = (lista, paso, cola) => (t, x) => { let v = 0; lista.forEach((f, i) => { const u = t - i * paso; if (u > 0) v += (Math.sin(PI2 * f * u) + 0.35 * Math.sin(PI2 * f * 2 * u)) * Math.exp(-u * cola); }); return v * 0.45; };
    let f, lp = 0;
    f = barrido(1150, 320, 6); crear('d_basica', 0.09, 0.13, 0.07, (t, x) => (Math.sin(f(x)) + 0.25 * cuad(f(x))) * 0.6 * (1 - x) ** 2.4);
    f = barrido(420, 70, 7); crear('d_pesada', 0.24, 0.4, 0.1, (t, x) => (Math.sin(f(x)) + ruido() * 0.35 * Math.exp(-x * 14)) * (1 - x) ** 2);
    lp = 0; crear('d_dispersion', 0.17, 0.4, 0.1, (t, x) => { lp += (ruido() - lp) * 0.45; return lp * 1.4 * Math.exp(-x * 6); });
    f = barrido(2300, 500, 3); crear('d_laser', 0.2, 0.15, 0.09, (t, x) => (Math.sin(f(x)) + 0.4 * Math.sin(f(x) * 1.01)) * 0.6 * (1 - x) ** 1.5);
    crear('d_electrica', 0.16, 0.2, 0.09, (t, x) => (cuad(PI2 * 190 * t + 5 * Math.sin(PI2 * 77 * t)) * 0.4 + ruido() * 0.5) * (Math.sin(t * 900) > -0.2 ? 1 : 0.2) * (1 - x) ** 2);
    f = barrido(700, 1300, 4); crear('d_buscadora', 0.11, 0.14, 0.09, (t, x) => Math.sin(f(x)) * (1 - x) ** 2);
    f = barrido(900, 620, 5); crear('d_centinela', 0.08, 0.15, 0.09, (t, x) => cuad(f(x)) * 0.45 * (1 - x) ** 2);
    lp = 0; crear('d_misil', 0.42, 0.35, 0.12, (t, x) => { lp += (ruido() - lp) * (0.08 + x * 0.3); return lp * 1.8 * Math.sin(Math.PI * Math.min(1, x * 1.3 + 0.1)) * (1 - x); });
    lp = 0; crear('d_lanzallamas', 0.42, 0.26, 0.24, (t, x) => { lp += (ruido() - lp) * (0.1 + 0.08 * Math.sin(t * 60)); return lp * 2 * Math.sin(Math.PI * Math.min(1, x * 1.15 + 0.08)); }, 0.2);
    f = barrido(1500, 520, 4); crear('d_criogenica', 0.2, 0.2, 0.1, (t, x) => (Math.sin(f(x)) + 0.4 * Math.sin(f(x) * 2.01)) * 0.6 * (1 - x) ** 2);
    crear('d_bumeran', 0.36, 0.2, 0.12, (t, x) => Math.sin(PI2 * (300 + 60 * Math.sin(t * 95)) * t) * (0.55 + 0.45 * Math.sin(t * 95)) * Math.sin(Math.PI * Math.min(1, x + 0.12)) * 0.8);
    crear('hielo', 0.34, 0.3, 0.08, (t, x) => (Math.sin(PI2 * 2350 * t) * 0.35 + Math.sin(PI2 * 3170 * t) * 0.25 + ruido() * 0.5 * Math.exp(-x * 16)) * (1 - x) ** 3, 0.2);
    crear('mordida', 0.13, 0.34, 0.07, (t, x) => (cuad(PI2 * (170 - 90 * x) * t) * 0.4 + ruido() * 0.5 * Math.exp(-x * 9)) * (1 - x) ** 2, 0.25);
    f = barrido(260, 640, 2); crear('pulso', 0.5, 0.3, 0.25, (t, x) => (Math.sin(f(x)) + 0.5 * Math.sin(f(x) * 1.5)) * 0.6 * Math.sin(Math.PI * Math.min(1, x + 0.1)) * (1 - x));
    f = barrido(900, 110, 5); crear('remate', 0.26, 0.36, 0.06, (t, x) => (Math.sin(f(x)) * 0.6 + ruido() * 0.4 * Math.exp(-x * 10)) * (1 - x) ** 1.6);
    crear('dado', 0.6, 0.4, 0.3, (t, x) => { let v = 0; [0, 0.09, 0.17, 0.27, 0.4].forEach(k => { const u = t - k; if (u > 0) v += (ruido() * 0.6 + Math.sin(PI2 * 780 * u)) * Math.exp(-u * 60); }); return v * 0.6; });
    crear('d_minas', 0.1, 0.22, 0.1, (t, x) => Math.sin(PI2 * 240 * t) * (1 - x) ** 3);
    f = barrido(300, 760, 2); crear('d_lanzar', 0.26, 0.22, 0.15, (t, x) => (Math.sin(f(x)) + 0.3 * Math.sin(f(x) * 2)) * Math.sin(Math.PI * x) * 0.8);
    f = barrido(210, 38, 2); crear('agujero', 1.1, 0.4, 0.5, (t, x) => (Math.sin(f(x)) + 0.4 * Math.sin(f(x) * 1.5 + 3 * Math.sin(t * 22))) * Math.sin(Math.PI * Math.min(1, x * 1.2)) * 0.7);
    crear('impacto', 0.05, 0.13, 0.045, (t, x) => (ruido() * 0.5 + Math.sin(PI2 * 320 * t) * 0.5) * (1 - x) ** 3, 0.3);
    lp = 0; f = barrido(260, 55, 5); crear('romper', 0.3, 0.38, 0.05, (t, x) => { lp += (ruido() - lp) * 0.3; return (lp * 1.3 + Math.sin(f(x)) * 0.5) * (1 - x) ** 2.2; }, 0.3);
    lp = 0; f = barrido(150, 32, 4); crear('explosion', 0.6, 0.6, 0.07, (t, x) => { lp += (ruido() - lp) * 0.16; return (lp * 2 + Math.sin(f(x)) * 0.8) * (1 - x) ** 2; }, 0.2);
    lp = 0; f = barrido(120, 24, 3); crear('jefeCae', 1.6, 0.9, 0.5, (t, x) => { lp += (ruido() - lp) * 0.13; return (lp * 2.2 + Math.sin(f(x)) * 0.8) * (0.6 + 0.4 * Math.abs(Math.sin(t * 17))) * (1 - x) ** 1.4; });
    crear('pieza', 0.1, 0.2, 0.035, (t, x) => Math.sin(PI2 * (t < 0.03 ? 1050 : 1570) * t) * (1 - x) ** 1.6, 0.02);
    f = barrido(340, 80, 4); crear('dano', 0.32, 0.6, 0.1, (t, x) => (cuad(f(x)) * 0.45 + ruido() * 0.4 * Math.exp(-x * 7)) * (1 - x) ** 1.4);
    crear('freno', 0.2, 0.3, 0.1, (t, x) => (Math.sin(PI2 * 880 * t) + Math.sin(PI2 * 1335 * t)) * 0.45 * (1 - x) ** 2.5);
    crear('nivel', 0.6, 0.4, 0.2, notas([523, 659, 784, 1047], 0.075, 7), 0);
    crear('caja', 0.8, 0.42, 0.2, notas([392, 587, 784, 988, 1175], 0.08, 5), 0);
    crear('compra', 0.28, 0.35, 0.05, notas([740, 1110], 0.06, 12), 0);
    crear('error', 0.22, 0.28, 0.1, (t, x) => cuad(PI2 * (t < 0.1 ? 196 : 147) * t) * 0.4 * (1 - x), 0);
    crear('boton', 0.05, 0.2, 0.03, (t, x) => Math.sin(PI2 * 620 * t) * (1 - x) ** 2, 0);
    crear('alarma', 1, 0.34, 0.5, (t, x) => cuad(PI2 * (Math.floor(t / 0.25) % 2 ? 392 : 523) * t) * 0.35 * Math.min(1, (1 - x) * 4), 0);
    crear('aviso', 0.3, 0.2, 0.25, (t, x) => cuad(PI2 * 660 * t) * (t % 0.15 < 0.08 ? 0.4 : 0), 0);
    lp = 0; crear('rayo', 0.5, 0.4, 0.2, (t, x) => { lp += (ruido() - lp) * 0.5; return (cuad(PI2 * 92 * t) * 0.4 + lp * 0.7) * (1 - x); });
    crear('oleada', 0.8, 0.4, 0.3, notas([523, 523, 784], 0.13, 5), 0);
    crear('victoria', 2, 0.5, 1, notas([523, 659, 784, 1047, 784, 1047, 1319], 0.15, 3.2), 0);
    crear('derrota', 1.4, 0.45, 1, notas([392, 370, 330, 247], 0.22, 3.5), 0);
  },

  // ---------- Música ----------
  musica(n) {   // cambia de pista con un fundido. null = silencio
    if (this.mudo || this.quiere === n) return;
    this.quiere = n;
    if (this.actual && this.ctx) {
      const a = this.actual, t = this.ctx.currentTime;
      a.g.gain.cancelScheduledValues(t); a.g.gain.setValueAtTime(a.g.gain.value, t); a.g.gain.linearRampToValueAtTime(0, t + 0.6); a.s.stop(t + 0.65);
      this.actual = null;
    }
    if (n && this.pistas[n]) this.sonarPista(n);
  },
  sonarPista(n) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime;
    s.buffer = this.pistas[n]; s.loop = true;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.5);
    s.connect(g).connect(this.gMusica); s.start();
    this.actual = { s, g };
  },

  // Partituras. Un acorde por compás (notas MIDI); la melodía va por compás: [semicorchea, nota, duración].
  // ritmo: menu y tienda = electrónica con bajo a contratiempo; pelea = rápida; jefe = más dura.
  partituras: {
    menu: { bpm: 126, vol: 0.8, ritmo: 'salto', acordes: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59], [57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [50, 53, 57], [53, 57, 60], [55, 59, 62], [55, 59, 62]],
      melodia: { 0: [[0, 76, 3], [3, 76, 3], [6, 74, 2], [8, 72, 3], [11, 74, 5]], 1: [[0, 72, 3], [3, 69, 3], [6, 72, 6]], 2: [[0, 76, 3], [3, 76, 3], [6, 79, 2], [8, 76, 3], [11, 74, 5]], 3: [[0, 74, 3], [3, 71, 3], [6, 74, 8]],
        4: [[0, 76, 3], [3, 76, 3], [6, 74, 2], [8, 72, 3], [11, 74, 5]], 5: [[0, 77, 3], [3, 76, 3], [6, 72, 6]], 6: [[0, 74, 3], [3, 79, 3], [6, 78, 2], [8, 74, 6]], 7: [[0, 71, 4], [4, 76, 4], [8, 80, 7]],
        8: [[0, 81, 4], [6, 79, 2], [8, 76, 6]], 9: [[0, 77, 4], [6, 76, 2], [8, 72, 6]], 10: [[0, 79, 4], [6, 76, 2], [8, 84, 6]], 11: [[0, 83, 4], [6, 79, 2], [8, 74, 6]], 12: [[0, 77, 3], [3, 77, 3], [6, 76, 2], [8, 74, 6]], 13: [[0, 72, 3], [3, 77, 3], [6, 81, 8]], 14: [[0, 79, 3], [3, 79, 3], [6, 81, 2], [8, 83, 6]], 15: [[0, 86, 6], [8, 83, 3], [11, 79, 4]] } },
    tienda: { bpm: 112, vol: 0.62, ritmo: 'salto', suave: true, acordes: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 55, 59], [50, 53, 57], [48, 52, 55], [53, 57, 60], [55, 59, 62]],
      melodia: { 0: [[0, 72, 2], [4, 76, 2], [8, 74, 4]], 2: [[0, 69, 2], [4, 72, 2], [8, 76, 5]], 4: [[0, 74, 2], [4, 77, 2], [8, 76, 4]], 6: [[0, 72, 3], [6, 74, 2], [8, 76, 3]], 7: [[0, 79, 4], [6, 74, 6]] } },
    pelea: { bpm: 154, vol: 0.72, ritmo: 'pelea', acordes: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62], [57, 60, 64], [57, 60, 64], [53, 57, 60], [52, 56, 59], [48, 52, 55], [55, 59, 62], [50, 53, 57], [57, 60, 64], [53, 57, 60], [55, 59, 62], [57, 60, 64], [52, 56, 59]],
      melodia: { 2: [[8, 69, 2], [10, 72, 2], [12, 76, 4]], 3: [[0, 74, 6], [8, 71, 6]], 4: [[0, 76, 3], [3, 74, 3], [6, 72, 2], [8, 69, 6]], 5: [[0, 72, 3], [3, 74, 3], [6, 76, 6], [14, 74, 2]], 6: [[0, 72, 3], [3, 69, 3], [6, 65, 4], [12, 65, 4]], 7: [[0, 68, 6], [8, 71, 6]],
        8: [[0, 79, 3], [3, 76, 3], [6, 72, 8]], 9: [[0, 74, 3], [3, 71, 3], [6, 79, 8]], 10: [[0, 77, 3], [3, 74, 3], [6, 69, 8]], 11: [[0, 72, 3], [3, 71, 3], [6, 69, 9]],
        12: [[0, 69, 2], [2, 72, 2], [4, 77, 6], [12, 76, 4]], 13: [[0, 74, 2], [2, 79, 6], [10, 77, 2], [12, 74, 4]], 14: [[0, 76, 10], [12, 81, 4]], 15: [[0, 80, 6], [8, 76, 7]] } },
    pelea2: { bpm: 160, vol: 0.72, ritmo: 'pelea', acordes: [[50, 53, 57], [50, 53, 57], [46, 50, 53], [48, 52, 55], [50, 53, 57], [55, 58, 62], [46, 50, 53], [57, 61, 64], [53, 57, 60], [48, 52, 55], [55, 58, 62], [50, 53, 57], [46, 50, 53], [48, 52, 55], [50, 53, 57], [57, 61, 64]],
      melodia: { 0: [[0, 74, 2], [3, 74, 2], [6, 77, 2], [8, 81, 6]], 1: [[0, 79, 3], [3, 77, 3], [6, 74, 8]], 2: [[0, 70, 2], [3, 74, 2], [6, 77, 8]], 3: [[0, 76, 3], [3, 79, 3], [6, 76, 8]], 4: [[0, 74, 2], [3, 74, 2], [6, 77, 2], [8, 82, 6]], 5: [[0, 81, 3], [3, 79, 3], [6, 74, 8]], 6: [[0, 77, 3], [3, 82, 3], [6, 81, 8]], 7: [[0, 81, 4], [4, 79, 4], [8, 76, 7]],
        8: [[0, 84, 6], [6, 81, 2], [8, 77, 6]], 9: [[0, 79, 6], [6, 76, 2], [8, 84, 6]], 10: [[0, 82, 6], [6, 79, 2], [8, 74, 6]], 11: [[0, 77, 3], [3, 76, 3], [6, 74, 8]], 12: [[0, 74, 2], [2, 77, 2], [4, 82, 8]], 13: [[0, 79, 2], [2, 84, 2], [4, 88, 8]], 14: [[0, 86, 8], [8, 81, 6]], 15: [[0, 85, 6], [8, 81, 7]] } },
    jefe: { bpm: 170, vol: 0.72, ritmo: 'duro', acordes: [[52, 55, 59], [52, 55, 59], [53, 57, 60], [52, 55, 59], [52, 55, 59], [55, 58, 62], [53, 57, 60], [51, 54, 57], [52, 55, 59], [48, 52, 55], [50, 54, 57], [51, 54, 57]],
      melodia: { 1: [[8, 76, 2], [10, 77, 2], [12, 76, 4]], 2: [[0, 77, 3], [3, 76, 3], [6, 72, 8]], 3: [[0, 71, 8]], 4: [[0, 76, 2], [3, 76, 2], [6, 79, 4], [12, 78, 4]], 5: [[0, 79, 3], [3, 82, 3], [6, 81, 8]], 6: [[0, 77, 3], [3, 81, 3], [6, 84, 8]], 7: [[0, 83, 4], [4, 81, 4], [8, 78, 7]],
        8: [[0, 76, 3], [3, 83, 3], [6, 79, 8]], 9: [[0, 79, 3], [3, 76, 3], [6, 84, 8]], 10: [[0, 81, 3], [3, 78, 3], [6, 86, 8]], 11: [[0, 87, 3], [3, 84, 3], [6, 83, 9]] } }
  },

  async componer(nombre) {
    const p = this.partituras[nombre], sr = 22050, paso = 60 / p.bpm / 4, dura = p.acordes.length * 16 * paso, cola = 1.5;
    // La música se calcula muestra por muestra: armarla con nodos de audio tardaba más de 20 segundos y trababa el juego.
    const n = Math.floor(dura * sr), d = new Float32Array(Math.ceil((dura + cola) * sr)), PI2 = Math.PI * 2, V = p.vol;
    const ruido = Float32Array.from({ length: Math.ceil(sr * 0.3) }, () => Math.random() * 2 - 1);
    // Suaviza el salto de las ondas cuadrada y sierra, para que no chillen.
    const salto = (f, q) => f < q ? (f /= q, f + f - f * f - 1) : f > 1 - q ? (f = (f - 1) / q, f * f + f + f + 1) : 0;
    const filtro = (corte, alto) => {   // pasabajos o pasaaltos de segundo orden
      const w = PI2 * Math.min(corte, sr * 0.49) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * 1.122), a0 = 1 + al, k = alto ? (1 + c) / 2 : (1 - c) / 2;
      return [k / a0, (alto ? -2 : 2) * k / a0, -2 * c / a0, (1 - al) / a0];
    };
    const nota = (t, midi, largo, tipo, vol, corte, ataque = 0.005, desafina = 0) => {
      const q = 440 * 2 ** ((midi - 69) / 12 + desafina / 1200) / sr, i0 = Math.round(t * sr), N = Math.min(d.length - i0, Math.ceil((largo + 0.03) * sr));
      const at = ataque * sr, baja = Math.max(ataque, largo * 0.6) * sr, fin = (largo + 0.03) * sr, sierra = tipo === 'sawtooth', filtra = sierra || tipo === 'square', [b0, b1, a1, a2] = filtro(corte), G = vol * V * (filtra ? 0.95 : 1);
      let f = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < N; i++) {
        let v;
        if (sierra) { const h = f < 0.5 ? f + 0.5 : f - 0.5; v = 2 * h - 1 - salto(h, q); }
        else if (filtra) { const h = f < 0.5 ? f + 0.5 : f - 0.5; v = (f < 0.5 ? 1 : -1) + salto(f, q) - salto(h, q); }
        else v = f < 0.25 ? 4 * f : f < 0.75 ? 2 - 4 * f : 4 * f - 4;
        if (filtra) { const y = b0 * (v + x2) + b1 * x1 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; v = y; }
        d[i0 + i] += v * G * (i < at ? i / at : i < baja ? 1 : (fin - i) / (fin - baja));
        f += q; if (f >= 1) f -= 1;
      }
    };
    const golpe = (t, largo, vol, corte) => {
      const i0 = Math.round(t * sr), N = Math.min(d.length - i0, ruido.length, Math.round(largo * sr)), [b0, b1, a1, a2] = filtro(corte, true), k = (0.001 / vol) ** (1 / (largo * sr));
      let g = vol * V * 0.75, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < N; i++) { const v = ruido[i], y = b0 * (v + x2) + b1 * x1 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; d[i0 + i] += y * g; g *= k; }
    };
    const bombo = (t, vol) => {
      const i0 = Math.round(t * sr), N = Math.round(0.24 * sr), k = (0.001 / vol) ** (1 / (0.22 * sr)), kf = (42 / 150) ** (1 / (0.12 * sr));
      let g = vol * V, fr = 150, f = 0;
      for (let i = 0; i < N; i++) { d[i0 + i] += Math.sin(f) * g; f += PI2 * fr / sr; if (i < 0.12 * sr) fr *= kf; if (i < 0.22 * sr) g *= k; }
    };
    for (const [k, a] of p.acordes.entries()) {
      if (k % 4 === 3) await new Promise(f => setTimeout(f));      // deja respirar a la pantalla de carga
      const t0 = k * 16 * paso, raiz = a[0] - (a[0] > 54 ? 24 : 12);
      if (p.ritmo === 'salto') {
        for (let i = 0; i < 16; i++) {
          const t = t0 + i * paso;
          if (i % 4 === 0) bombo(t, p.suave ? 0.32 : 0.48); else nota(t, raiz + (i % 4 === 3 ? 12 : 0), 0.9 * paso, 'sawtooth', p.suave ? 0.1 : 0.15, 620);    // el bajo salta entre los golpes del bombo
          if (i % 8 === 4) golpe(t, 0.14, p.suave ? 0.09 : 0.17, 1700);
          golpe(t, i % 4 === 2 ? 0.08 : 0.025, i % 4 === 2 ? 0.08 : 0.03, 8000);
          nota(t, a[[0, 1, 2, 1][i % 4]] + (i % 8 < 4 ? 12 : 24), 0.7 * paso, 'square', p.suave ? 0.018 : 0.026, 2600);
        }
        for (const n of a) for (const i of [0, 3, 6, 10, 12]) nota(t0 + i * paso, n + 12, 1.4 * paso, 'sawtooth', p.suave ? 0.014 : 0.024, 1900, 0.005, 8);
        if (!p.suave && k % 4 === 3) for (let i = 12; i < 16; i++) golpe(t0 + i * paso, 0.07, 0.07 + (i - 12) * 0.025, 1300);
      } else {
        const duro = p.ritmo === 'duro';
        for (let i = 0; i < 16; i++) {
          const t = t0 + i * paso;
          if (i % 4 === 0 || (duro && i === 14) || (!duro && i === 10)) bombo(t, 0.48);
          if (i % 8 === 4) { golpe(t, 0.16, 0.19, 1500); nota(t, 50, 0.07, 'triangle', 0.14, 1200); }
          golpe(t, i % 4 === 2 ? 0.07 : 0.025, i % 4 === 2 ? 0.08 : 0.035, 7500);
          if (duro ? i % 4 !== 1 : i % 4 !== 3) nota(t, raiz + (i % 8 === 6 ? 12 : 0), 0.95 * paso, 'sawtooth', 0.16, duro ? 760 : 640);
          nota(t, a[i % 3] + (i % 4 < 2 ? 12 : 24), 0.8 * paso, 'square', 0.026, 2400);
        }
        for (const n of a) nota(t0, n, 14 * paso, 'sawtooth', 0.02, 1100, 0.05, 7);
        if (k % 8 === 7) for (let i = 8; i < 16; i++) golpe(t0 + i * paso, 0.06, 0.05 + (i - 8) * 0.015, 1400);
      }
      for (const [i, n, l] of p.melodia[k] || []) {
        const suave = p.suave;
        nota(t0 + i * paso, n, l * paso, suave ? 'triangle' : 'square', suave ? 0.08 : 0.06, suave ? 3000 : 2800, 0.01);
        if (!suave) nota(t0 + i * paso, n, l * paso, 'sawtooth', 0.035, 2200, 0.01, 9);
        nota(t0 + (i + 3) * paso, n, l * paso * 0.7, 'triangle', suave ? 0.03 : 0.022, 1800, 0.01);   // eco
      }
    }
    for (let i = n; i < d.length; i++) d[i - n] += d[i];      // lo que resuena al final se suma al principio: el bucle no se corta
    const bucle = this.ctx.createBuffer(1, n, sr); bucle.getChannelData(0).set(d.subarray(0, n));
    return bucle;
  }
};
for (const e of ['pointerup', 'touchend', 'keydown']) window.addEventListener(e, () => Sonido.iniciar());
document.addEventListener('visibilitychange', () => { const c = Sonido.ctx; if (c) document.hidden ? c.suspend() : c.resume(); });
