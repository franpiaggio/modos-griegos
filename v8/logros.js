// Capítulos y logros de la v8: el programa "Pilares" (seis pilares y el proyecto final).
// Cada pilar se completa con su desafío (80 % o más). El Pilar 5 (técnica, en paralelo) y el proyecto final
// se completan marcando como hechas todas sus tareas. Las actividades y ejercitaciones de los demás pilares
// también se marcan, pero no frenan el avance: muestran el progreso de la práctica con la guitarra.
import { store, prefs } from './ui.js';
import { SCALES, CHORDS } from './theory.js';
import { PILARES, tasksOf } from './pilares.js';
import { EXERCISES as TEC } from './tecnica-ejercicios.js';

export const PASS = 80;

// Desafío de cada pilar: mezcla de generadores (teoria-gen.js y pilares-gen.js) con su configuración.
const CHALLENGE = {
  p1: [['pentas', {}], ['escalas', { tipos: ['penta-mayor', 'penta-menor', 'blues'], raices: 'nat' }]],
  p2: [['acordes', { modo: ['armar', 'identificar'], niveles: ['triadas', 'septimas'], raices: 'nat' }], ['blues', { tipo: ['compas', 'tocar'] }]],
  p3: [['escalas', { tipos: ['jonico', 'eolico', 'menor-armonica'], raices: 'nat' }], ['grados', { tipo: ['grado', 'tonalidad'], escalas: 'basico', orden: 'ordenada', raices: 'nat' }], ['funciones', { tipo: ['cifrar', 'grado'], tonos: ['mayor'], raices: 'nat' }], ['secundarios', { tipo: ['cifrar', 'resuelve'], raices: 'nat' }]],
  p4: [['modos', {}], ['escalas', { tipos: ['modos'], raices: 'nat' }]],
  p6: [['extensiones', {}], ['blues', { tipo: ['menor', 'mayor'] }]],
};
// Práctica (Teoría) que corresponde a cada pilar
const LESSONS = { p1: ['pentas', 'escalas'], p2: ['acordes', 'blues'], p3: ['escalas', 'grados', 'funciones', 'secundarios', 'oido-funcional'], p4: ['modos', 'grados'], p6: ['extensiones', 'blues'] };
// Qué escalas y arpegios de Información presenta cada pilar
const INFO = {
  p1: { scales: ['penta-mayor', 'penta-menor', 'blues', 'blues-mayor'] },
  p2: { chords: ['mayor', 'menor', '7', 'm7b5'] },
  p3: { scales: ['jonico', 'eolico', 'menor-armonica'], chords: ['maj7', 'm7', 'dim7'] },
  p4: { scales: ['dorico', 'frigio', 'lidio', 'mixolidio', 'locrio'] },
  p6: { scales: ['frigio-dom'] },
};

// Tareas del Pilar 5: un ítem por ejercicio técnico (se marca cuando está incorporado a la rutina)
export const tecTasks = () => ({ id: 'p5-tecnica', title: 'Ejercicios incorporados a la rutina', items: (TEC || []).map((e) => e.name) });
export const chapterTasks = (c) => (c.id === 'p5' ? [tecTasks()] : tasksOf(c.pl));
export const taskTotal = (c) => chapterTasks(c).reduce((a, t) => a + t.items.length, 0);

export const CHAPTERS = PILARES.map((pl) => ({
  id: pl.id, n: pl.n, title: pl.title, short: pl.short, desc: pl.desc, check: !!pl.check, parallel: !!pl.parallel, pl,
  challenge: CHALLENGE[pl.id] || null,
  lessons: LESSONS[pl.id] || [],
  info: INFO[pl.id] || {},
}));
export const chapterById = (id) => CHAPTERS.find((c) => c.id === id);

// ---------------------------------------------------------------- progreso
const done = () => store.get('cap.done', {});
export const isFree = () => prefs.libre === 'on';
export const isChapterDone = (id) => !!done()[id];
export const chapterResult = (id) => done()[id] || null;
// El Pilar 5 es paralelo: está abierto desde el inicio y no frena a los demás.
export const prevGate = (c) => [...CHAPTERS].slice(0, c.n - 1).reverse().find((x) => !x.parallel) || null;
export const nextGate = (c) => (c.parallel ? null : CHAPTERS.slice(c.n).find((x) => !x.parallel) || null);
export function isUnlocked(id) {
  const c = chapterById(id);
  if (!c) return false;
  if (c.n === 1 || c.parallel || isFree()) return true;
  const p = prevGate(c);
  return !p || isChapterDone(p.id);
}
export const doneCount = () => CHAPTERS.filter((c) => isChapterDone(c.id)).length;
export const nextChapter = () => CHAPTERS.find((c) => !c.parallel && !isChapterDone(c.id)) || CHAPTERS.find((c) => !isChapterDone(c.id)) || null;

// Capítulo que presenta un ítem de Información (o null)
export function chapterForInfo(kind, typeId) {
  if (kind === 'escala') return CHAPTERS.find((c) => c.info.scales?.includes(typeId)) || null;
  return CHAPTERS.find((c) => c.info.chords?.includes(typeId)) || null;
}
export function unlockedInfo(kind, typeId) {
  // Información es libre: la progresión vive solo en Capítulos
  return { ok: true, chapter: chapterForInfo(kind, typeId) };
}
export function infoItems(c) {
  const out = [];
  SCALES.forEach((s) => { if (c.info.scales?.includes(s.id)) out.push({ kind: 'escala', id: s.id, name: s.name }); });
  CHORDS.forEach((ch) => { if (c.info.chords?.includes(ch.id)) out.push({ kind: 'arpegio', id: ch.id, name: ch.name }); });
  return out;
}

// ---------------------------------------------------------------- logros
export const LOGROS = [
  { id: 'primer-desafio', title: 'Primer desafío', desc: 'Terminaste tu primer desafío.' },
  { id: 'aprobado', title: 'Primer pilar', desc: 'Completaste un pilar.' },
  { id: 'racha-5', title: 'Racha de 5', desc: '5 respuestas bien seguidas en un desafío.' },
  { id: 'perfecto', title: 'Sesión perfecta', desc: '100 % en un desafío.' },
  { id: 'practica', title: 'Con la guitarra', desc: 'Marcaste 10 actividades o ejercitaciones como hechas.' },
  { id: 'diapason', title: 'Diapasón a la vista', desc: 'Completaste los pilares 1 y 2.' },
  { id: 'escalas', title: 'Escalas a mano', desc: 'Completaste los pilares 3 y 4.' },
  { id: 'tecnica', title: 'Rutina técnica', desc: 'Incorporaste todos los ejercicios del Pilar 5.' },
  { id: 'extensiones', title: 'Extensiones', desc: 'Completaste el Pilar 6.' },
  { id: 'todos', title: 'Programa completo', desc: 'Completaste los seis pilares y el proyecto final.' },
];
export const earned = () => store.get('cap.logros', {});
export function award(id) {
  const all = earned();
  if (all[id]) return false;
  all[id] = Date.now();
  store.set('cap.logros', all);
  return true;
}
function chapterLogros(give) {
  const has = (...ids) => ids.every(isChapterDone);
  give('aprobado', doneCount() > 0);
  give('diapason', has('p1', 'p2'));
  give('escalas', has('p3', 'p4'));
  give('tecnica', has('p5'));
  give('extensiones', has('p6'));
  give('todos', doneCount() === CHAPTERS.length);
}

// Registra el resultado de un desafío. Devuelve { passed, firstPass, newLogros, unlocked }
export function recordChallenge(id, pct, bestStreak) {
  const c = chapterById(id);
  const all = done();
  const prev = all[id];
  const passed = pct >= PASS;
  const t = store.get('cap.tries', {});
  t[id] = { best: Math.max(t[id]?.best || 0, pct), last: pct, n: (t[id]?.n || 0) + 1 };
  store.set('cap.tries', t);
  const ng = nextGate(c);
  const wasNextLocked = !!ng && !isUnlocked(ng.id);
  if (passed) {
    all[id] = { best: Math.max(prev?.best || 0, pct), t: prev?.t || Date.now() };
    store.set('cap.done', all);
  }
  const fresh = [];
  const give = (lid, cond) => { if (cond && award(lid)) fresh.push(LOGROS.find((l) => l.id === lid)); };
  give('primer-desafio', true);
  chapterLogros(give);
  give('racha-5', bestStreak >= 5);
  give('perfecto', pct === 100);
  const unlocked = passed && wasNextLocked && isUnlocked(ng.id) ? ng : null;
  return { passed, firstPass: passed && !prev, newLogros: fresh, unlocked };
}
export const tries = (id) => store.get('cap.tries', {})[id] || null;

// ---------------------------------------------------------------- tareas (actividades y ejercitaciones)
// tasks: { [id de la tarea]: [índices hechos] }
export const taskDone = (taskId) => new Set(store.get('pl.tasks', {})[taskId] || []);
export const chapterTaskCount = (c) => chapterTasks(c).reduce((a, t) => a + taskDone(t.id).size, 0);
const totalDone = () => Object.values(store.get('pl.tasks', {})).reduce((a, l) => a + l.length, 0);
export function toggleTask(chId, taskId, i, on) {
  const c = chapterById(chId);
  const all = store.get('pl.tasks', {});
  const set = new Set(all[taskId] || []);
  if (on) set.add(i); else set.delete(i);
  all[taskId] = [...set].sort((a, b) => a - b);
  store.set('pl.tasks', all);
  const fresh = [];
  const give = (lid, cond) => { if (cond && award(lid)) fresh.push(LOGROS.find((l) => l.id === lid)); };
  give('practica', totalDone() >= 10);
  const count = chapterTaskCount(c);
  const total = taskTotal(c);
  if (!c.check) return { count, total, complete: false, firstPass: false, newLogros: fresh, unlocked: null };
  // capítulos por tareas: con todas hechas el capítulo queda completo
  const ng = nextGate(c);
  const wasNextLocked = !!ng && !isUnlocked(ng.id);
  const doneMap = done();
  const complete = total > 0 && count === total;
  const firsts = store.get('cap.first', {});
  const firstPass = complete && !firsts[chId];
  if (firstPass) { firsts[chId] = Date.now(); store.set('cap.first', firsts); }
  if (complete && !doneMap[chId]) doneMap[chId] = { best: 100, t: Date.now() };
  if (!complete && doneMap[chId]) delete doneMap[chId];
  store.set('cap.done', doneMap);
  if (complete) chapterLogros(give);
  const unlocked = complete && wasNextLocked && isUnlocked(ng.id) ? ng : null;
  return { complete, firstPass, newLogros: fresh, unlocked, count, total };
}
