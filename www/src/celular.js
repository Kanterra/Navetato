// Lo que depende del celular: anuncios con recompensa, botón Salir y botón "atrás" de Android.
// En la aplicación usa los plugins de Capacitor @capacitor-community/admob y @capacitor/app. En el navegador muestra un anuncio de prueba.
window.Anuncios = {
  // Antes de subir el juego a la tienda: poner el id propio de AdMob y enPrueba en false.
  id: 'ca-app-pub-3940256099942544/5224354917', enPrueba: true,   // id de prueba de Google
  segundos: 5,             // cuánto dura el anuncio simulado del navegador
  abierto: false, listo: false,

  get plugin() { const c = window.Capacitor; return c && c.isNativePlatform && c.isNativePlatform() && c.Plugins ? c.Plugins.AdMob : null; },

  async preparar() {       // al abrir la aplicación: arranca el sistema de anuncios y pide el permiso de privacidad
    const a = this.plugin; if (!a) return;
    try {
      await a.initialize({ initializeForTesting: this.enPrueba });
      try { const i = await a.requestConsentInfo(); this.puedeElegir = i.privacyOptionsRequirementStatus === 'REQUIRED'; if (i.isConsentFormAvailable && i.status === 'REQUIRED') await a.showConsentForm(); } catch (e) { /* sin formulario de privacidad */ }
    } catch (e) { /* sin conexión: se vuelve a intentar al pedir un anuncio */ }
  },
  async elegirPermiso() { try { await this.plugin.showPrivacyOptionsForm(); } catch (e) { /* no hay formulario para esta región */ } },
  // Pide el próximo anuncio. Se llama en la tienda y al perder, nunca en plena pelea, porque cargarlo puede trabar el juego.
  reponer() { if (this.plugin && !this.listo && !this.cargando && !this.abierto) this.cargar(); },
  cargar() {               // deja un anuncio listo para que no haya que esperarlo
    if (this.listo) return Promise.resolve(true);
    Trabas.anotar('anuncio');
    if (!this.cargando) this.cargando = this.plugin.prepareRewardVideoAd({ adId: this.id, isTesting: this.enPrueba }).then(() => this.listo = true, () => false).finally(() => { this.cargando = null; });
    return this.cargando;
  },

  // Devuelve 'visto' (corresponde el premio), 'cortado' (lo cerró antes) o 'falta' (no había anuncio: el premio se da igual).
  async ver() {
    if (this.abierto) return 'cortado';
    this.abierto = true; juego.input.enabled = false; juego.loop.sleep();     // el juego queda detenido hasta que el anuncio se cierra
    const c = Sonido.ctx; if (c) c.suspend();
    let r = 'falta';
    try { r = await (this.plugin ? this.real() : this.simulado()); } catch (e) { /* queda en 'falta' */ }
    if (c && !document.hidden) c.resume();
    await new Promise(f => setTimeout(f, 80));      // que el último toque no llegue al juego
    juego.loop.wake(); juego.input.enabled = true; this.abierto = false;
    return r;
  },
  async real() {
    const a = this.plugin;
    if (!this.listo) {     // todavía no está: se espera hasta 5 segundos
      const d = document.createElement('div'); d.id = 'anuncio'; d.innerHTML = `<b>${T('Cargando anuncio…')}</b>`; document.body.appendChild(d);
      const hay = await Promise.race([this.cargar(), new Promise(f => setTimeout(() => f(false), 5000))]); d.remove();
      if (!hay) return 'falta';
    }
    this.listo = false;
    const oidos = []; let fin, visto = false;
    const espera = new Promise(f => { fin = f; });
    try {
      oidos.push(await a.addListener('onRewardedVideoAdReward', () => { visto = true; }));
      oidos.push(await a.addListener('onRewardedVideoAdDismissed', () => setTimeout(() => fin(visto ? 'visto' : 'cortado'), 150)));
      oidos.push(await a.addListener('onRewardedVideoAdFailedToShow', () => fin('falta')));
      Promise.resolve(a.showRewardVideoAd()).catch(() => fin('falta'));
      return await espera;
    } finally { oidos.forEach(o => o.remove()); }
  },
  simulado() {
    return new Promise(fin => {
      const d = document.createElement('div'); d.id = 'anuncio';
      d.innerHTML = `<b>${T('Anuncio de prueba')}</b><span>${T('En la aplicación, acá se ve un anuncio real.')}</span><i></i><button></button>`;
      const cuenta = d.querySelector('i'), boton = d.querySelector('button'); let queda = this.segundos;
      const pintar = () => { cuenta.textContent = queda > 0 ? queda : '✓'; boton.textContent = T(queda > 0 ? 'Cerrar sin premio' : 'Recibir premio'); boton.className = queda > 0 ? '' : 'listo'; };
      const reloj = setInterval(() => { if (queda > 0) { queda--; pintar(); } }, 1000);
      boton.onclick = () => { clearInterval(reloj); d.remove(); fin(queda > 0 ? 'cortado' : 'visto'); };
      pintar(); document.body.appendChild(d);
    });
  }
};

// Mientras el juego está en prueba, anota los tirones de la pelea y qué pasó justo antes. Se ven abajo en Opciones.
window.Trabas = {
  lista: [], minimo: 150, ultimo: '', cuando: 0, inicio: 0, activo: false,
  anotar(que) { this.ultimo = que; this.cuando = performance.now(); },
  empezar() {
    this.inicio = performance.now();
    if (this.activo || !Anuncios.enPrueba) return;
    this.activo = true; let antes = 0;
    const ver = t => {
      const e = juego.scene.isActive('Juego') && juego.scene.getScene('Juego'), vale = e && e.estado === 'pelea' && !e.pausado && !document.hidden && !Anuncios.abierto;
      if (vale && antes && t - antes > this.minimo && this.lista.length < 40) this.lista.push({ s: (t - this.inicio) / 1000, ms: Math.round(t - antes), que: t - this.cuando < 1500 ? this.ultimo : '' });
      antes = vale ? t : 0; requestAnimationFrame(ver);
    };
    requestAnimationFrame(ver);
  },
  texto() { return [...this.lista].sort((a, b) => b.ms - a.ms).slice(0, 4).map(l => `${l.s.toFixed(0)}s: ${l.ms}ms${l.que ? ' ' + l.que : ''}`).join('  ·  ') || '0'; }
};

window.Aplicacion = {
  get plugin() { const c = window.Capacitor; return c && c.isNativePlatform && c.isNativePlatform() && c.Plugins ? c.Plugins.App : null; },
  preparar() { if (this.plugin) this.plugin.addListener('backButton', () => this.atras()); },
  salir() {                // devuelve false si no se puede cerrar (en el navegador)
    if (!this.plugin) return false;
    Progreso.guardar(); this.plugin.exitApp(); return true;
  },
  // Botón "atrás": cierra lo que está abierto, pausa la pelea o vuelve al menú. Desde el menú, sale.
  atras() {
    if (Privacidad.abierta) { Privacidad.cerrar(); return; }
    if (Anuncios.abierto || Carga.activa) return;
    const s = juego.scene, activa = n => s.isActive(n), e = n => s.getScene(n);
    if (activa('Opciones')) { Progreso.guardar(); s.stop('Opciones'); }
    else if (activa('Tienda')) { const t = e('Tienda'); if (t.detalle) { t.detalle = null; t.dibujar(); } else t.salir(); }
    else if (activa('Juego')) e('Juego').pausar();
    else if (activa('Menu')) this.salir();
    else for (const n of ['Hangar', 'Coleccion']) if (activa(n)) e(n).scene.start('Menu');
  }
};
