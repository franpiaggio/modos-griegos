// Sonido de cuerda pulsada (Karplus-Strong) con programación precisa sobre AudioContext.currentTime.
let ctx = null;
let master = null;
const cache = new Map();

function ensure() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    setTimeout(preload);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function pluckBuffer(midi) {
  if (cache.has(midi)) return cache.get(midi);
  const sr = ctx.sampleRate;
  const freq = 440 * 2 ** ((midi - 69) / 12);
  const len = Math.floor(sr * 2.2);
  const buf = ctx.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);
  const N = Math.max(2, Math.round(sr / freq));
  const ring = new Float32Array(N);
  for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1;
  // suaviza el ataque (púa más redonda)
  for (let p = 0; p < 2; p++) for (let i = 1; i < N; i++) ring[i] = 0.5 * (ring[i] + ring[i - 1]);
  const decay = 0.996 - Math.min(0.006, (midi - 40) * 0.00012);
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const next = (idx + 1) % N;
    const v = ring[idx];
    out[i] = v;
    ring[idx] = decay * 0.5 * (v + ring[next]);
    idx = next;
  }
  // fade final
  const fade = Math.floor(sr * 0.05);
  for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;
  cache.set(midi, buf);
  return buf;
}

// ---------------------------------------------------------------- guitarra sampleada
// Guitarra sampleada: una muestra grabada por cada semitono (Mi2 a Sol5), sin estirar notas.
// Fuente: MusyngKite (CC-BY-SA 3.0), vía midi-js-soundfonts. Dos sonidos: criolla (nylon) y acústica (acero).
const sampleBuf = new Map(); // midi -> AudioBuffer
// Una muestra: su archivo o, en el HTML autónomo, la que viene adentro (se lee sin pedirla a la red)
async function sampleBytes(key, url) {
  const inline = globalThis.PILARES_SAMPLES?.[key];
  if (inline) return Uint8Array.from(atob(inline.slice(inline.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer;
  const res = await fetch(url);
  if (!res.ok) throw Error(`${key}: ${res.status}`);
  return res.arrayBuffer();
}
let instrument = 'nylon';
let loading = null;
export function setInstrument(name) {
  if (name === instrument && loading) return loading;
  instrument = name === 'acero' ? 'acero' : 'nylon';
  sampleBuf.clear();
  loading = null;
  return ctx ? preload() : null;
}
export function preload() {
  ensure();
  const inst = instrument;
  loading ||= Promise.all(Array.from({ length: 40 }, (_, k) => 40 + k).map(async (m) => {
    const buf = await ctx.decodeAudioData(await sampleBytes(`${inst}/${m}`, new URL(`../v8/samples/${inst}/${m}.mp3`, import.meta.url)));
    if (inst === instrument) sampleBuf.set(m, buf);
  })).catch((e) => { console.warn('Sin muestras de guitarra, uso sonido sintético', e); });
  return loading;
}
// Fuente de sonido para una nota: muestra real si está cargada; si no, la cuerda sintética.
function source(midi) {
  const src = ctx.createBufferSource();
  if (sampleBuf.size) {
    let best = null;
    sampleBuf.forEach((_, m) => { if (best === null || Math.abs(m - midi) < Math.abs(best - midi)) best = m; });
    src.buffer = sampleBuf.get(best);
    src.playbackRate.value = 2 ** ((midi - best) / 12);
  } else {
    src.buffer = pluckBuffer(midi);
  }
  return src;
}

function playAt(midi, when, dur) {
  const src = source(midi);
  const g = ctx.createGain();
  // la nota sigue sonando un rato después de la siguiente (como en la guitarra) y se apaga suave
  const hold = Math.max(dur * 3, 1.1);
  g.gain.setValueAtTime(0.85, when);
  g.gain.setTargetAtTime(0, when + hold, 0.35);
  src.connect(g).connect(master);
  src.start(when);
  src.stop(when + hold + 2);
  return src;
}

let timer = null;
const active = new Set();
const visuals = new Set();

// Solo retenemos fuentes que aún suenan y avisos pendientes, incluso en bucles largos.
function trackSource(group, src) {
  group.add(src);
  src.onended = () => group.delete(src);
  return src;
}
function scheduleMark(group, at, fn) {
  const id = setTimeout(() => {
    group.delete(id);
    fn();
  }, Math.max(0, (at - ctx.currentTime) * 1000));
  group.add(id);
}

export function stop() {
  clearInterval(timer);
  timer = null;
  active.forEach((s) => { try { s.stop(); } catch {} });
  active.clear();
  visuals.forEach(clearTimeout);
  visuals.clear();
}

export const isPlaying = () => timer !== null;

// Dar tiempo al cruce de cuerdas, aun en equipos que dibujan pocos
// cuadros por segundo. El intervalo disponible es el de la nota previa.
export const preparation = interval => Math.min(.14,interval*.63);
export const lookAhead = .17;

/**
 * Reproduce una secuencia de notas. startIndex solo afecta a la primera vuelta.
 * bpm y loop aceptan también funciones para cambiarlos sin cortar la frase.
 * Programa con anticipación para que el tempo no se corra.
 */
export function play(seq, { bpm = 80, loop = false, startIndex = 0, onPrepare, onNote = () => {}, onEnd = () => {} } = {}) {
  stop();
  if (!seq.length) return;
  ensure();
  let i = Number.isInteger(startIndex) && startIndex >= 0 && startIndex < seq.length ? startIndex : 0;
  let t = ctx.currentTime + 0.08;
  const windowSize = onPrepare ? lookAhead : .12;
  let previousStep;
  timer = setInterval(() => {
    const now = ctx.currentTime;
    const tempo = Number(typeof bpm === 'function' ? bpm() : bpm);
    const step = 30 / (Number.isFinite(tempo) && tempo > 0 ? tempo : 80); // corcheas
    while (t < now + windowSize) {
      if (i >= seq.length) {
        if (!(typeof loop === 'function' ? loop() : loop)) {
          if (t > now) return;
          clearInterval(timer);
          timer = null;
          onNote(null);
          onEnd();
          return;
        }
        if (t + step >= now + windowSize) return;
        i = 0;
        t += step; // respiro al repetir
      }
      // Al volver de una pestaña suspendida, no disparar de golpe todo lo atrasado.
      if (t < now - 0.12) t = now + 0.025;
      const n = seq[i];
      trackSource(active, playAt(n.midi, t, step));
      if(onPrepare) {
        const attack=t;
        scheduleMark(visuals,attack-preparation(previousStep??step),()=>onPrepare(n.key,(attack-ctx.currentTime)*1000));
      }
      previousStep=step;
      scheduleMark(visuals, t, () => onNote(n.key));
      i++;
      t += step;
    }
  }, 25);
}

// Para tocar una sola nota al hacer clic
export function pluck(midi) {
  ensure();
  playAt(midi, ctx.currentTime + 0.01, 0.4);
}

// ---------------------------------------------------------------- v4: utilidades compartidas
// Contexto y salida (para el metrónomo y otros programadores propios)
export function getCtx() { ensure(); return ctx; }
export function out() { ensure(); return master; }

// Una nota en un instante dado (segundos de AudioContext). Devuelve la fuente para poder detenerla.
export function noteAt(midi, when, dur = 0.5, gain = 0.9) {
  ensure();
  const src = source(midi);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, when);
  g.gain.setTargetAtTime(0, when + Math.max(dur, 1.1), 0.35);
  src.connect(g).connect(master);
  src.start(when);
  src.stop(when + Math.max(dur, 1.1) + 2);
  return src;
}

// Acorde rasgueado (de grave a agudo) o plaqué (strum = 0)
export function chordAt(midis, when, dur = 1.5, strum = 0.025, gain = 0.55) {
  return [...midis].sort((a, b) => a - b).map((m, i) => noteAt(m, when + i * strum, dur, gain));
}
export function playChord(midis, opts = {}) {
  ensure();
  return chordAt(midis, ctx.currentTime + 0.03, opts.dur ?? 1.6, opts.strum ?? 0.03, opts.gain ?? 0.55);
}
// Notas en sucesión (intervalos melódicos, escalas cortas). Devuelve la duración total en segundos.
export function playSeq(midis, { step = 0.45, dur = 0.5, gain = 0.85 } = {}) {
  ensure();
  const t0 = ctx.currentTime + 0.05;
  midis.forEach((m, i) => (Array.isArray(m) ? chordAt(m, t0 + i * step, dur * 1.6, 0.012, 0.5) : noteAt(m, t0 + i * step, dur, gain)));
  return midis.length * step + 0.1;
}

// Clic de metrónomo: tipo 'accent' | 'beat' | 'sub'
export function clickAt(when, type = 'beat', vol = 1) {
  ensure();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const f = { accent: 1760, beat: 1100, sub: 760 }[type] || 1100;
  const peak = { accent: 0.9, beat: 0.6, sub: 0.32 }[type] * vol;
  o.type = 'triangle';
  o.frequency.setValueAtTime(f, when);
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  o.connect(g).connect(master);
  o.start(when);
  o.stop(when + 0.07);
  return o;
}

// Bordón sostenido (pad suave con dos osciladores por nota). Devuelve una función para apagarlo.
export function drone(midis, vol = 0.18) {
  ensure();
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.6);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1400;
  lp.connect(g).connect(master);
  const oscs = [];
  midis.forEach((m) => {
    const f = 440 * 2 ** ((m - 69) / 12);
    [[-4, 'sawtooth'], [4, 'triangle']].forEach(([det, type]) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = det;
      const og = ctx.createGain();
      og.gain.value = 0.5 / midis.length;
      o.connect(og).connect(lp);
      o.start();
      oscs.push(o);
    });
  });
  return () => {
    const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    oscs.forEach((o) => o.stop(t + 0.45));
  };
}

// ---------------------------------------------------------------- ejemplos de Teoría: piano, pad y base
// Como pidió el autor: escalas y acordes con notas de piano sin pedal; para improvisar sobre un acorde, el acorde
// como pad; una base, con metrónomo y cada acorde a piano. Todo lo que suena acá se corta con hush().
// Piano grabado: Salamander Grand Piano V3, de Alexander Holm (CC BY 3.0). Una muestra cada tres semitonos, de Do2 a
// Do6: cada tecla usa la más cercana, así que ninguna se corre más de un semitono. Mientras cargan, o si no se pueden
// leer, suena un piano sintetizado.
const PIANO_NOTES = Array.from({ length: 17 }, (_, k) => 36 + 3 * k);
const PIANO_LEVEL = 2; // las muestras están grabadas más bajo que las de guitarra
const pianoBuf = new Map();
let pianoLoading = null;
const live = new Set(); // fuentes y osciladores programados
const marks = new Set(); // avisos programados (compás que suena)
const keep = n => trackSource(live, n);

// Se decodifica sin abrir la salida de audio, así puede cargarse al entrar a una sección, antes del primer toque.
export function preloadPiano() {
  pianoLoading ||= (async () => {
    const decoder = new OfflineAudioContext(2, 1, 44100);
    const all = await Promise.all(PIANO_NOTES.map(async (m) =>
      [m, await decoder.decodeAudioData(await sampleBytes(`piano/${m}`, new URL(`samples/piano/${m}.mp3`, import.meta.url)))]));
    all.forEach(([m, buf]) => pianoBuf.set(m, buf));
  })().catch((e) => { console.warn('Sin las muestras de piano, uso el sintetizado', e); });
  return pianoLoading;
}

let pianoWave = null;
function wave() {
  if (pianoWave) return pianoWave;
  const N = 18;
  const re = new Float32Array(N + 1);
  const im = new Float32Array(N + 1);
  for (let n = 1; n <= N; n++) im[n] = n === 1 ? 1 : 0.55 / n ** 1.25;
  pianoWave = ctx.createPeriodicWave(re, im);
  return pianoWave;
}

// Una tecla de piano: suena desde when y se suelta en when + dur. Sin pedal: al soltarla, el apagador la corta.
export function pianoAt(midi, when, dur = 0.5, gain = 0.75) {
  ensure();
  preloadPiano();
  const g = ctx.createGain();
  g.connect(master);
  const off = when + Math.max(0.08, dur);
  if (pianoBuf.size) {
    let best = null;
    pianoBuf.forEach((_, m) => { if (best === null || Math.abs(m - midi) < Math.abs(best - midi)) best = m; });
    const src = ctx.createBufferSource();
    src.buffer = pianoBuf.get(best);
    src.playbackRate.value = 2 ** ((midi - best) / 12);
    g.gain.setValueAtTime(gain * PIANO_LEVEL, when);
    g.gain.setTargetAtTime(0, off, 0.06);
    src.connect(g);
    src.start(when);
    src.stop(off + 0.5);
    return keep(src);
  }
  const f = 440 * 2 ** ((midi - 69) / 12);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.6;
  lp.frequency.setValueAtTime(Math.min(16000, f * 10), when);
  lp.frequency.setTargetAtTime(Math.min(9000, f * 2.6), when + 0.01, 0.4); // el brillo del golpe se apaga
  lp.connect(g);
  const ring = 2.4 * 2 ** (-(midi - 48) / 24); // las notas graves duran más
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(gain, when + 0.005);
  g.gain.setTargetAtTime(gain * 0.4, when + 0.005, 0.15);
  g.gain.setTargetAtTime(0.0001, when + 0.3, ring);
  g.gain.setTargetAtTime(0, off, 0.06);
  [-3, 3].forEach((det) => {
    const o = ctx.createOscillator();
    o.setPeriodicWave(wave());
    o.frequency.value = f;
    o.detune.value = det;
    const og = ctx.createGain();
    og.gain.value = 0.5;
    o.connect(og).connect(lp);
    o.start(when);
    o.stop(off + 0.5);
    keep(o);
  });
  return null;
}
// Acorde de piano: todas las notas juntas, sueltas al mismo tiempo
export function pianoChordAt(midis, when, dur = 1.6) {
  const gain = 0.75 / Math.sqrt(midis.length);
  [...midis].sort((a, b) => a - b).forEach((m, i) => pianoAt(m, when + i * 0.004, dur, gain));
}
// Pad: el acorde sostenido, con entrada y salida suaves
export function padAt(midis, when, dur, vol = 0.4) {
  ensure();
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(vol, when + 0.45);
  g.gain.setTargetAtTime(0, when + dur, 0.35);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1300;
  lp.connect(g).connect(master);
  midis.forEach((m) => {
    const f = 440 * 2 ** ((m - 69) / 12);
    [[-7, 'sawtooth'], [7, 'sawtooth'], [0, 'triangle']].forEach(([det, type]) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = det;
      const og = ctx.createGain();
      og.gain.value = 0.4 / midis.length;
      o.connect(og).connect(lp);
      o.start(when);
      o.stop(when + dur + 2);
      keep(o);
    });
  });
}
// Corta todo lo que programaron las funciones de esta parte
export function hush() {
  live.forEach((n) => { try { n.stop(); } catch {} });
  live.clear();
  marks.forEach(clearTimeout);
  marks.clear();
}
const start = () => { hush(); ensure(); preloadPiano(); return ctx.currentTime + 0.06; };

// Notas (escala, intervalo, arpegio) o acordes (listas de notas) uno tras otro, a piano sin pedal: cada uno se
// suelta cuando entra el siguiente. Devuelve la duración en segundos.
export function pianoSeq(items, { step = 0.45 } = {}) {
  const t0 = start();
  const last = items.length - 1;
  const end = Math.max(step, Array.isArray(items[last]) ? 1.6 : 0.9); // la última queda apretada un poco más
  items.forEach((m, i) => {
    const dur = i === last ? end : step - 0.03;
    if (Array.isArray(m)) pianoChordAt(m, t0 + i * step, dur);
    else pianoAt(m, t0 + i * step, dur);
  });
  return last * step + end + 0.3;
}
export function pianoChord(midis, { dur = 1.6 } = {}) {
  pianoChordAt(midis, start(), dur);
  return dur + 0.3;
}
// Improvisar sobre un acorde: el acorde suena como pad y las notas, a piano, por encima
export function overPad(chord, notes, { step = 0.32 } = {}) {
  const t0 = start();
  const lead = 0.9;
  const total = lead + notes.length * step + 0.8;
  padAt(chord, t0, total);
  notes.forEach((m, i) => pianoAt(m, t0 + lead + i * step, i === notes.length - 1 ? 0.8 : step - 0.03, 0.7));
  return total + 0.4;
}
// Base: metrónomo en cada tiempo y, en cada compás, sus acordes a piano. bars: [[notas del acorde, ...], ...]
export function base(bars, { bpm = 90, beats = 4, onBar = () => {}, at = null } = {}) {
  const t0 = at ?? start();
  const beat = 60 / bpm;
  const bar = beat * beats;
  bars.forEach((chords, b) => {
    const at = t0 + b * bar;
    for (let k = 0; k < beats; k++) keep(clickAt(at + k * beat, k === 0 ? 'accent' : 'beat', 0.7));
    const each = bar / chords.length;
    chords.forEach((c, j) => pianoChordAt(c, at + j * each, each - 0.06));
    scheduleMark(marks, at, () => onBar(b));
  });
  const total = bars.length * bar;
  scheduleMark(marks, t0 + total, () => onBar(null));
  return total;
}
