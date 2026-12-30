// Qué suena en Teoría, según el pedido del autor:
//   escalas y acordes → notas de piano sin pedal · improvisar sobre un acorde → el acorde como pad
//   una base → metrónomo y cada acorde a piano
// Usa un AudioContext de mentira que anota lo programado. Lo llama verificar.mjs, después de preparar window.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const log = [];
const param = () => { const p = { value: 0, off: null, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} };
  p.setTargetAtTime = (v, at) => { if (v === 0) p.off = at; };
  return p; };
const node = (kind) => {
  const n = { kind, gain: param(), frequency: param(), detune: param(), Q: param(), playbackRate: param(),
    connect: (to) => (n.to = to), setPeriodicWave() { n.type = 'piano'; }, start: (at) => log.push({ n, at }), stop: (at) => { n.end ??= at; } };
  return n;
};
class FakeContext {
  currentTime = 0; sampleRate = 44100; state = 'running'; destination = node('salida');
  createGain = () => node('gain');
  createBufferSource = () => node('muestra');
  createOscillator = () => node('osc');
  createBiquadFilter = () => node('filtro');
  createDynamicsCompressor = () => node('compresor');
  createPeriodicWave = () => ({});
  decodeAudioData = async (x) => x;
}
Object.assign(window, { AudioContext: FakeContext });
globalThis.OfflineAudioContext = FakeContext;
globalThis.fetch = async (url) => {
  assert.ok(existsSync(new URL(url)), 'Falta la muestra ' + url);
  return { ok: true, arrayBuffer: async () => ({ url: String(url) }) };
};

const audio = await import('./audio.js');
await audio.preloadPiano();
// Escucha un ejemplo y devuelve las familias de sonido y las teclas de piano: [instante, soltada]
function hear(play) {
  log.length = 0;
  play();
  const release = (n) => { for (let g = n.to; g; g = g.to) if (g.gain?.off != null) return g.gain.off; };
  const kinds = new Set(), keys = [];
  for (const { n, at } of log) {
    if (n.kind === 'muestra') {
      assert.match(n.buffer.url, /\/samples\/piano\/\d+\.mp3$/, 'Suena otra muestra: ' + n.buffer.url);
      assert.ok(Math.abs(Math.log2(n.playbackRate.value) * 12) < 1.01, 'Una tecla se corre más de un semitono');
      kinds.add('piano'); keys.push([at, release(n)]);
    } else kinds.add(n.end - at < 0.1 ? 'clic' : 'pad');
  }
  return { kinds: [...kinds].sort().join(' + '), keys };
}
// Sin pedal: ninguna tecla sigue apretada cuando entra la siguiente
function dry(keys, where) {
  const times = [...new Set(keys.map(([at]) => Math.round(at * 50) / 50))].sort((a, b) => a - b);
  for (const [at, off] of keys) {
    const next = times.find((t) => t > at + 0.05);
    assert.ok(next === undefined || off <= next + 0.02, 'Con pedal: ' + where);
  }
}

const { EXERCISES } = await import('./teoria-gen.js');
const PAD = new Set(['Blues menor', 'Blues mayor', 'Primera versión', 'Vocabulario expandido', 'Extensiones', 'Dominante a menor', 'Problema y solución']);
const seen = new Map();
for (const [id, ex] of Object.entries(EXERCISES)) {
  const cfg = structuredClone(ex.defaults);
  for (const s of ex.settings) if (s.multi) cfg[s.key] = s.options.map(([k]) => k);
  const make = ex.make(cfg);
  for (let i = 0; i < 400; i++) {
    const q = make();
    if (!q) continue;
    const kicker = typeof q.kicker === 'function' ? q.kicker() : q.kicker;
    const where = `${id} · ${kicker}`;
    const want = PAD.has(kicker) ? 'pad + piano' : kicker === 'Enlace modal' ? 'clic + piano' : 'piano';
    assert.ok(q.sound, 'Sin ejemplo sonoro: ' + where);
    for (const f of ['listen', 'listenAlt', 'sound']) if (q[f]) {
      const { kinds, keys } = hear(() => q[f](q.listenButtons?.at(-1)?.[1]));
      assert.equal(kinds, want, `${where} (${f})`);
      dry(keys, where);
    }
    seen.set(where, want);
  }
}
// Los ejemplos de los textos usan estas mismas cuatro funciones (pilares-view.js)
assert.equal(hear(() => audio.pianoSeq([60, 62, 64])).kinds, 'piano');
assert.equal(hear(() => audio.pianoSeq([[60, 64, 67]])).kinds, 'piano');
assert.equal(hear(() => audio.overPad([48, 52, 55], [60, 64])).kinds, 'pad + piano');
const bars = hear(() => audio.base([[[48, 52, 55]], [[53, 57, 60]]]));
assert.equal(bars.kinds, 'clic + piano');
dry(bars.keys, 'base');
audio.hush();

// Arpegios: sin la tríada disminuida, ni en la Biblioteca ni en Técnica
const { catalog } = await import('./buscar.js');
assert.ok(catalog().every((x) => !/^#\/info\/arpegio\/\d+\/dim$/.test(x.href)));
const tecnica = readFileSync(new URL('./tecnica.js', import.meta.url), 'utf8');
for (const list of ['PROGRAM_CHORDS', 'FIXED']) {
  const code = tecnica.match(new RegExp(`const ${list} = ([\\s\\S]*?);\\n`))[1];
  assert.doesNotMatch(code, /'dim'/, list);
}
console.log(seen.size, 'tipos de pregunta de Teoría suenan como pidió el autor; Arpegios, sin la tríada disminuida.');
