// Política de privacidad. Google Play pide que se pueda leer dentro de la aplicación. El mismo texto está en la página web.
window.Privacidad = {
  fecha: { en: 'December 25, 2026', es: '25 de diciembre de 2026' },
  texto: {
    en: [
      ['', 'This policy explains what information the game SpaceDrone: Roguelike, by IKBrosStudios, uses and what for.'],
      ['What we store', 'The game has no accounts and does not ask for your name, email or any personal data. Your progress and options are saved only on your device. If you have Android backup turned on, a copy may be kept in your own Google account. We cannot see it.'],
      ['Ads', 'The game shows optional ads through Google AdMob. You decide whether to watch them. To show ads, measure them and prevent fraud, Google may collect and share: your IP address (which may indicate your approximate location), device identifiers such as the advertising ID, how you interact with the ads and the app, and diagnostic data such as crashes and performance. This data is sent encrypted.'],
      ['Your choices', 'Where the law requires it, the game asks for your consent before showing personalized ads. You can change that choice in Options, Privacy. You can also reset or delete the advertising ID in your Android settings. The game works without watching any ads.'],
      ['How long data is kept', 'We do not keep any data about you on servers of our own. To delete the progress on your device, clear the app data or uninstall the game. Google keeps ad data according to its own policy: policies.google.com/privacy'],
      ['Children', 'The game is not directed to children under 13, and we do not knowingly collect their data.'],
      ['Changes', 'If this policy changes, we will update this text and its date.'],
      ['Contact', 'IKBrosStudios. For privacy questions, write to the email shown on the game page in Google Play.']
    ],
    es: [
      ['', 'Esta política explica qué información usa el juego SpaceDrone: Roguelike, de IKBrosStudios, y para qué.'],
      ['Qué guardamos', 'El juego no tiene cuentas ni te pide nombre, correo ni otros datos personales. Tu progreso y tus opciones se guardan solo en tu dispositivo. Si tenés activada la copia de seguridad de Android, puede quedar una copia en tu propia cuenta de Google. Nosotros no podemos verla.'],
      ['Anuncios', 'El juego muestra anuncios opcionales con Google AdMob. Vos decidís si mirarlos. Para mostrarlos, medirlos y prevenir fraudes, Google puede recopilar y compartir: tu dirección IP (que puede indicar tu ubicación aproximada), identificadores del dispositivo como el ID de publicidad, cómo interactuás con los anuncios y la aplicación, y datos de diagnóstico, como cierres inesperados y rendimiento. Estos datos viajan cifrados.'],
      ['Qué podés elegir', 'Donde la ley lo exige, el juego te pide permiso antes de mostrar anuncios personalizados. Podés cambiar esa elección en Opciones, Privacidad. También podés restablecer o borrar el ID de publicidad en los ajustes de Android. El juego funciona aunque no mires ningún anuncio.'],
      ['Cuánto tiempo se guardan', 'No guardamos datos tuyos en servidores propios. Para borrar el progreso de tu dispositivo, borrá los datos de la aplicación o desinstalá el juego. Google conserva los datos de los anuncios según su propia política: policies.google.com/privacy'],
      ['Menores', 'El juego no está dirigido a menores de 13 años y no recopilamos sus datos a sabiendas.'],
      ['Cambios', 'Si esta política cambia, vamos a actualizar este texto y su fecha.'],
      ['Contacto', 'IKBrosStudios. Por consultas de privacidad, escribí al correo que figura en la página del juego en Google Play.']
    ]
  },
  abierta: null,

  abrir() {
    if (this.abierta) return;
    const id = Progreso.idioma === 'es' ? 'es' : 'en', d = this.abierta = document.createElement('div'), poner = (n, t) => { const e = document.createElement(n); e.textContent = t; d.append(e); return e; };
    d.id = 'privacidad'; juego.input.enabled = false;
    poner('h1', T('Política de privacidad')); poner('small', this.fecha[id]);
    for (const [t, p] of this.texto[id]) { if (t) poner('h2', t); poner('p', p); }
    if (Anuncios.plugin && Anuncios.puedeElegir) poner('button', T('Cambiar permiso de anuncios')).onclick = () => Anuncios.elegirPermiso();
    poner('button', T('Volver')).onclick = () => this.cerrar();
    document.body.append(d);
  },
  cerrar() { if (!this.abierta) return; this.abierta.remove(); this.abierta = null; setTimeout(() => { juego.input.enabled = true; }, 120); }
};
