// Datos y reglas de una partida: HP, defensa, nivel, piezas, torretas, items y tienda. No dibuja nada.
class Partida {
  constructor(clase, dificultad, infinito) {
    this.clase = CFG.clases.find(c => c.id === clase) || CFG.clases[0]; this.regla = this.clase.regla;
    this.dificultad = dificultad || 0; this.dif = CFG.dificultades[this.dificultad]; this.infinito = !!infinito;
    this.oleada = 1; this.bolsas = { jefes: [], capitanes: [] };
    this.piezas = this.clase.piezas || CFG.piezas.inicio; this.sinGolpes = 0; this.juntadas = 0; this.bajas = 0; this.tiempo = 0; this.maxInvocadas = 0;
    this.nivel = 1; this.exp = 0; this.porElegir = 0;
    this.cofres = [];       // rareza mínima de cada item que soltó un jefe
    this.items = []; this.efectos = {};      // efectos: nombre → cuántos items lo dan
    this.buscado = 0; this.trofeos = 0; this.vencidos = 0; this.capsulaUsada = false;     // vencidos: capitanes y jefes
    this.dado = 0; this.tirada = 0;                        // Tahúr: cuánto cambió el daño y en qué oleada se tiró
    this.revivida = false; this.anuncioTienda = false;     // anuncios: revivir una vez por partida, comprar una vez por tienda
    this.lugares = Partida.lugaresDe(this.clase);
    this.mejoras = {};      // lo que suman la nave, los items y los niveles
    for (const k of Partida.DATOS) this.mejoras[k] = this.clase.da[k] || 0;
    this.torretas = this.lugares.map((_, i) => this.clase.torretas[i] ? { tipo: this.clase.torretas[i], nivel: 1 } : null);
    this.ofertas = [null, null, null, null];
    this.recalcular();
    this.hp = this.hpMax; this.curando = 0;
  }

  static lugaresDe(c) { return c.regla === 'seis' ? CFG.lugares6 : c.regla === 'duelo' ? CFG.lugares2 : CFG.lugares; }

  // ---- Estadísticas ----
  recalcular() {   // total = mejoras + bonus de familia + regla de la nave. Se guarda para no calcularlo en cada cuadro.
    const t = this.total = { ...this.mejoras }, c = this.clase;
    for (const b of this.bonusFamilias()) for (const k in b.da) t[k] += b.da[k];
    if (this.regla === 'versatil') { const n = new Set(this.torretas.filter(x => x).map(x => CFG.torretas[x.tipo].familia)).size; t.dano += c.dano * n; t.cadencia += c.cadencia * n; }
    if (this.regla === 'caparazon') { t.dano += c.dano * Math.max(0, this.defensa); t.esquiva = 0; }
    if (this.regla === 'trofeos') t.dano += c.dano * this.trofeos;
    if (this.regla === 'trebol') t.dano += c.dano * Math.max(0, t.suerte);
    if (this.regla === 'coleccion') t.dano += c.dano * new Set(this.items).size;
    if (this.regla === 'madre') t.invMax++;
    if (this.regla === 'titan') t.dano += c.dano * this.hpMax;
    this.recalcularPiezas();
  }
  recalcularPiezas() { this.bonusPiezas = this.regla === 'chatarra' ? Math.min(this.clase.tope, Math.floor(this.piezas / this.clase.cadaPiezas) * 0.01) : 0; }
  bonusFamilias() {
    const n = {};
    for (const t of this.torretas) if (t) { const f = CFG.torretas[t.tipo].familia; n[f] = (n[f] || 0) + 1; }
    return Object.keys(n).filter(f => n[f] > 1).map(f => {
      const da = {}; for (const k in CFG.familias[f].da) da[k] = CFG.familias[f].da[k] * (n[f] - 1);
      return { nombre: CFG.familias[f].nombre, cuantas: n[f], da };
    });
  }
  sumaBlindaje(dato) {   // solo la familia blindaje suma estadísticas a la nave
    return this.torretas.reduce((s, x) => { const c = x && CFG.torretas[x.tipo]; return s + (c && c.familia === 'blindaje' && c[dato] || 0) * (x ? CFG.porNivel[x.nivel - 1] : 0); }, 0);
  }
  get hpMax() {
    let extra = this.total.hp;
    if (this.regla === 'espectral') extra = this.clase.da.hp + (extra - this.clase.da.hp) * (extra > this.clase.da.hp ? 0.5 : 1);
    const hp = Math.max(1, Math.round((CFG.nave.hp + extra + this.sumaBlindaje('hp')) * this.por('hp')));
    return this.regla === 'cristal' ? Math.min(this.clase.tope, hp) : hp;
  }
  get defensa() { return Math.round(CFG.nave.defensa + this.total.defensa + this.sumaBlindaje('defensa')); }
  get choque() { return Math.round((this.sumaBlindaje('choque') + this.total.choque) * this.poder * (this.regla === 'embiste' ? 1 + this.clase.crece * (this.oleada - 1) : 1)); }
  por(dato) { return this.clase.por && this.clase.por[dato] || 1; }     // desventaja de la nave sobre el total
  get ritmo() { return Math.max(0.2, 1 + this.total.cadencia) * this.por('cadencia'); }
  get poder() { return Math.max(0.1, 1 + this.total.dano + this.bonusPiezas) * this.por('dano') * (1 + this.dado); }
  get radio() { return CFG.nave.radio * (this.clase.grande || 1); }     // zona que recibe daño
  get cabezas() { return this.tiene('cabeza') + (this.regla === 'hidra' ? Math.floor((this.oleada - 1) / this.clase.crece) : 0); }
  get velocidad() { return CFG.nave.velocidad * Math.min(CFG.nave.velocidadTope, Math.max(0.5, 1 + this.total.velocidad)); }
  get iman() { return CFG.nave.iman * (1 + this.total.iman); }
  get tamano() { return Math.max(0.4, 1 + this.total.tamano); }
  get esquiva() { return Math.min(this.regla === 'espectral' ? this.clase.tope : CFG.esquivaMax, this.total.esquiva); }
  tiene(efecto) { return (this.efectos[efecto] || 0) + (this.clase.efectos && this.clase.efectos[efecto] || 0); }   // de los items y de la nave
  danoDe(t) {
    const c = CFG.torretas[t.tipo];
    return Math.max(1, Math.round((c.dano + (c.invoca ? this.total.invDanoFijo : this.total.danoFijo)) * CFG.porNivel[t.nivel - 1] * this.poder * (c.invoca ? 1 + this.total.invDano : this.regla === 'madre' ? this.clase.otras : 1) * (this.regla === 'duelo' ? this.clase.poder : 1)));
  }
  hpDe(t) { return Math.max(1, Math.round((CFG.torretas[t.tipo].hp + this.total.invHpFijo) * (1 + 0.7 * (t.nivel - 1)) * (1 + this.total.invHp))); }
  maximoDe(t) { return CFG.torretas[t.tipo].maximo + (t.nivel > 2 ? 1 : 0) + this.total.invMax; }
  cadaDe(t) { return CFG.torretas[t.tipo].cada / this.ritmo; }
  recargaEscudo(t) { return CFG.torretas.escudo.escudo / (1 + 0.45 * (t.nivel - 1)); }
  // Velocidad de ataque de las naves invocadas: la suya entera y la mitad de la general
  get ritmoInvocadas() { return Math.max(0.3, 1 + this.total.invCadencia + this.total.cadencia * 0.5); }
  get tieneInvocadoras() { return this.torretas.some(t => t && CFG.torretas[t.tipo].invoca); }

  // Daño final según la defensa de quien lo recibe. Siempre hace al menos 1.
  static factorDefensa(d) { return CFG.defensaMitad / (CFG.defensaMitad + Math.max(-6, d)); }
  static reducir(dano, defensa) { return Math.max(1, Math.round(dano * Partida.factorDefensa(defensa))); }
  // Con poco HP los golpes son chicos, así que la fracción se sortea: 0,75 = 75% de recibir 1 y 25% de recibir 0.
  static sortearDano(dano, defensa) {
    const d = dano * Partida.factorDefensa(defensa), entero = Math.floor(d);
    return entero + (Math.random() < d - entero ? 1 : 0);
  }

  // Si un cambio sube el HP máximo, también suma ese HP.
  cambiar(f) {
    const antes = this.hpMax; f(); this.recalcular();
    this.hp = Phaser.Math.Clamp(this.hp + Math.max(0, this.hpMax - antes), 1, this.hpMax);
  }
  aplicar(da) { this.cambiar(() => { for (const k in da) this.mejoras[k] += da[k]; }); }
  pagar(n) { this.piezas -= n; this.recalcularPiezas(); }

  regenerar(s) {   // devuelve true cuando se junta un punto de HP. A la Serafín le sirve aunque esté llena
    if (this.total.regen <= 0 || (this.hp >= this.hpMax && this.regla !== 'serafin')) return false;
    this.curando += this.total.regen * s;
    if (this.curando < 1) return false;
    this.curando--; return true;
  }
  tirarDado() {    // Tahúr: una tirada por oleada. Devuelve la cara, o 0 si no corresponde
    if (this.regla !== 'tahur' || this.tirada === this.oleada) return 0;
    const d = this.clase.dado, k = Math.floor(Math.random() * d.length);
    this.tirada = this.oleada; this.dado = d[k]; return k + 1;
  }

  // ---- Rareza ----
  // 0 = común … 3 = legendario. Mejora con las oleadas y la suerte.
  sortearRareza(minima = 0) {
    const [raro, epico, legendario] = this.probabilidades(), r = Math.random();
    return Math.max(minima, r < legendario ? 3 : r < legendario + epico ? 2 : r < legendario + epico + raro ? 1 : 0);
  }
  probabilidades() {   // de raro, épico y legendario
    const s = Math.max(0, this.total.suerte);
    return CFG.azar.map(a => Math.min(a.tope, a.base + a.sube * Math.max(0, this.oleada - a.desde)) * (1 + a.suerte * s));
  }

  // ---- Experiencia ----
  get expSiguiente() { return CFG.exp.primera + CFG.exp.suma * (this.nivel - 1); }
  ganarExp(n) {
    this.exp += n * (1 + this.total.exp); let subio = false;
    while (this.exp >= this.expSiguiente) { this.exp -= this.expSiguiente; this.nivel++; this.porElegir++; subio = true; this.aplicar({ hp: CFG.exp.hp }); }
    return subio;
  }
  opcionesDeNivel() {
    const inv = this.tieneInvocadoras, claves = Object.keys(CFG.nivel).filter(k => (inv || !CFG.nivel[k].siInvoca) && !this.lleno(k));
    return Phaser.Utils.Array.Shuffle(claves).slice(0, 4).map(k => {
      const r = this.sortearRareza(), n = CFG.nivel[k];
      return { nombre: n.nombre, icono: 'i_' + n.icono, rareza: r, da: { [k]: n.valor[r] } };
    });
  }
  pagarRenovarNivel() {   // devuelve true si alcanzó
    if (this.piezas < this.costoNivel) return false;
    this.pagar(this.costoNivel); this.costoNivel += CFG.renovarNivel.suma; return true;
  }

  // ---- Items ----
  itemAlAzar(minima, menos = []) {
    const r = this.sortearRareza(minima), abiertos = CFG.items.filter(i => i.rareza - 1 === r && Progreso.itemAbierto(i) && this.sirve(i));
    const lista = abiertos.filter(i => !menos.includes(i.id) && (this.tieneInvocadoras || !Partida.soloInvoca(i) || Math.random() < 0.15));
    return Phaser.Utils.Array.GetRandom(lista.length ? lista : abiertos);
  }
  // Un item sirve si su efecto todavía puede crecer o si suma algún dato que no llegó a su tope. Los que no sirven no aparecen más.
  sirve(i) { return !!(i.efecto && this.tiene(i.efecto) < (CFG.topes[i.efecto] || 1e9)) || Object.keys(i.da).some(k => i.da[k] > 0 && !this.lleno(k)); }
  lleno(k) {
    const t = this.total, r = this.regla;
    return k === 'critico' ? t.critico >= 1 : k === 'velocidad' ? 1 + t.velocidad >= CFG.nave.velocidadTope : k === 'descuento' ? t.descuento >= 0.5 : k === 'hp' ? r === 'cristal' && this.hpMax >= this.clase.tope
      : k === 'esquiva' ? r === 'caparazon' || t.esquiva >= (r === 'espectral' ? this.clase.tope : CFG.esquivaMax) : false;
  }
  cuantos(i) {   // para mostrar cuántos llevás: 'Ya tenés 2', o '2 de 3' si tiene tope
    const tope = CFG.topes[i.efecto], n = tope ? this.tiene(i.efecto) : this.items.filter(id => id === i.id).length;
    return n ? T(tope ? 'Ya tenés {0} de {1}' : 'Ya tenés {0}', n, tope) : '';
  }
  // Módulos que se le ven a la nave: { canon: 2, … } y las luces de los efectos (colores)
  modulos() {
    const n = {}, luces = [];
    for (const id of this.items) {
      const i = CFG.items.find(k => k.id === id); if (!i) continue;
      for (const m in CFG.modulos) if (CFG.modulos[m].some(k => i.da[k] > 0)) n[m] = (n[m] || 0) + 1;
      const c = i.efecto && CFG.colorEfecto[i.efecto]; if (c && !luces.includes(c)) luces.push(c);
    }
    const l = {}; for (const m in CFG.modulos) if (n[m]) l[m] = CFG.moduloCrece.filter(k => n[m] >= k).length;
    return { partes: l, luces: luces.slice(0, CFG.nucleos.length) };
  }
  static soloInvoca(i) { return i.efecto === 'detonador' || Object.keys(i.da).some(k => k.startsWith('inv')); }
  sumarItem(item) { this.items.push(item.id); if (item.efecto) this.efectos[item.efecto] = (this.efectos[item.efecto] || 0) + 1; this.aplicar(item.da); }
  valorItem(item) { return Math.max(1, Math.round(item.precio * (this.regla === 'chatarra' ? 1 : CFG.tienda.venta))); }

  // Texto de cada dato, con bueno = true si conviene.
  static lineas(da) {
    const n = v => (v > 0 ? '+' : '−') + Math.abs(v), q = v => n(Math.round(v * 100)) + '%';
    const f = { hp: v => T('{0} HP máximo', n(v)), defensa: v => T('{0} defensa', n(v)), danoFijo: v => T('{0} daño por disparo', n(v)), dano: v => T('{0} daño', q(v)), cadencia: v => T('{0} vel. de ataque', q(v)),
      tamano: v => T('{0} tamaño de ataque', q(v)), critico: v => T('{0} crítico', q(v)), regen: v => T('{0} HP por minuto', n(Math.round(v * 60))), robo: v => T('{0} robo de vida', q(v)),
      esquiva: v => T('{0} esquiva', q(v)), velocidad: v => T('{0} velocidad de movimiento', n(Math.round(v * 100))), suerte: v => T('{0} suerte', n(v)), iman: v => T('{0} alcance del imán', n(Math.round(v * CFG.nave.iman))), cosecha: v => T('{0} piezas por oleada', n(v)), exp: v => T('{0} experiencia', q(v)),
      perfora: v => T('Las balas atraviesan {0}', n(v)), danoJefe: v => T('{0} daño a jefes', q(v)), descuento: v => T('{0} en precios', q(-v)), choque: v => T('{0} daño al chocar', n(v)),
      invDanoFijo: v => T('{0} daño de invocadas', n(v)), invHpFijo: v => T('{0} HP de invocadas', n(v)), invCadencia: v => T('{0} vel. de ataque de invocadas', q(v)),
      invDano: v => T('{0} daño de invocadas', q(v)), invHp: v => T('{0} HP de invocadas', q(v)), invMax: v => T('{0} invocada por torreta', n(v)) };
    return Object.keys(da).map(k => ({ t: f[k](da[k]), bueno: da[k] > 0 }));
  }
  static lineasNave(c) {   // con qué empieza y qué pierde siempre
    const q = v => '−' + Math.round((1 - v) * 100) + '%', f = { dano: 'Todo su daño: {0}', cadencia: 'Toda su vel. de ataque: {0}', hp: 'Todo su HP: {0}' };
    return [...Partida.lineas(c.da), ...Object.keys(c.por || {}).map(k => ({ t: T(f[k], q(c.por[k])), bueno: false }))];
  }
  static lineasItem(i) { return [...(i.texto ? [{ t: T(i.texto), bueno: i.efecto !== 'maldito', largo: true }] : []), ...Partida.lineas(i.da)]; }
  lineasTorreta(t) {
    const c = CFG.torretas[t.tipo], n = CFG.porNivel[t.nivel - 1], l = [], coma = Idiomas.coma;
    if (c.invoca) l.push({ t: T('Daño {0}   HP {1}   Máx. {2}', this.danoDe(t), this.hpDe(t), this.maximoDe(t)) }, { t: c.dispara ? T('Una cada {0} s, {1} tiros por s', coma(this.cadaDe(t)), coma(this.ritmoInvocadas / c.dispara)) : T('Una cada {0} s', coma(this.cadaDe(t))) });
    else if (c.dano) l.push({ t: T('Daño {0}', this.danoDe(t) + (c.balas ? ' × ' + c.balas : '')) }, { t: T('{0} por segundo', coma(1 / this.cadaDe(t))) });
    if (c.escudo) l.push({ t: T('Se recarga en {0} s', Math.round(this.recargaEscudo(t))) });
    if (c.defensa) l.push({ t: T('+{0} defensa, +{1} HP', Math.round(c.defensa * n), Math.round(c.hp * n)) });
    else if (c.hp && !c.invoca) l.push({ t: T('{0} HP máximo', '+' + Math.round(c.hp * n)) });
    if (c.choque) l.push({ t: T('{0} de daño al chocar', Math.round(c.choque * n * this.poder)) });
    l.push({ t: c.texto, suave: true });
    return l;
  }
  // Panel de estadísticas: [nombre, valor, signo]
  estadisticas() {
    const t = this.total, q = v => Math.round(v * 100) + '%', sig = Math.sign, n = v => Math.round(v * 100), mas = (fijo, por) => fijo ? `${fijo > 0 ? '+' : '−'}${Math.abs(fijo)}${T(' y ')}${por}` : por;
    const l = [['HP máximo', this.hpMax, sig(this.hpMax - CFG.nave.hp)], ['Regeneración', Math.round(t.regen * 60), sig(t.regen)], ['Robo de vida', q(t.robo), sig(t.robo)],
      ['Daño', mas(t.danoFijo, q(this.poder - 1)), sig(t.danoFijo * 10 + n(this.poder - 1))], ['Vel. ataque', q(this.ritmo - 1), sig(n(this.ritmo - 1))], ['Crítico', q(t.critico), sig(t.critico)], ['Tamaño', q(t.tamano), sig(t.tamano)],
      ['Defensa', this.defensa, sig(this.defensa)], ['Esquiva', q(this.esquiva), sig(this.esquiva)], ['Movimiento', n(this.velocidad / CFG.nave.velocidad), sig(t.velocidad)], ['Suerte', t.suerte, sig(t.suerte)],
      ['Recolección', t.cosecha, sig(t.cosecha)], ['Imán', Math.round(this.iman), sig(t.iman)]];
    if (this.tieneInvocadoras) l.splice(10, 3, ['Suerte', t.suerte, sig(t.suerte)], ['Daño invoc.', mas(t.invDanoFijo, q(t.invDano)), sig(t.invDanoFijo + t.invDano)], ['HP invoc.', mas(t.invHpFijo, q(t.invHp)), sig(t.invHpFijo + t.invHp)], ['Vel. invoc.', q(this.ritmoInvocadas - 1), sig(n(this.ritmoInvocadas - 1))]);
    return l;
  }

  // ---- Tienda ----
  abrirTienda() {
    this.dado = 0; this.anuncioTienda = false; this.renovadas = 0; this.gratis = this.regla === 'versatil' ? 1 : 0; this.costoNivel = CFG.renovarNivel.cuesta;
    this.sortear();
  }
  get costoRenovar() {   // si compraste las cuatro ofertas, renovar es gratis
    const c = CFG.tienda;
    return this.gratis || this.ofertas.every(o => !o) ? 0 : Math.round(c.renovar + c.renovarOleada * this.oleada + c.renovarSuma * this.renovadas);
  }
  precio(base) { return Math.max(1, Math.round(base * (1 + CFG.tienda.subaPrecio * (Math.min(this.oleada, 30) - 1)) * (1 - Math.min(0.5, this.total.descuento)))); }

  get suertePrecio() { const r = this.clase.precios; return r ? r[0] + Math.random() * (r[1] - r[0]) : 1; }     // Tahúr: cada precio al azar

  ofertaArma() {
    const mias = this.torretas.filter(t => t);
    const tipo = Math.random() < 0.35 ? Phaser.Utils.Array.GetRandom(mias).tipo : Phaser.Utils.Array.GetRandom(Object.keys(CFG.torretas));
    const r = Math.min(this.sortearRareza(), CFG.nivelMax - 1), c = CFG.torretas[tipo];
    return { arma: true, tipo, nivel: r + 1, rareza: r, nombre: c.nombre, icono: 't_' + tipo, precio: this.precio(c.precio * CFG.precioNivel[r] * (this.clase.precioArmas || 1) * this.suertePrecio) };
  }
  ofertaItem() {
    const i = this.itemAlAzar(0, this.ofertas.filter(o => o && o.item).map(o => o.item.id));
    return { item: i, rareza: i.rareza - 1, nombre: i.nombre, icono: 'i_' + i.id, precio: this.precio(i.precio * (this.regla === 'seis' ? this.clase.precioItems : 1) * this.suertePrecio) };
  }
  sortear() {   // las ofertas bloqueadas se quedan
    for (let k = 0; k < 4; k++) if (!this.ofertas[k] || !this.ofertas[k].bloqueada || (this.ofertas[k].item && !this.sirve(this.ofertas[k].item))) this.ofertas[k] = null;
    for (let k = 0; k < 4; k++) if (!this.ofertas[k]) this.ofertas[k] = Math.random() < CFG.tienda.armas ? this.ofertaArma() : this.ofertaItem();
    if (this.oleada <= 2 && !this.ofertas.some(o => o.arma)) { const k = this.ofertas.findIndex(o => !o.bloqueada); if (k >= 0) this.ofertas[k] = this.ofertaArma(); }
  }
  bloquear(i) { if (this.ofertas[i]) this.ofertas[i].bloqueada = !this.ofertas[i].bloqueada; }

  renovar() {
    const c = this.costoRenovar;
    if (this.piezas < c) return 'No te alcanzan las piezas';
    if (this.ofertas.every(o => o && o.bloqueada)) return 'Están todas bloqueadas';
    if (c) { this.pagar(c); this.renovadas++; } else if (this.gratis && this.ofertas.some(o => o)) this.gratis--;
    this.sortear();
    return '';
  }

  // Si no alcanza, se puede comprar mirando un anuncio: se lleva todas las piezas que quedan.
  conAnuncio(i) { const o = this.ofertas[i]; return !!o && this.piezas < o.precio && !this.anuncioTienda; }
  sinLugar(i) {
    const o = this.ofertas[i];
    return o.arma && this.torretas.every(t => t) && !this.torretas.some(t => t.tipo === o.tipo && t.nivel === o.nivel && t.nivel < CFG.nivelMax) ? 'No hay lugar: combiná o reciclá una torreta' : '';
  }

  // Devuelve '' si se pudo comprar, o el motivo si no.
  comprar(i, anuncio) {
    const o = this.ofertas[i];
    if (!o) return '';
    if (anuncio ? !this.conAnuncio(i) : this.piezas < o.precio) return 'No te alcanzan las piezas';
    if (this.sinLugar(i)) return this.sinLugar(i);
    if (o.arma) {
      const c = CFG.torretas[o.tipo], atras = c.mina || c.invoca || !c.cada, n = this.lugares.length;
      const orden = [...Array(n).keys()].sort((a, b) => atras ? b - a : a - b);
      const libre = orden.find(k => !this.torretas[k]);
      const igual = this.torretas.findIndex(t => t && t.tipo === o.tipo && t.nivel === o.nivel && t.nivel < CFG.nivelMax);
      this.cambiar(() => {
        if (libre !== undefined) this.torretas[libre] = { tipo: o.tipo, nivel: o.nivel };
        else this.torretas[igual].nivel++;
      });
    } else this.sumarItem(o.item);
    this.pagar(anuncio ? this.piezas : o.precio); this.ofertas[i] = null;
    if (anuncio) this.anuncioTienda = true;
    return '';
  }

  parejaDe(i) {   // otra torreta igual y del mismo nivel, o -1
    const t = this.torretas[i];
    return t && t.nivel < CFG.nivelMax ? this.torretas.findIndex((x, k) => k !== i && x && x.tipo === t.tipo && x.nivel === t.nivel) : -1;
  }
  combinar(i) {
    const k = this.parejaDe(i), t = this.torretas[i];
    if (k >= 0) this.cambiar(() => { this.torretas[i] = { tipo: t.tipo, nivel: t.nivel + 1 }; this.torretas[k] = null; });
  }
  mover(a, b) { const t = this.torretas; [t[a], t[b]] = [t[b], t[a]]; }
  valorVenta(i) { const t = this.torretas[i]; return Math.floor(CFG.torretas[t.tipo].precio * CFG.precioNivel[t.nivel - 1] * (this.regla === 'chatarra' ? 1 : CFG.tienda.venta)); }
  vender(i) {
    const ataca = t => t && CFG.torretas[t.tipo].dano;
    if (ataca(this.torretas[i]) && this.torretas.filter(ataca).length === 1) return 'Necesitás al menos una torreta que ataque';
    this.piezas += this.valorVenta(i);
    this.cambiar(() => { this.torretas[i] = null; });
    return '';
  }

  // ---- Guardar y retomar ----
  // donde = 'tienda' o 'pelea' (vuelve al comienzo de esa oleada). extra = lo que mostraba la tienda.
  exportar(donde, extra) {
    const d = { version: 2, donde, extra: extra || {}, clase: this.clase.id };
    for (const k of Partida.GUARDA) d[k] = this[k];
    d.ofertas = this.ofertas.map(o => o && o.item ? { ...o, item: o.item.id } : o);
    return d;
  }
  static importar(d) {
    const p = new Partida(d.clase, d.dificultad, d.infinito);
    if (p.clase.id !== d.clase || !p.dif) throw new Error('partida de otra versión');
    for (const k of Partida.GUARDA) if (d[k] !== undefined) p[k] = d[k];
    p.mejoras = {}; for (const k of Partida.DATOS) p.mejoras[k] = d.mejoras[k] || 0;
    if (d.version === 1) p.mejoras.suerte = Math.round(p.mejoras.suerte * 14);      // antes la suerte se guardaba como porcentaje
    p.items = d.items.filter(id => CFG.items.some(i => i.id === id));
    p.ofertas = d.ofertas.map(o => { if (!o || !o.item) return o; const item = CFG.items.find(i => i.id === o.item); return item ? { ...o, item } : null; });
    p.torretas = p.lugares.map((_, i) => { const t = d.torretas[i]; return t && CFG.torretas[t.tipo] ? t : null; });
    p.recalcular(); p.hp = Phaser.Math.Clamp(d.hp, 1, p.hpMax);
    return p;
  }
}
Partida.DATOS = ['hp', 'defensa', 'dano', 'cadencia', 'tamano', 'critico', 'regen', 'robo', 'esquiva', 'suerte', 'iman', 'cosecha', 'exp', 'perfora', 'danoJefe', 'descuento', 'choque', 'invDano', 'invHp', 'invMax', 'danoFijo', 'invDanoFijo', 'invHpFijo', 'invCadencia', 'velocidad'];
Partida.GUARDA = ['dificultad', 'infinito', 'oleada', 'bolsas', 'piezas', 'juntadas', 'bajas', 'tiempo', 'maxInvocadas', 'nivel', 'exp', 'porElegir', 'cofres', 'items', 'efectos', 'trofeos', 'vencidos', 'buscado', 'dado', 'tirada', 'capsulaUsada', 'revivida', 'anuncioTienda', 'sinGolpes',
  'mejoras', 'torretas', 'ofertas', 'hp', 'curando', 'renovadas', 'gratis', 'costoNivel'];
