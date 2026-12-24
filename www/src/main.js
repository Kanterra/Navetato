window.addEventListener('load', async () => {
  await Promise.all(["40px 'Russo One'", "700 20px 'Exo 2'", "800 20px 'Exo 2'"].map(f => document.fonts.load(f))).catch(() => {});
  Pantalla.medir(); Idiomas.aplicar();
  window.juego = new Phaser.Game({
    type: Phaser.AUTO, parent: 'juego', width: Pantalla.W * Pantalla.R, height: Pantalla.H * Pantalla.R, backgroundColor: CFG.color.fondo,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 2 }, audio: { noAudio: true }, banner: false,
    callbacks: { postBoot: j => Arte.cargar(j).then(() => { document.getElementById('carga').remove(); j.scene.start('Menu'); Aplicacion.preparar(); Anuncios.preparar(); }) }
  });
  for (const [n, E] of Object.entries({ Menu, Hangar, Coleccion, Juego, Tienda, Opciones })) juego.scene.add(n, E, false);
});
