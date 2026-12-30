// Motor de ejercicios de teoría: sesión de N preguntas, entrada de notas / opciones, corrección y resumen.
// Una pregunta es:
// { kicker, prompt(), sub?(), kind: 'notes'|'choice'|'multi',
//   slots, given?: [nota fija al inicio], ordered: bool,      (notes)
//   options: [{id, label()}]                                   (choice / multi)
//   answer: [notas] | id | [ids], check?(resp) -> {ok, msg?},
//   answerText(), explain(), listen?() (suena antes de responder), sound?() (suena al corregir) }
import { LETTERS, LATIN, note, noteName, notePc, sameNote } from './theory.js';
import * as Gt from './guitar.js';
import { prefs, store, esc, ICON } from './ui.js';
import * as motion from './motion.js';
import { hush } from './audio.js';

const val = (x) => (typeof x === 'function' ? x() : x ?? '');
export const N = (n) => noteName(n, prefs.notation);
export const NL = (list) => list.map(N).join(' ');
const ACCS = [[-2, 'bb', '𝄫'], [-1, 'b', '♭'], [0, '', '♮'], [1, '#', '♯'], [2, '##', '𝄪']];
const shortKey = (key) => `<kbd aria-hidden="true">${key}</kbd>`;
const enterKey = shortKey('Enter');
const replayKey = shortKey('R');

// ---------------------------------------------------------------- estadísticas
export function stats(id) { return store.get('teoria.stats', {})[id] || null; }
// Los ejemplos incluyen funciones de audio y gráficos. No se serializan ni afectan la nota.
const practiceErrors = new Map();
export function pendingReview(id) { return practiceErrors.get(id); }
function saveStats(id, pct) {
  const all = store.get('teoria.stats', {});
  const s = all[id] || { best: 0, sessions: 0, history: [] };
  s.best = Math.max(s.best, pct);
  s.last = pct;
  s.sessions += 1;
  s.history = [...s.history, { t: Date.now(), pct }].slice(-30);
  all[id] = s;
  store.set('teoria.stats', all);
}

// ---------------------------------------------------------------- corrección de notas
export function checkNotes(q, resp) {
  if (q.check) return q.check(resp);
  const want = q.answer;
  if (resp.length !== want.length) return { ok: false, msg: `Faltan notas: son ${want.length}.` };
  const eq = q.ordered
    ? resp.every((n, i) => sameNote(n, want[i]))
    : resp.every((n) => want.some((w) => sameNote(w, n))) && new Set(resp.map((n) => n.l * 10 + n.a)).size === resp.length;
  if (eq) return { ok: true };
  // ¿mismas alturas pero otra escritura?
  const pcs = (l) => l.map(notePc);
  const samePitch = q.ordered
    ? pcs(resp).every((p, i) => p === notePc(want[i]))
    : pcs(resp).every((p) => pcs(want).includes(p)) && new Set(pcs(resp)).size === want.length;
  if (samePitch) return { ok: false, msg: 'Suena igual, pero está mal escrito: cada grado usa su propia letra (enarmonía).' };
  return { ok: false };
}

// ---------------------------------------------------------------- sesión
export class Session {
  constructor(el, { id, title, back, gen, count = 10, onExit, onFinish, headerExtra = '', exitLabel = 'Volver', review }) {
    Object.assign(this, { el, id, title, back, gen, count, onExit, onFinish, headerExtra, exitLabel });
    this.sessionSize = count;
    this.originalScore = review?.score;
    this.restart(review?.mistakes?.length ? review.mistakes : null);
  }
  // Un repaso vuelve a usar las preguntas originales, con sus ejemplos sonoros y diagramas.
  restart(review = null) {
    this.review = review;
    this.count = review ? review.length : this.sessionSize;
    this.outcomes = [];
    this.i = 0;
    this.right = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.mistakes = [];
    this.wrongAnswers = [];
    this.done = false;
    this.next();
  }
  next() {
    this.stopAudio();
    if (this.i >= this.count) return this.finish();
    let q = this.review?.[this.i];
    for (let k = 0; k < 40 && !q; k++) {
      q = this.gen();
      // evita repetir la misma pregunta seguida
      if (q && this.q && val(q.prompt) === val(this.q.prompt) && (!q.listen || q.answer === this.q.answer) && k < 39) q = null;
    }
    this.q = q;
    this.track = 'main';
    this.resp = q.given ? [...q.given] : [];
    this.sel = new Set();
    this.editing = null;
    this.acc = 0;
    this.result = null;
    this.render();
    if (this.i > 0) motion.nextCard(this.el.querySelector('.q-card'));
    if (q.listen) this.schedule(250);
    this.showQuestion();
  }
  // Una sola reproducción pendiente. Cambiar de ejemplo o avanzar corta el anterior.
  schedule(delay) {
    this.timer = setTimeout(() => {
      if (this.el.isConnected && !this.el.closest('[hidden]')) this.play(this.track);
    }, delay);
  }
  play(track) {
    clearTimeout(this.timer);
    this.track = track;
    const q = this.q;
    const duration = track === 'answer' ? q.sound() : track === 'main' ? q.listen() : q.listenAlt(track);
    if (!this.loop) return;
    // La cadencia, la nota aislada y algunos acordes no devuelven su duración.
    const seconds = Number.isFinite(duration) ? duration : track === 'main' ? 4.6 : track === 'nota' ? 1.35 : 1.9;
    this.schedule(seconds * 1000 + 500);
    this.paintLoop();
  }
  stopAudio() {
    clearTimeout(this.timer);
    hush();
    if (this.loop) {
      this.loop = false;
      this.paintLoop();
    }
  }
  loopButton() {
    return '<button class="plain sm q-loop" data-loop aria-pressed="false" aria-label="Repetir audio en bucle" title="Repetir sin límite"><span aria-hidden="true">∞</span> Bucle</button>';
  }
  paintLoop() {
    this.el.querySelectorAll('[data-loop]').forEach((b) => {
      b.setAttribute('aria-pressed', !!this.loop);
      b.title = this.loop ? 'Parar el bucle (Esc)' : 'Repetir sin límite';
    });
    this.el.querySelectorAll('[data-listen], [data-sound]').forEach((b) => {
      b.classList.toggle('repeating', !!this.loop && (b.dataset.listen || 'answer') === this.track);
    });
  }
  showQuestion() {
    // Al avanzar desde una corrección larga, volver a mostrar el encabezado de la pregunta.
    const top = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0;
    if (this.el.getBoundingClientRect().top < top) this.el.scrollIntoView({ block: 'start' });
  }
  // ---- render
  render() {
    if (this.done) return this.renderSummary();
    const q = this.q;
    const progress = Array.from({ length: this.count }, (_, k) => {
      const status = this.outcomes[k] ?? (k === this.i ? 'current' : '');
      return `<i class="${status}"></i>`;
    }).join('');
    const active = document.activeElement;
    const keep = this.el.contains(active) && active.matches(':focus-visible:is([data-acc],[data-l],[data-o],[data-del])') ? active : null;
    this.el.innerHTML = `
      <div class="q-head">
        <div class="q-meta"><span aria-live="polite">${this.review ? 'Repaso' : 'Pregunta'} <b>${this.i + 1}</b> de ${this.count}</span><span>${this.right} ${this.right === 1 ? 'acierto' : 'aciertos'}${this.streak > 1 ? ` · racha de ${this.streak}` : ''}</span></div>
        <div class="q-progress" role="progressbar" aria-label="Preguntas respondidas" aria-valuemin="0" aria-valuemax="${this.count}" aria-valuenow="${this.outcomes.length}">${progress}</div>
      </div>
      <article class="q-card ${this.result ? (this.result.ok ? 'is-ok' : 'is-bad') : ''}">
        <div class="q-kicker">${esc(val(q.kicker))}</div>
        <h2 class="q-prompt">${val(q.prompt)}</h2>
        ${q.sub ? `<p class="q-sub">${val(q.sub)}</p>` : ''}
        ${q.listen ? `<div class="q-listen">${(q.listenButtons || [['Escuchar', 'main']]).map(([t, k]) => `<button class="plain sm" data-listen="${k}" ${!this.result && k === 'main' ? 'aria-keyshortcuts="R"' : ''}>${ICON.sound}<span>${t}</span>${!this.result && k === 'main' ? replayKey : ''}</button>`).join('')}${!this.result || !q.sound ? this.loopButton() : ''}</div>` : ''}
        <div class="q-input">${this.inputHtml()}</div>
        ${this.result ? this.feedbackHtml() : ''}
      </article>`;
    this.bind();
    if (keep && !this.result) {
      const name = Object.keys(keep.dataset)[0];
      this.el.querySelector(`[data-${name}="${CSS.escape(keep.dataset[name])}"]`)?.focus({ preventScroll: true });
    }
  }
  inputHtml() {
    const q = this.q;
    const locked = !!this.result;
    if (q.kind === 'notes') {
      const slots = Array.from({ length: q.slots }, (_, i) => {
        const n = this.resp[i];
        const fixed = q.given && i < q.given.length;
        let cls = 'slot' + (n ? ' full' : '') + (fixed ? ' fixed' : '') + (i === (this.editing ?? this.resp.length) && !locked ? ' cur' : '');
        if (n && !fixed && !locked) return `<button class="${cls}" data-edit="${i}" aria-label="Cambiar nota ${i + 1}, ${esc(N(n))}" aria-pressed="${i === this.editing}" title="Tocá para cambiar esta nota">${esc(N(n))}</button>`;
        if (locked && n && (this.result.ok || q.ordered)) cls += this.result.ok || sameNote(n, q.answer[i]) ? ' good' : ' wrong';
        else if (locked && n) {
          const duplicate = this.resp.slice(0, i).some((other) => sameNote(other, n));
          cls += !duplicate && q.answer.some((w) => sameNote(w, n)) ? ' good' : ' wrong';
        }
        return `<span class="${cls}">${n ? esc(N(n)) : ''}</span>`;
      }).join('');
      const names = prefs.notation === 'latin' ? LATIN : LETTERS;
      return `<div class="slots" style="--n:${q.slots}" aria-live="polite">${slots}</div>
        ${locked ? '' : `<div class="pad">
          <div class="accs" role="group" aria-label="Alteración">${ACCS.map(([a, , g]) => {
            const label = ['Doble bemol','Bemol','Natural','Sostenido','Doble sostenido'][a + 2];
            return `<button data-acc="${a}" class="${a === this.acc ? 'on' : ''}" aria-label="${label}" aria-pressed="${a === this.acc}" title="${label} (${['--','-','=','#','##'][a + 2]})">${g}</button>`;
          }).join('')}</div>
          <div class="letters">${names.map((t, l) => `<button data-l="${l}" aria-keyshortcuts="${LETTERS[l]}">${t}${t !== LETTERS[l] ? shortKey(LETTERS[l]) : ''}</button>`).join('')}</div>
          <div class="pad-act"><button class="plain sm" data-del ${this.resp.length <= (q.given?.length || 0) ? 'disabled' : ''}>${ICON.undo}<span>${this.editing == null ? 'Borrar' : 'Cancelar'}</span></button><button class="primary" data-check ${this.resp.length < q.slots || this.editing != null ? 'disabled' : ''}>Comprobar ${enterKey}</button></div>
        </div>`}`;
    }
    const multi = q.kind === 'multi';
    const ans = multi ? new Set(q.answer) : new Set([q.answer]);
    const chips = q.options.map((o, k) => {
      let cls = 'opt';
      const selected = this.sel.has(o.id);
      if (selected) cls += ' on';
      let mark = '';
      if (locked) {
        const valid = this.result.ok ? selected : ans.has(o.id);
        if (valid) cls += ' good';
        else if (selected) cls += ' wrong';
        if (selected || valid) mark = (valid ? ICON.check : ICON.x) + `<span class="sr">${valid ? 'Correcta' : 'Incorrecta'}</span>`;
      }
      const key = k < 9 && !locked ? k + 1 : '';
      return `<button class="${cls}" data-o="${esc(o.id)}" ${locked ? 'disabled' : ''} aria-pressed="${selected}" ${key ? `aria-keyshortcuts="${key}"` : ''}>${key ? shortKey(key) : ''}${mark}<span>${val(o.label)}</span></button>`;
    }).join('');
    return `<div class="opts ${q.wide ? 'wide' : ''}">${chips}</div>${multi && !locked ? `<div class="pad-act"><span class="hint-s">Elegí todas las que correspondan</span><button class="primary" data-check ${this.sel.size ? '' : 'disabled'}>Comprobar ${enterKey}</button></div>` : ''}`;
  }
  feedbackHtml() {
    const q = this.q;
    const r = this.result;
    return `<div class="fb ${r.ok ? 'ok' : 'bad'}" role="status">
      <div class="fb-head">${r.ok ? ICON.check : ICON.x}<b>${r.ok ? 'Correcto' : 'Incorrecto'}</b>${r.ok ? '' : `<span>La respuesta es <b>${val(q.answerText)}</b></span>`}</div>
      ${r.msg ? `<p class="fb-msg">${r.msg}</p>` : ''}
      <p class="fb-exp">${val(q.explain)}</p>
      ${this.answerNeck()}
      <div class="fb-act">${q.sound ? `<div class="q-audio"><button class="plain sm" data-sound aria-keyshortcuts="R">${ICON.sound}<span>Escuchar</span>${replayKey}</button>${this.loopButton()}</div>` : '<span></span>'}<button class="primary" data-next>${this.i + 1 >= this.count ? 'Ver resultado' : 'Siguiente'} ${enterKey}</button></div>
    </div>`;
  }
  // La respuesta en el mástil: cada pregunta puede traer su propio gráfico (q.neck); si no, las notas escritas
  // de la respuesta (escalas, acordes, arpegios, intervalos) se ubican en una posición o en la forma del intervalo.
  answerNeck() {
    const q = this.q;
    let svg = '';
    try {
      if (q.neck) svg = val(q.neck);
      else if (q.kind === 'notes' && Array.isArray(q.answer) && q.answer[0]?.l !== undefined) {
        const notes = q.given && q.answer[0] !== q.given[0] && !q.ordered ? [q.given[0], ...q.answer.filter((n) => !(n.l === q.given[0].l && n.a === q.given[0].a))] : q.answer;
        if (notes.length >= 2) svg = Gt.answerNeck(notes, { chordish: /acorde|arpegio|armar/i.test(val(q.kicker) || '') });
      }
    } catch (e) { svg = ''; }
    if (!svg) return '';
    return `<figure class="fb-neck">${svg}<figcaption>En la guitarra${q.neckCap ? `: ${val(q.neckCap)}` : ''}</figcaption></figure>`;
  }
  bind() {
    const el = this.el;
    el.querySelectorAll('[data-listen]').forEach((b) => b.addEventListener('click', () => this.play(b.dataset.listen)));
    el.querySelector('[data-loop]')?.addEventListener('click', () => {
      if (this.loop) return this.stopAudio();
      this.loop = true;
      this.play(this.track);
    });
    this.paintLoop();
    el.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.edit);
      this.editing = this.editing === i ? null : i;
      this.acc = this.resp[this.editing]?.a ?? 0;
      this.render();
      el.querySelector(`[data-edit="${i}"]`).focus({ preventScroll: true });
    }));
    el.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', () => { this.acc = Number(b.dataset.acc); this.render(); }));
    el.querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => this.addNote(Number(b.dataset.l))));
    el.querySelector('[data-del]')?.addEventListener('click', () => this.del());
    el.querySelector('[data-check]')?.addEventListener('click', () => this.submit());
    el.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => this.choose(b.dataset.o)));
    el.querySelector('[data-next]')?.addEventListener('click', () => { this.i += 1; this.next(); });
    el.querySelector('[data-sound]')?.addEventListener('click', () => this.play('answer'));
    if (this.result) el.querySelector('[data-next]')?.focus({ preventScroll: true });
  }
  addNote(l) {
    const index = this.editing ?? this.resp.length;
    if (this.result || index >= this.q.slots) return;
    this.resp[index] = note(l, this.acc);
    this.editing = null;
    this.acc = 0;
    this.render();
    if (this.q.slots === 1) this.submit();
    else if (this.resp.length === this.q.slots) this.el.querySelector('[data-check]')?.focus({ preventScroll: true });
  }
  del() {
    const min = this.q.given ? this.q.given.length : 0;
    if (this.result || this.resp.length <= min) return;
    if (this.editing == null) this.resp.pop();
    this.editing = null;
    this.acc = 0;
    this.render();
  }
  choose(id) {
    if (this.result) return;
    if (this.q.kind === 'multi') {
      this.sel.has(id) ? this.sel.delete(id) : this.sel.add(id);
      return this.render();
    }
    this.sel = new Set([id]);
    this.submit();
  }
  submit() {
    if (this.result) return;
    const q = this.q;
    let r;
    if (q.kind === 'notes') {
      if (this.resp.length < q.slots || this.editing != null) return;
      r = checkNotes(q, this.resp);
    } else if (q.kind === 'multi') {
      if (!this.sel.size) return;
      r = q.check ? q.check([...this.sel]) : { ok: this.sel.size === q.answer.length && q.answer.every((a) => this.sel.has(a)) };
    } else {
      if (!this.sel.size) return;
      const id = [...this.sel][0];
      r = q.check ? q.check(id) : { ok: id === q.answer };
    }
    this.stopAudio();
    this.result = r;
    this.outcomes.push(r.ok ? 'right' : 'wrong');
    if (r.ok) { this.right += 1; this.streak += 1; this.bestStreak = Math.max(this.bestStreak, this.streak); }
    else {
      this.streak = 0;
      this.mistakes.push(q);
      // Conservar también la respuesta elegida al cambiar de notación en el resumen.
      const { resp, sel } = this;
      this.wrongAnswers.push(() => q.kind === 'notes' ? NL(resp) : q.options.filter((o) => sel.has(o.id)).map((o) => val(o.label)).join(', '));
    }
    this.render();
    motion.feedback(this.el.querySelector('.q-card'), r.ok);
    const fb = this.el.querySelector('.fb');
    const rect = fb.getBoundingClientRect();
    if (rect.bottom > window.innerHeight - 80 || rect.top < 0) fb.scrollIntoView({ block: 'start' });
    if (q.sound) this.play('answer');
  }
  finish() {
    this.done = true;
    const pct = Math.round((this.right / this.count) * 100);
    // Un repaso no cambia las estadísticas, la nota del desafío ni los logros.
    if (!this.review) {
      this.originalScore = pct;
      if (!this.onFinish) saveStats(this.id, pct);
      this.extraHtml = this.onFinish?.(pct, this) || '';
    }
    if (!this.onFinish) {
      practiceErrors.set(this.id, { mistakes: this.mistakes, score: this.originalScore, size: this.sessionSize });
    }
    this.renderSummary();
    if (!this.review) this.afterSummary?.(this.el);
  }
  renderSummary() {
    const pct = Math.round((this.right / this.count) * 100);
    const s = this.onFinish || this.review ? null : stats(this.id);
    const quick = this.sessionSize === 3 && !this.onFinish;
    const again = this.onFinish ? 'Nuevo desafío' : quick ? 'Otra prueba' : 'Nueva sesión';
    this.el.innerHTML = `<article class="q-card summary">
      <div class="q-kicker">${this.review ? 'Resultado del repaso' : this.onFinish ? 'Resultado del desafío' : quick ? 'Resultado de la prueba rápida' : 'Resultado de la sesión'}</div>
      <div class="sum-pct"><b>${pct}%</b><span>${this.right} de ${this.count} ${this.count === 1 ? 'respuesta correcta' : 'respuestas correctas'}</span></div>
      <div class="sum-meta">${this.review ? `<span>Resultado original <b>${this.originalScore}%</b></span>` : ''}${s ? `<span>Mejor nota <b>${s.best}%</b></span>` : ''}<span>Mejor racha <b>${this.bestStreak}</b></span>${s ? `<span>Sesiones <b>${s.sessions}</b></span>` : ''}</div>
      <div class="sum-extra">${this.review ? '' : this.extraHtml || ''}</div>
      ${this.mistakes.length ? `<div class="review-act">
        <button class="primary" data-review>${ICON.undo} Repasar ${this.mistakes.length} ${this.mistakes.length === 1 ? 'error' : 'errores'} ${enterKey}</button>
        <span>El repaso conserva tu nota original.</span>
      </div>` : ''}
      <div class="fb-act"><button class="plain" data-exit>${this.exitLabel}</button>
        <button class="${this.mistakes.length ? 'plain' : 'primary'}" data-again>${again}${this.mistakes.length ? '' : enterKey}</button></div>
      ${this.mistakes.length ? `<h2 class="sum-h">Para repasar</h2>
        <ul class="mist">${this.mistakes.map((q, i) => `<li><span>${val(q.prompt)}</span><span class="mist-pair"><span>${ICON.x}<span class="sr">Tu respuesta</span>${this.wrongAnswers[i]()}</span><b>${ICON.check}<span class="sr">Respuesta correcta</span>${val(q.answerText)}</b></span></li>`).join('')}</ul>` : ''}
    </article>`;
    motion.countTo(this.el.querySelector('.sum-pct b'), pct, '%');
    motion.enter(this.el);
    this.el.querySelector('[data-review]')?.addEventListener('click', () => this.restart(this.mistakes));
    this.el.querySelector('[data-again]').addEventListener('click', () => this.restart());
    this.el.querySelector('[data-exit]').addEventListener('click', () => this.onExit?.());
    this.el.querySelector('[data-review], [data-again]').focus({ preventScroll: true });
    this.showQuestion();
  }
  // ---- teclado
  key(e) {
    if (e.defaultPrevented || e.isComposing || e.target?.isContentEditable) return;
    if (e.repeat && e.key !== 'Backspace') {
      if (e.key === 'Enter') e.preventDefault();
      return;
    }
    if (this.done) {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.restart(this.mistakes.length && !e.target?.matches?.('[data-again]') ? this.mistakes : null);
      }
      return;
    }
    const q = this.q;
    if (e.key === 'Escape' && this.loop) {
      e.preventDefault();
      this.stopAudio();
      return;
    }
    if (e.key.toLowerCase() === 'r' && (q.listen || (this.result && q.sound))) {
      e.preventDefault();
      this.play(this.result && q.sound ? 'answer' : 'main');
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (this.result) { this.i += 1; this.next(); } else this.submit();
      return;
    }
    if (this.result) return;
    if (q.kind === 'notes') {
      const k = e.key.toLowerCase();
      const l = 'cdefgab'.indexOf(k);
      if (l >= 0 && e.key.length === 1) { e.preventDefault(); this.addNote(l); }
      else if (e.key === 'Escape' && this.editing != null) { e.preventDefault(); this.del(); }
      else if (e.key === '#') { this.acc = this.acc === 1 ? 2 : 1; this.render(); }
      else if (e.key === '-') { this.acc = this.acc === -1 ? -2 : -1; this.render(); }
      else if (e.key === '=') { this.acc = 0; this.render(); }
      else if (e.key === 'Backspace') { e.preventDefault(); this.del(); }
    } else if (/^[1-9]$/.test(e.key)) {
      const o = q.options[Number(e.key) - 1];
      if (o) { e.preventDefault(); this.choose(o.id); }
    }
  }
}

// ---------------------------------------------------------------- panel de opciones
// groups: [{ key, label, multi?, options: [[value, label]] , min? }]
export function settingsHtml(groups, cfg) {
  return groups.map((g) => `<div class="cfg-row"><span>${g.label}</span><div class="chips" data-key="${g.key}" data-multi="${g.multi ? 1 : 0}">${g.options.map(([v, t]) => {
    const on = g.multi ? cfg[g.key].includes(v) : cfg[g.key] === v;
    return `<button data-v="${esc(v)}" class="${on ? 'on' : ''}" aria-pressed="${on}">${t}</button>`;
  }).join('')}</div></div>`).join('');
}
export function bindSettings(el, groups, cfg, onChange) {
  el.querySelectorAll('.chips').forEach((box) => box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const key = box.dataset.key;
    const g = groups.find((x) => x.key === key);
    const v = typeof g.options[0][0] === 'number' ? Number(b.dataset.v) : b.dataset.v;
    if (g.multi) {
      const has = cfg[key].includes(v);
      if (has && cfg[key].length <= (g.min ?? 1)) return;
      cfg[key] = has ? cfg[key].filter((x) => x !== v) : [...cfg[key], v];
    } else cfg[key] = v;
    onChange();
  }));
}
