// Arma cada oleada a partir de las fórmulas de CFG.oleadas. Sirve igual para la campaña y para el modo infinito.
window.Oleadas = {
  crear(p) {
    const n = p.oleada, o = CFG.oleadas, d = p.dif, x = Math.min(n, o.campana) - 1, extra = Math.max(0, n - o.campana);
    const hp = (1 + o.hp.a * x + o.hp.b * x * x) * o.infinito.hp ** extra * d.hp, dano = (1 + o.dano.a * x + o.dano.b * x * x) * o.infinito.dano ** extra * d.dano;
    const cada = Phaser.Math.Linear(o.cada.primera, o.cada.ultima, x / (o.campana - 1)) * d.cada * 0.985 ** extra;
    const tipos = Object.keys(CFG.enemigos).filter(k => { const e = CFG.enemigos[k]; return n >= e.desde && (e.dif || 0) <= p.dificultad; });
    const esJefe = n % o.campana === 0;
    const q = CFG.sucesos, otros = Object.keys(q).filter(k => q[k].desde && n >= q[k].desde && !(esJefe && q[k].enFinal === false)).map(k => ({ k, t: k === 'recompensa' && p.buscado ? 8 : this.sucede(p, k) })).filter(o => o.t);      // si el buscado escapó, vuelve seguro
    return {
      otros, n, hp, dano, cada: [cada, cada * 0.7], tipos, dura: o.dura, final: esJefe,
      jefe: esJefe ? this.sacar(p, 'jefes') : null,
      mini: !esJefe && n % o.miniJefeCada === 0 ? this.sacar(p, 'jefes') : null,
      capitan: !esJefe && n % o.capitanCada === 0 ? this.sacar(p, 'capitanes') : null,
      emboscada: Math.random() < o.emboscada.azar ? { id: this.sacar(p, 'emboscadores'), t: Phaser.Math.Between(...o.emboscada.entre) } : null,
      banquero: this.sucede(p, 'banquero'), lluvia: this.sucede(p, 'lluvia'), sombra: Progreso.ultima ? this.sucede(p, 'sombra') : 0      // en qué segundo, o 0 si no toca
    };
  },
  probabilidad(p, cual) {
    const q = CFG.sucesos[cual], c = p.clase;
    return Math.min(q.tope, (q.azar + q.suerte * Math.max(0, p.total.suerte) + (q.suerte ? 0.03 * p.tiene('oro') : 0)) * (q.suerte && p.regla === 'boveda' ? c.atrae : 1));
  },
  sucede(p, cual) { return Math.random() < this.probabilidad(p, cual) ? Phaser.Math.Between(...CFG.sucesos[cual].entre) : 0; },
  // Al azar, sin repetir hasta que salieron los cuatro.
  sacar(p, cual) {
    if (!(p.bolsas[cual] || []).length) p.bolsas[cual] = Phaser.Utils.Array.Shuffle(Object.keys(CFG[cual]));
    return p.bolsas[cual].pop();
  },
  elegirTipo(o) {
    let r = Math.random() * o.tipos.reduce((a, k) => a + CFG.enemigos[k].peso, 0);
    for (const k of o.tipos) { r -= CFG.enemigos[k].peso; if (r <= 0) return k; }
    return o.tipos[0];
  },
  fondo(n) { return ['azul', 'violeta', 'verde', 'fuego', 'vacio'][Math.floor((n - 1) / 4) % 5]; },
  anuncio(p) {   // qué trae la próxima oleada
    const n = p.oleada + 1, o = CFG.oleadas, c = n % o.campana === 0;
    return c ? 'Jefe final' : [n % o.miniJefeCada === 0 ? 'mini jefe' : '', n % o.capitanCada === 0 ? 'capitán' : ''].filter(x => x).join(' y ');
  }
};
