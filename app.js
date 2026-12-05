'use strict';
/* Rekenheld (was Tafelheld) — tafels, plussen en minnen oefenen: rustig, hardop, "juf vraagt" en proeftoets. Alles blijft op dit apparaat. */

const VERSION = '5.0';
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = ['#ff5d73', '#ff8a3d', '#f5b400', '#3cb94a', '#17b3a6', '#2f95f0', '#6c63ff', '#a64cf0', '#f0479f', '#e0603a'];
const color = (t) => COLORS[(t - 1) % 10];
const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];

/* ---------------- Bonno (held) ---------------- */
// mood: 'happy' (kijkt), 'cheer' (juicht), 'think' (denkt mee na een foutje)
// Je eigen held: Bonno of Lettie (Team Bonno). Zonder keuze: Tafelkoningin → Lettie, anders Bonno.
const HERO = () => (S && (S.hero || (S.royal === 'koningin' ? 'lettie' : 'bonno'))) || 'bonno';
const heroName = () => (HERO() === 'lettie' ? 'Lettie' : 'Bonno');
// De held in een houding: happy = zwaaien, cheer = juichen, think = denken, point = wijzen, jump = springen
const POSES = { happy: 'zwaaien', cheer: 'juichen', think: 'denken', point: 'wijzen', jump: 'springen', sad: 'verdrietig' };
function owl(mood = 'happy', cls = '') {
  return `<img class="owl bonno owl-${mood} ${cls}" src="img/helden/${HERO()}-${POSES[mood] || 'zwaaien'}.webp" alt="${heroName()}" draggable="false">`;
}
const TIPS = [
  'Keer 10 is makkelijk: zet er een 0 achter. 7 × 10 = 70!',
  'Keer 5 is de helft van keer 10. 6 × 10 = 60, dus 6 × 5 = 30.',
  'Keer 9? Doe keer 10 en haal er één keer af. 9 × 4 = 40 − 4 = 36.',
  'Keer 2 is dubbel. 8 × 2 = 8 + 8 = 16.',
  'Keer 4 is twee keer verdubbelen. 6 → 12 → 24.',
  '3 × 7 is hetzelfde als 7 × 3. Omdraaien mag altijd!',
  'Even niet weten? Zeg rustig: "Mag ik even nadenken?"',
  'Fouten maken is goed: zo leert je brein het beste.',
  'Bij de tafel van 9 is de som van de cijfers altijd 9: 36 → 3 + 6 = 9.',
  'Keer 8 is drie keer verdubbelen: 3 → 6 → 12 → 24.',
];
const tipOfDay = () => TIPS[Math.floor(Date.now() / 864e5) % TIPS.length];
// Medaille per tafel: brons ≥30%, zilver ≥70%, goud 100%
function medal(t, m) {
  const tier = m >= 100 ? ['#ffd54a', '#e0a800', 'Goud'] : m >= 70 ? ['#e3e8ef', '#9aa7b8', 'Zilver'] : m >= 30 ? ['#f0a868', '#b86a2c', 'Brons'] : ['#f1eefb', '#cfc6ee', ''];
  return `<svg class="medal" viewBox="0 0 60 72" aria-label="${tier[2] ? tier[2] + 'en medaille' : 'Nog geen medaille'}">
    <polygon points="14,0 28,0 34,26 20,26" fill="${color(t)}"/><polygon points="46,0 32,0 26,26 40,26" fill="${color(t)}" opacity=".75"/>
    <circle cx="30" cy="44" r="24" fill="${tier[0]}" stroke="${tier[1]}" stroke-width="4"/>
    <circle cx="30" cy="44" r="17" fill="none" stroke="${tier[1]}" stroke-width="1.5" stroke-dasharray="3 3" opacity=".7"/>
    <text x="30" y="52" text-anchor="middle" font-size="22" font-weight="700" fill="${tier[2] ? '#2b2250' : '#b3abd0'}" font-family="Fredoka, ui-rounded, sans-serif">${t}</text>
  </svg>`;
}

/* ---------------- opslag ---------------- */
const KEY = 'tafelheld-v1'; // oude opslag (één speler), wordt eenmalig omgezet
const PKEY = 'tafelheld-spelers';
const AVATARS = ['🦊', '🐼', '🐯', '🦄', '🐸', '🐶', '🐱', '🐵', '🐰', '🐨', '🐙', '🦖'];
const DEFAULTS = {
  name: '', avatar: '🦊', royal: null, trophies: {}, games: {}, stars: 0, stats: {}, tables: [2, 3, 4, 5], history: [], streak: 0, streakDay: null,
  settings: { speak: true, sound: true, length: 10, testLength: 20, engine: 'auto', engineChosen: false }, jufLevel: 1,
};
/* Spelers: elk kind een eigen profiel (naam, dier, sterren, bekers). De app onthoudt wie er speelt. */
let P = loadPlayers();
function loadPlayers() {
  try { const p = JSON.parse(localStorage.getItem(PKEY)); if (p && Array.isArray(p.list)) return p; } catch { /* opnieuw */ }
  const p = { current: null, list: [] };
  try {
    const old = JSON.parse(localStorage.getItem(KEY));
    if (old && old.name) {
      const id = 'p' + Date.now().toString(36);
      p.list.push({ id, name: old.name, avatar: old.avatar || '🦊' });
      p.current = id;
      localStorage.setItem('tafelheld-p-' + id, JSON.stringify(old));
    }
  } catch { /* geen oude gegevens */ }
  try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch { /* */ }
  return p;
}
function savePlayers() { try { localStorage.setItem(PKEY, JSON.stringify(P)); } catch { /* */ } }
function switchPlayer(id) { P.current = id; savePlayers(); S = load(); }
function newPlayer(name, avatar) {
  const id = 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
  P.list.push({ id, name, avatar }); P.current = id; savePlayers();
  S = structuredClone(DEFAULTS); S.name = name; S.avatar = avatar; save();
}
function removePlayer(id) {
  P.list = P.list.filter((x) => x.id !== id);
  try { localStorage.removeItem('tafelheld-p-' + id); } catch { /* */ }
  P.current = P.list[0] ? P.list[0].id : null; savePlayers(); S = load();
}
// Vraag de browser de gegevens nooit automatisch op te ruimen.
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
let S = load();
function load() {
  try {
    const raw = (P.current && JSON.parse(localStorage.getItem('tafelheld-p-' + P.current))) || {};
    const s = Object.assign(structuredClone(DEFAULTS), raw);
    s.settings = Object.assign({}, DEFAULTS.settings, raw.settings || {});
    return s;
  } catch { return structuredClone(DEFAULTS); }
}
function save() {
  if (!P.current) return;
  try { localStorage.setItem('tafelheld-p-' + P.current, JSON.stringify(S)); } catch { /* opslag vol of geblokkeerd */ }
  const me = P.list.find((x) => x.id === P.current);
  if (me && (me.name !== S.name || me.avatar !== S.avatar)) { me.name = S.name; me.avatar = S.avatar; savePlayers(); }
}

// ms = bedenktijd; goed binnen de tijd van het klokje van je niveau telt als "snel goed" (f).
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/* Een som is [a, t] (a × t), [a, t, 'd'] (deelsom: a·t : t = a), [a, b, 'p'] (a + b) of [a, b, 'm'] (a − b). */
const isDiv = (q) => q[2] === 'd';
const isPM = (q) => q[2] === 'p' || q[2] === 'm';
const qAns = (q) => (q[2] === 'p' ? q[0] + q[1] : q[2] === 'm' ? q[0] - q[1] : isDiv(q) ? q[0] : q[0] * q[1]);
const qText = (q) => (q[2] === 'p' ? `${q[0]} + ${q[1]}` : q[2] === 'm' ? `${q[0]} − ${q[1]}` : isDiv(q) ? `${q[0] * q[1]} : ${q[1]}` : `${q[0]} × ${q[1]}`);
const qSay = (q) => (q[2] === 'p' ? `${q[0]} plus ${q[1]}` : q[2] === 'm' ? `${q[0]} min ${q[1]}` : isDiv(q) ? `${q[0] * q[1]} gedeeld door ${q[1]}` : `${q[0]} keer ${q[1]}`);
const qKey = (a, t, op) => (op === 'p' ? `p${a}+${t}` : op === 'm' ? `m${a}-${t}` : (op === 'd' ? 'd' : '') + a + 'x' + t);
const toQ = (a, t, op) => (op ? [a, t, op] : [a, t]);
// Deeltafels: vrij vanaf niveau 4 (groep 5), of eerder als een ouder ze aanzet.
const canDivide = () => levelNow() >= 3 || !!(S.settings && S.settings.deelVrij);
const OPS = () => (canDivide() ? ({ x: ['x'], d: ['d'], mix: ['x', 'd'] }[S.op || 'x'] || ['x']) : ['x']);
function opSeg(id = 'op') {
  if (!canDivide()) return '';
  const cur = S.op || 'x';
  return `<div class="seg opseg" id="${id}">${[['x', '✖️ Keer'], ['d', '➗ Delen'], ['mix', '🔀 Allebei']].map(([v, l]) => `<button data-v="${v}" class="${cur === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
}
function record(a, t, ok, ms, op) {
  const k = qKey(a, t, op);
  const s = S.stats[k] || (S.stats[k] = { r: 0, w: 0, c: 0, last: null });
  if (ok) { s.r++; s.c++; if (ms != null && ms <= clockSecs() * 1000) s.f = 1; } else { s.w++; s.c = 0; s.f = 0; }
  s.last = ok ? 1 : 0;
  // Voor het ouderoverzicht: gemiddelde bedenktijd (goed beantwoord) en sommen per dag.
  if (ok && ms != null && ms > 200 && ms < 60000) s.ms = s.ms ? Math.round(s.ms * 0.6 + ms * 0.4) : Math.round(ms);
  const day = localDay();
  S.days = S.days || {};
  const dd = S.days[day] || (S.days[day] = { n: 0, ok: 0 });
  dd.n++; if (ok) dd.ok++;
  const keys = Object.keys(S.days); if (keys.length > 120) delete S.days[keys.sort()[0]];
  save();
}
function factState(a, t, op) {
  const s = S.stats[qKey(a, t, op)];
  if (!s) return 'new';
  if (s.last === 0) return 'bad';
  if (s.c >= 2) return 'good';
  return 'learning';
}
function mastery(t) { let n = 0; for (let a = 1; a <= 10; a++) if (factState(a, t) === 'good') n++; return n * 10; }
function hardFacts() {
  const out = [];
  for (const [k, s] of Object.entries(S.stats)) {
    const pm = k.match(/^([pm])(\d+)[+-](\d+)$/);
    const op = pm ? pm[1] : k[0] === 'd' ? 'd' : '';
    const [a, t] = pm ? [+pm[2], +pm[3]] : k.replace('d', '').split('x').map(Number);
    if (s.last === 0 || (s.w > 0 && s.c < 2)) out.push([a, t, s.w, op]);
  }
  return out.sort((x, y) => y[2] - x[2]).map(([a, t, , op]) => toQ(a, t, op));
}
function touchStreak() {
  const today = new Date().toDateString();
  if (S.streakDay === today) return;
  const y = new Date(Date.now() - 864e5).toDateString();
  S.streak = S.streakDay === y ? S.streak + 1 : 1;
  S.streakDay = today;
  save();
}

/* ---------------- sommen kiezen ---------------- */
function weight([a, t, op]) {
  const s = S.stats[qKey(a, t, op)];
  if (!s) return 2;
  let w = 1 + Math.min(s.w, 5) * 0.8 - Math.min(s.c, 4) * 0.2;
  if (s.last === 0) w += 2;
  return Math.max(0.3, w);
}
function makeDeck(tables, n, pool) {
  const ops = OPS();
  pool = pool || tables.flatMap((t) => Array.from({ length: 10 }, (_, i) => ops.map((o) => (o === 'd' ? [i + 1, t, 'd'] : [i + 1, t]))).flat());
  const deck = [];
  let cand = [];
  while (deck.length < n) {
    if (!cand.length) cand = pool.slice();
    const prev = deck[deck.length - 1];
    let opts = cand.filter((q) => !prev || q[0] !== prev[0] || q[1] !== prev[1] || q[2] !== prev[2]);
    if (!opts.length) opts = cand;
    const total = opts.reduce((s, q) => s + weight(q), 0);
    let r = Math.random() * total;
    let pick = opts[opts.length - 1];
    for (const q of opts) { r -= weight(q); if (r <= 0) { pick = q; break; } }
    cand.splice(cand.indexOf(pick), 1);
    deck.push(pick);
  }
  return deck;
}

function hintQ(q) {
  const [a, t] = q;
  if (isPM(q)) return hintPM(q);
  if (!isDiv(q)) return hint(a, t);
  const n = a * t;
  if (t === 1) return `Delen door 1 verandert niks: ${n} : 1 = ${n}.`;
  if (t === 10) return `Delen door 10: haal de 0 eraf. ${n} wordt ${a}.`;
  if (t === 2) return `Delen door 2 is de helft. De helft van ${n} is ${a}.`;
  return `Denk aan de keersom: hoeveel keer ${t} is ${n}? Tel met sprongen: ${Array.from({ length: Math.min(a, 4) }, (_, i) => (i + 1) * t).join(', ')}${a > 4 ? '…' : ''}`;
}
function hint(a, t) {
  const ans = a * t;
  if (a === 1) return `1 keer ${t} is gewoon ${t}.`;
  if (t === 1) return `Keer 1 verandert niks: ${a} × 1 = ${a}.`;
  if (t === 10 || a === 10) { const o = a === 10 ? t : a; return `Bij keer 10 zet je een 0 achter het getal: ${o} wordt ${ans}.`; }
  if (t === 2) return `Keer 2 is dubbel: ${a} + ${a} = ${ans}.`;
  if (a === 2) return `2 keer ${t} is dubbel: ${t} + ${t} = ${ans}.`;
  if (t === 5) return `${a} × 10 = ${a * 10}. De helft daarvan is ${ans}.`;
  if (a === 5) return `10 × ${t} = ${t * 10}. De helft daarvan is ${ans}.`;
  if (t === 9) return `${a} × 10 = ${a * 10}. Haal er ${a} af: ${a * 10} − ${a} = ${ans}.`;
  if (t === 4) return `Verdubbel twee keer: dubbel ${a} is ${a * 2}, dubbel ${a * 2} is ${ans}.`;
  if (a > 5) return `5 × ${t} = ${5 * t}. Plus ${a - 5} × ${t} = ${(a - 5) * t}. Samen is dat ${ans}.`;
  return `${a - 1} × ${t} = ${(a - 1) * t}. Plus nog één keer ${t} is ${ans}.`;
}

const PRAISE = ['Goed zo!', 'Super!', 'Top!', 'Knap gedaan!', 'Yes!', 'Geweldig!', 'Klopt!', 'Lekker bezig!', 'Wauw!'];
const TRY_AGAIN = ['Bijna! Probeer nog eens.', 'Nog één keer proberen?', 'Hmm, kijk nog eens goed.'];

/* ---------------- geluid & spraak ---------------- */
let actx;
function tone(freqs, dur = 0.12) {
  if (!S.settings.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    let t = actx.currentTime;
    for (const f of freqs) {
      const o = actx.createOscillator(); const g = actx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
      t += dur * 0.85;
    }
  } catch { /* geen audio */ }
}
const sGood = () => tone([660, 880, 1320]);
const sBad = () => tone([330, 247], 0.18);

const synth = window.speechSynthesis;
function nlVoice() {
  if (!synth) return null;
  const vs = synth.getVoices().filter((v) => /^nl/i.test(v.lang));
  return vs.find((v) => /nl-NL/i.test(v.lang) && /google|xander|claire|fenna|colette|microsoft/i.test(v.name)) || vs.find((v) => /nl-NL/i.test(v.lang)) || vs[0] || null;
}
// Taalhulp (bijv. bij TOS): alles langzaam voorlezen, korte zinnen, typen kan altijd, meer tijd.
const taalhulp = () => !!(S.settings && S.settings.taal);
// Echte stem van Bonno of Lettie (stem/<held>/<zin>.mp3); de computerstem alleen als er geen opname is.
const heroVoice = () => S.settings.heroStem !== false;
const qClip = (q, pre) => (isPM(q) ? `${pre}-${q[0]}${q[2]}${q[1]}` : `${pre}${isDiv(q) ? 'd' : ''}-${q[0]}x${q[1]}`);
const PRAISE_CLIP = (p) => { const i = PRAISE.indexOf(p); return i >= 0 ? 'p' + i : null; };
let voiceAudio = null;
function stopVoice() { if (voiceAudio) { voiceAudio.onended = voiceAudio.onerror = null; voiceAudio.pause(); voiceAudio = null; } }
function playClips(clips, cb, fallback) {
  let i = 0; let done = false;
  const fin = () => { if (done) return; done = true; voiceAudio = null; if (cb) setTimeout(cb, 120); };
  const next = () => {
    if (i >= clips.length) return fin();
    const a = new Audio(`stem/${HERO()}/${clips[i++]}.mp3`);
    if (taalhulp()) { a.playbackRate = 0.85; a.preservesPitch = true; }
    voiceAudio = a;
    a.onended = next;
    a.onerror = () => { if (voiceAudio !== a) return; stopVoice(); done = true; fallback(); };
    a.play().catch(() => { if (voiceAudio !== a) return; stopVoice(); done = true; fallback(); });
  };
  next();
}
// Vaste zinnen (schermnamen e.d.) staan in stem/zinnen.json: tekst → opname.
const normZin = (s) => String(s).replace(new RegExp(heroName(), 'g'), '{held}').toLowerCase().replace(/[^a-z0-9{}ëéï]+/g, '');
let ZIN = null;
fetch('stem/zinnen.json').then((r) => r.json()).then((z) => { ZIN = {}; for (const [k, v] of Object.entries(z)) ZIN[normZin(v)] = k; }).catch(() => {});
function clipsFor(text) {
  if (!ZIN) return null;
  const k = ZIN[normZin(text)]; if (k) return [k];
  const first = String(text).split('. ')[0]; const k2 = ZIN[normZin(first)];
  return k2 ? [k2] : null;
}
function speak(text, cb, clips, force) {
  if ((!S.settings.speak && !taalhulp() && !force) || (!synth && !clips)) { if (cb) cb(); return; }
  stopVoice(); if (synth) synth.cancel();
  if (!clips) clips = clipsFor(text);
  if (clips && clips.length && heroVoice()) return playClips(clips, cb, () => ttsSpeak(text, cb));
  if (!synth) { if (cb) cb(); return; }
  ttsSpeak(text, cb);
}
function ttsSpeak(text, cb) {
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'nl-NL'; u.rate = taalhulp() ? 0.78 : 0.95; u.pitch = 1.05;
  const v = nlVoice(); if (v) u.voice = v;
  let done = false;
  const fin = () => { if (done) return; done = true; if (cb) setTimeout(cb, 150); };
  u.onend = fin; u.onerror = fin;
  setTimeout(fin, 1800 + text.length * 90);
  synth.speak(u);
}

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const OFF = window.OfflineSpeech && window.OfflineSpeech.supported() ? window.OfflineSpeech : null;
// Welke spraakherkenning: 'offline' (op het apparaat, standaard) of 'browser' (Google/Microsoft/Apple).
// Standaard (automatisch): de spraakherkenning van de browser; op het apparaat zelf als reserve.
function engine() {
  const choice = S.settings.engineChosen ? S.settings.engine : 'auto';
  if (choice === 'offline' && OFF) return 'offline';
  if (choice === 'browser' && SR) return 'browser';
  return SR ? 'browser' : OFF ? 'offline' : null;
}
const canListen = () => !!engine();
let rec = null;
let listening = false;
function stopListening() {
  listening = false;
  if (rec) { rec.onresult = rec.onend = rec.onerror = null; try { rec.abort(); } catch { /* al gestopt */ } rec = null; }
  if (OFF) OFF.stop();
}
// Luistert naar één antwoord; onNumbers krijgt de herkende getallen (beste eerst).
// Valt de ene herkenner weg, dan wordt automatisch de andere geprobeerd.
function listen(opts, which = engine(), fellBack = false) {
  stopListening();
  listening = true;
  const fallback = (err) => {
    const other = which === 'offline' ? (SR ? 'browser' : null) : OFF ? 'offline' : null;
    if (!fellBack && other && !['not-allowed', 'audio-capture', 'silent-mic'].includes(err)) { listen(opts, other, true); return true; }
    return false;
  };
  const o = {
    onStart: opts.onStart, onInterim: opts.onInterim, onLevel: opts.onLevel,
    onNumbers: (...x) => { listening = false; opts.onNumbers(...x); },
    onNothing: (...x) => { listening = false; opts.onNothing && opts.onNothing(...x); },
    onError: (err) => { if (fallback(err)) return; listening = false; opts.onError && opts.onError(err); },
  };
  if (which === 'offline') {
    if (!OFF.isLoaded()) opts.onLoading && opts.onLoading();
    OFF.listen(o);
    return;
  }
  if (!SR) { o.onError('unsupported'); return; }
  const r = new SR();
  rec = r;
  r.lang = 'nl-NL'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
  let handled = false;
  r.onresult = (e) => {
    const alts = []; let final = false;
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) final = true;
      for (let j = 0; j < res.length; j++) alts.push(res[j].transcript);
    }
    o.onInterim && o.onInterim(alts[0] || '');
    if (final && !handled) {
      handled = true;
      const nums = alts.map((x) => Numbers.parseLastNumber(x)).filter((n) => n !== null);
      if (rec === r) rec = null;
      if (nums.length) o.onNumbers(nums, alts[0]); else o.onNothing(alts[0]);
    }
  };
  r.onerror = (e) => { if (handled) return; handled = true; if (rec === r) rec = null; o.onError(e.error); };
  r.onend = () => { if (rec === r) rec = null; if (!handled) { handled = true; o.onNothing(''); } };
  try { r.start(); o.onStart && o.onStart(); } catch { o.onError('start'); }
}
const SPEECH_ERR = {
  'not-allowed': 'De microfoon mag nog niet luisteren. Klik op het slotje of microfoon-icoontje in de adresbalk en kies "Toestaan".',
  'service-not-allowed': 'Spraakherkenning is uitgeschakeld in deze browser.',
  'audio-capture': 'Ik vind geen microfoon. Is er een microfoon aangesloten?',
  network: 'De spraakdienst van de browser is niet bereikbaar. Typ je antwoord, of zet bij ⚙️ "Op dit apparaat" aan.',
  'offline-load': 'Ik kon het luister-bestand niet laden. Check de internetverbinding (eenmalig nodig) en druk nog eens op 🎤.',
  unsupported: 'Deze browser kan niet luisteren. Typ je antwoord.',
  'audio-stuck': 'De microfoon start niet goed op. Druk op de microfoonknop 🎤 om het nog eens te proberen.',
  'silent-mic': /Mac/.test(navigator.platform)
    ? 'De microfoon geeft geen geluid door. Op de Mac: Systeeminstellingen → Privacy en beveiliging → Microfoon → zet Google Chrome (of Edge) aan en start de browser opnieuw.'
    : /Win/.test(navigator.platform)
      ? 'De microfoon geeft geen geluid door. Windows: Instellingen → Privacy en beveiliging → Microfoon → zet "Apps toegang geven" en je browser aan. Check ook of de microfoon niet op stil staat.'
      : 'De microfoon geeft geen geluid door. Check of de browser de microfoon mag gebruiken in de instellingen van je apparaat.',
  start: 'De microfoon startte niet. Druk nog eens op de microfoon.',
};

// Opent het microfoonscherm van het besturingssysteem (de app kan het niet zelf aanzetten; dat blokkeert het OS).
const OS = /Mac/.test(navigator.platform) && !/iPhone|iPad/.test(navigator.userAgent) ? 'mac' : /Win/.test(navigator.platform) ? 'win' : /Android/.test(navigator.userAgent) ? 'android' : 'other';
const MIC_SETTINGS = { mac: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone', win: 'ms-settings:privacy-microphone' }[OS];
function micHelpHtml() {
  const steps = {
    mac: 'Zet in het scherm dat opent de schakelaar bij <b>Google Chrome</b> (of Edge) aan. Sluit daarna de browser helemaal af met <b>Cmd + Q</b> en open Rekenheld opnieuw.',
    win: 'Zet in het scherm dat opent <b>"Toegang tot microfoon"</b>, <b>"Apps toegang geven tot je microfoon"</b> en <b>"Desktop-apps toegang geven"</b> aan. Herstart daarna de browser.',
    android: 'Ga naar <b>Instellingen → Apps → Chrome → Rechten → Microfoon</b> en kies <b>"Toestaan"</b>.',
    other: 'Geef de browser toegang tot de microfoon in de instellingen van je apparaat.',
  }[OS];
  return `<div class="notice stack" style="text-align:left">
    <div>🔧 <b>Microfoon aanzetten</b><br>${steps}</div>
    ${MIC_SETTINGS ? `<a class="btn orange" style="display:inline-block;text-decoration:none" href="${MIC_SETTINGS}">⚙️ Open de microfoon-instelling</a>` : ''}
  </div>`;
}

// Lokale diagnose (alleen bij localhost): meetgegevens naar het serverlog op deze computer.
async function report(what) {
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  let perm = '?';
  try { perm = (await navigator.permissions.query({ name: 'microphone' })).state; } catch { /* */ }
  let devs = '?';
  try { devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput').map((d) => d.label || '(naamloos)').join(' | '); } catch { /* */ }
  const d = Object.assign({ v: VERSION, what, engine: engine(), perm, devs }, OFF ? OFF.diag : {});
  delete d.tape;
  if (OFF && OFF.diag.tape.length && !what.startsWith('luistert')) fetch('diag-audio', { method: 'POST', body: OFF.tapeWav() }).catch(() => {});
  fetch('diag?' + new URLSearchParams({ d: JSON.stringify(d) }), { cache: 'no-store' }).catch(() => {});
}

/* ---------------- confetti ---------------- */
function confetti(n = 140) {
  if (S.settings && S.settings.rustig) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('#confetti'); const ctx = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const ps = Array.from({ length: n }, () => ({
    x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, r: 5 + Math.random() * 7,
    vx: -2 + Math.random() * 4, vy: 2 + Math.random() * 4, a: Math.random() * 6, va: -0.2 + Math.random() * 0.4, col: rand(COLORS),
  }));
  let frames = 0;
  (function step() {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.a += p.va;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.col;
      ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore();
    }
    if (++frames < 220) requestAnimationFrame(step); else ctx.clearRect(0, 0, c.width, c.height);
  })();
}

/* ---------------- navigatie ---------------- */
let epoch = 0; // ongeldig maken van oude timers/callbacks bij elk nieuw scherm of nieuwe som
let timerRAF = 0;
let onKey = null;
let currentScreen = '';
// Rustige weergave (bijv. TOS): body-klasse zet beweging, drukke plaatjes en confetti uit.
function applyLook() {
  document.body.classList.toggle('rustig', !!(S.settings && S.settings.rustig));
  document.body.classList.toggle('hero-lettie', HERO() === 'lettie');
  const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = HERO() === 'lettie' ? '#0f1f55' : '#2a1d78';
  document.body.classList.toggle('taal', taalhulp());
}
// Taalhulp: 🔊 op knoppen en de som nog een keer horen.
app.addEventListener('click', (e) => {
  const say = e.target.closest('[data-say]');
  if (say) { e.stopPropagation(); e.preventDefault(); speak(say.dataset.say, null, say.dataset.clip ? say.dataset.clip.split(',') : null, true); return; }
  if (e.target.closest('#hear') && sess) speak(qSay(cur()), null, [qClip(cur(), 'q')]);
}, true);
let go = function (screen, opts = {}) {
  currentScreen = screen; applyLook();
  epoch++; stopListening(); if (OFF && screen !== 'play') OFF.release(); if (synth) synth.cancel(); stopVoice(); cancelAnimationFrame(timerRAF); onKey = null;
  SCREENS[screen](opts);
  window.scrollTo(0, 0);
  // Taalhulp: Bonno zegt kort waar je bent.
  if (taalhulp() && screen !== 'play') {
    const t = $('.tb-title span');
    if (screen === 'home' && !sessionStorage.getItem('tafelheld-hoi')) { sessionStorage.setItem('tafelheld-hoi', '1'); speak(`Hoi ${S.name}! Kies een missie.`, null, ['p12']); }
    else if (t) speak(t.textContent);
  }
};
document.addEventListener('keydown', (e) => { if (onKey) onKey(e); });
// Terugknop van de telefoon: altijd terug naar het hoofdmenu (en vanaf het hoofdmenu de app uit).
{
  const _goH = go;
  go = function (screen, opts) {
    _goH(screen, opts);
    const inner = !['home', 'name', 'who'].includes(screen);
    if (inner && !(history.state && history.state.th)) history.pushState({ th: 1 }, '');
  };
  window.addEventListener('popstate', () => {
    if (currentScreen === 'home') return;
    if (['name', 'who'].includes(currentScreen)) return;
    if (!S.name) return;
    _goH('home');
  });
}

// Keuze tussen de twee helden (welkom en instellingen)
function heroPicker(cur) {
  return `<div class="heropick">${[['bonno', 'Bonno', 'Paars met een cape'], ['lettie', 'Lettie', 'Blauw en supersnel']].map(([id, nm, sub]) => `
    <button type="button" data-hero="${id}" class="hp-${id} ${cur === id ? 'on' : ''}" aria-pressed="${cur === id}">
      <img src="img/helden/${id}-zwaaien.webp" alt=""><b>${nm}</b><small>${sub}</small></button>`).join('')}</div>`;
}
/* ---------------- back-up ---------------- */
const BK_KEY = 'tafelheld-backup-datum';
function backupWhen() {
  const d = localStorage.getItem(BK_KEY);
  return d ? `Laatste back-up: <b>${new Date(+d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}</b>` : 'Er is nog <b>geen</b> back-up gemaakt.';
}
const backupDue = () => { const d = +localStorage.getItem(BK_KEY) || 0; return S.stars >= 30 && Date.now() - d > 30 * 864e5; };
async function makeBackup() {
  const data = {};
  for (const p of P.list) { try { data[p.id] = JSON.parse(localStorage.getItem('tafelheld-p-' + p.id) || 'null'); } catch { /* overslaan */ } }
  const blob = new Blob([JSON.stringify({ app: 'tafelheld', v: 1, date: Date.now(), players: P, data }, null, 1)], { type: 'application/json' });
  const name = `tafelheld-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([blob], name, { type: 'application/json' });
  const msg = $('#bk-msg');
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Rekenheld back-up' });
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
    localStorage.setItem(BK_KEY, String(Date.now()));
    if (msg) msg.innerHTML = `<div class="notice">✅ Back-up gemaakt: <b>${name}</b>. Bewaar hem op een veilige plek, bijvoorbeeld in Google Drive of je mail.</div>`;
  } catch (e) {
    if (msg && e && e.name !== 'AbortError') msg.innerHTML = '<div class="notice">⚠️ De back-up is niet gelukt. Probeer het nog eens.</div>';
  }
}
function readBackup(file) {
  const msg = $('#bk-msg');
  const r = new FileReader();
  r.onload = () => {
    let b;
    try { b = JSON.parse(r.result); } catch { b = null; }
    const ok = b && b.app === 'tafelheld' && b.players && Array.isArray(b.players.list) && b.data && typeof b.data === 'object'
      && b.players.list.every((p) => p && typeof p.id === 'string' && /^[a-z0-9]+$/i.test(p.id) && b.data[p.id]);
    if (!ok) { msg.innerHTML = '<div class="notice">⚠️ Dit is geen Rekenheld-back-up.</div>'; return; }
    const names = b.players.list.map((p) => `${p.avatar || ''} ${esc(p.name)}`).join(', ');
    msg.innerHTML = `<div class="notice stack">Back-up van <b>${new Date(b.date).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}</b> met: ${names}.<br>
      Let op: de voortgang op dit apparaat wordt vervangen door de back-up.
      <div class="row"><button class="btn orange" id="bk-yes">Ja, terugzetten</button><button class="btn ghost" id="bk-no">Annuleren</button></div></div>`;
    $('#bk-no').onclick = () => { msg.innerHTML = ''; };
    $('#bk-yes').onclick = () => {
      for (const p of b.players.list) localStorage.setItem('tafelheld-p-' + p.id, JSON.stringify(b.data[p.id]));
      const cur = b.players.list.some((p) => p.id === b.players.current) ? b.players.current : b.players.list[0].id;
      localStorage.setItem('tafelheld-spelers', JSON.stringify({ current: cur, list: b.players.list.map((p) => ({ id: p.id, name: String(p.name).slice(0, 20), avatar: p.avatar })) }));
      sessionStorage.removeItem('tafelheld-gekozen');
      location.hash = ''; location.reload();
    };
  };
  r.readAsText(file);
}
function homeBtn() { return `<button class="navbtn" data-go="home" aria-label="Naar het hoofdmenu">${icon('home')}<span>Menu</span></button>`; }
function topbar(title, back = 'home', ico = '') {
  return `<div class="topbar">
    ${back !== 'home' ? `<button class="navbtn round" data-go="${back}" aria-label="Terug">${icon('back')}</button>` : ''}
    ${homeBtn()}
    <h2 class="tb-title">${ico ? icon(ico, 'tb-ic') : ''}<span>${title}</span></h2><span class="spacer"></span>
    <span class="pill gold">${icon('star', 'pill-ic')}${S.stars}</span>
  </div>`;
}
app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]');
  if (b) go(b.dataset.go, b.dataset.mode ? { mode: b.dataset.mode } : {});
});

/* ---------------- installeren ---------------- */
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); installEvt = e;
  const b = $('#install'); if (b) b.hidden = false;
  const c = $('#installcard'); if (c && !isApp()) { c.hidden = false; $('#installbtn').hidden = false; $('#installtxt').textContent = 'Dan staat Rekenheld gewoon tussen je apps, zonder website eromheen.'; }
});
window.addEventListener('appinstalled', () => { S.installed = true; save(); const c = $('#installcard'); if (c) c.hidden = true; });
// Draait Tafelheld als geïnstalleerde app? Dan nooit meer om installatie vragen.
function isApp() {
  const mode = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some((m) => matchMedia(`(display-mode: ${m})`).matches);
  const launched = mode || navigator.standalone || document.referrer.startsWith('android-app://') || /[?&]bron=app/.test(location.search);
  if (launched && !S.installed) { S.installed = true; save(); }
  return launched || !!S.installed;
}
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

/* ================= schermen ================= */
const MODES = {
  calm: { title: 'Rustig oefenen', ico: 'calm', cls: 'm-calm' },
  voice: { title: 'Hardop zeggen', ico: 'mic', cls: 'm-voice' },
  juf: { title: 'Juf vraagt!', ico: 'juf', cls: 'm-juf' },
  test: { title: 'Proeftoets', ico: 'test', cls: 'm-test' },
};

const SCREENS = {
  // Nieuwe speler aanmaken
  name({ extra } = {}) {
    let av = AVATARS[Math.floor(Math.random() * AVATARS.length)];
    let royal = null; let calm = false; let taal = false; let hero = null;
    const heroNow = () => hero || (royal === 'koningin' ? 'lettie' : 'bonno');
    const draw = () => {
      app.innerHTML = `
        ${extra ? topbar('Nieuwe speler', 'who', 'plus') : ''}
        <div class="card stack center" style="max-width:560px;margin:${extra ? '0' : '6vh'} auto 0">
          <img class="owl owl-xl hero-welcome" src="img/helden/${heroNow()}-juichen.webp" alt="${heroNow() === 'lettie' ? 'Lettie' : 'Bonno'}">
          <h1>${extra ? 'Wie is de nieuwe speler?' : 'Welkom bij Rekenheld!'}</h1>
          <p class="muted" style="font-size:19px;margin:0">Ik ben ${heroNow() === 'lettie' ? 'Lettie' : 'Bonno'}! Samen worden we kampioen in rekenen. Hoe heet jij?</p>
          <label class="field"><input type="text" id="nm" maxlength="20" autocomplete="off" placeholder="Jouw naam"></label>
          <p style="margin:0;font-weight:600">Kies jouw dier:</p>
          <div class="avatars">${AVATARS.map((x) => `<button class="avbtn ${x === av ? 'on' : ''}" data-av="${x}" aria-label="${x}">${x}</button>`).join('')}</div>
          <p style="margin:0;font-weight:600">Wat wil jij later worden?</p>
          <div class="seg" id="royal"><button data-v="koning" class="${royal === 'koning' ? 'on' : ''}">👑 Tafelkoning</button><button data-v="koningin" class="${royal === 'koningin' ? 'on' : ''}">👑 Tafelkoningin</button></div>
          <p style="margin:0;font-weight:600">Met welke held ga je oefenen?</p>
          ${heroPicker(heroNow())}
          <div class="helpers">
            <label class="switch rustig-switch" style="text-align:left"><span>🌿 Rustig beeld<small>Minder beweging en drukte. Fijn bij bijvoorbeeld CVI of als je snel afgeleid bent.</small></span><input type="checkbox" id="rustignew" ${calm ? 'checked' : ''}></label>
            <label class="switch rustig-switch" style="text-align:left"><span>🗣️ Taalhulp<small>${heroName()} leest alles langzaam voor, korte zinnen, typen kan altijd en meer tijd. Fijn bij bijvoorbeeld TOS.</small></span><input type="checkbox" id="taalnew" ${taal ? 'checked' : ''}></label>
            <small class="muted">Later te wijzigen bij ⚙️ Instellingen.</small>
          </div>
          <button class="btn big" id="ok">Let's go! 🚀</button>
        </div>`;
      const inp = $('#nm');
      app.querySelectorAll('.avbtn').forEach((b) => (b.onclick = () => { const v = inp.value; av = b.dataset.av; draw(); $('#nm').value = v; }));
      $('#rustignew').onchange = (e) => { calm = e.target.checked; document.body.classList.toggle('rustig', calm); };
      $('#taalnew').onchange = (e) => { taal = e.target.checked; };
      app.querySelectorAll('#royal button').forEach((b) => (b.onclick = () => { const v = $('#nm').value; royal = b.dataset.v; hero = royal === 'koningin' ? 'lettie' : 'bonno'; draw(); $('#nm').value = v; }));
      app.querySelectorAll('.heropick button').forEach((b) => (b.onclick = () => { const v = $('#nm').value; hero = b.dataset.hero; draw(); $('#nm').value = v; }));
      document.body.classList.toggle('hero-lettie', heroNow() === 'lettie');
      const done = () => { const v = $('#nm').value.trim(); if (!v) { $('#nm').focus(); return; } newPlayer(v, av); S.royal = royal; S.hero = heroNow(); S.settings.rustig = calm; S.settings.taal = taal; save(); sessionStorage.setItem('tafelheld-gekozen', '1'); location.reload(); };
      $('#ok').onclick = done;
      $('#nm').onkeydown = (e) => { if (e.key === 'Enter') done(); };
    };
    draw();
    $('#nm').focus();
  },

  // Wie gaat er oefenen? (alleen als er meer spelers zijn, of via de spelerknop)
  who() {
    app.innerHTML = `
      ${P.current && S.name ? topbar('Wie gaat er oefenen?') : ''}
      <div class="who-hero">
        <div class="cab-rays"></div>
        <img src="img/helden/${HERO()}-zwaaien.webp" alt="${heroName()} zwaait">
        <div class="speech"><b>Hoi hoi!</b><br>Wie gaat er vandaag met mij oefenen? Tik op je naam.</div>
      </div>
      <div class="players">
        ${P.list.map((p) => `<button class="player ${p.id === P.current ? 'last' : ''}" data-id="${p.id}"><span class="av">${p.avatar}</span><b>${esc(p.name)}</b></button>`).join('')}
        <button class="player add" id="addp"><span class="av">${icon('plus')}</span><b>Nieuwe speler</b></button>
      </div>`;
    app.querySelectorAll('.player[data-id]').forEach((b) => (b.onclick = () => { switchPlayer(b.dataset.id); sessionStorage.setItem('tafelheld-gekozen', '1'); location.reload(); }));
    $('#addp').onclick = () => go('name', { extra: true });
  },

  home() {
    if (!S.name) return go('name');
    const hard = hardFacts();
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Goedemorgen' : hour < 18 ? 'Hoi' : 'Goedenavond';
    const lastTest = S.history[S.history.length - 1];
    let known = 0; for (let x = 1; x <= 10; x++) for (let y = 1; y <= 10; y++) if (factState(x, y) === 'good') known++;
    const mission = (cls, attrs, bg, ico, title, sub, chip = '', extra = '') => `<button class="mission ${cls}" ${attrs}>
      ${bg ? `<span class="mi-bg" style="background-image:url(img/plek/${bg}.webp)"></span>` : '<span class="mi-bg mi-rays"></span>'}
      ${extra}
      <span class="mi-ico">${icon(ico)}</span>
      ${chip ? `<em class="mi-chip">${chip}</em>` : ''}
      <span class="mi-label"><b>${title}</b><small>${sub}</small></span>
      ${taalhulp() ? `<span class="mi-say" role="button" aria-label="Voorlezen" data-say="${esc(title.replace(/[!?.]$/, ''))}. ${esc(sub.replace(/<[^>]*>/g, ''))}">🔊</span>` : ''}
    </button>`;
    const modeCard = (cls, attrs, ico, title, sub, chip = '') => `<button class="mode ${cls}" ${attrs}>
      <span class="ico">${icon(ico)}</span><span class="mtxt"><b>${title}</b><span>${sub}</span>${chip ? `<em>${chip}</em>` : ''}</span><span class="arrow"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>`;
    app.innerHTML = `
      <div class="topbar">
        <button class="avatar-chip" data-go="who" aria-label="Wissel van speler"><span class="av">${S.avatar}</span>${esc(S.name)}</button>
        <span class="pill gold">${icon('star', 'pill-ic')}${S.stars}</span>

        <span class="spacer"></span>
        <button class="btn ghost" id="install" hidden>📲 Installeren</button>
        <button class="navbtn round" data-go="settings" aria-label="Instellingen">${icon('settings')}</button>
      </div>
      <div class="card row" id="installcard" hidden style="margin-bottom:16px;background:#fff8dd;border:3px solid #ffc53d">
        <span style="font-size:36px">📲</span>
        <div style="flex:1;min-width:180px"><b style="font-size:19px">Installeer Rekenheld als app</b><div class="muted" id="installtxt">Dan staat Rekenheld gewoon tussen je apps, zonder website eromheen.</div></div>
        <button class="btn green" id="installbtn">Installeren</button>
        <button class="icon-btn" id="installx" aria-label="Niet meer tonen">✕</button>
      </div>
      <div class="banner">
        <div class="banner-bg"></div>
        <div class="logo"><span>Reken</span><span>held</span></div>
        ${owl(hour < 12 ? 'happy' : 'point', 'banner-bonno')}
        <div class="speech banner-speech"><b>${greet} ${esc(S.name)}!</b><br>${tipOfDay()}</div>
      </div>
      ${goalCard()}
      ${levelCard()}
      ${dailyMission(hard)}
      <div class="missions">
        ${mission('mi-calm', 'data-go="setup" data-mode="calm"', 'park', 'calm', 'Rustig oefenen', 'Zonder klok, met tips')}
        ${mission('mi-voice', 'data-go="setup" data-mode="voice"', 'straat', 'mic', 'Hardop zeggen', `${heroName()} luistert mee`)}
        ${mission('mi-juf', 'data-go="setup" data-mode="juf"', 'klas', 'juf', 'Juf vraagt!', 'Oefen voor in de klas', '', `<img class="mi-peek" src="img/helden/${HERO()}-denken.webp" alt=""><span class="board">${rand([[6, 7], [8, 4], [7, 9], [3, 8]].map(([x, y]) => `${x}×${y}`))}</span>`)}
        ${mission('mi-test', 'data-go="setup" data-mode="test"', 'toren', 'test', 'Proeftoets', 'Papier of mondeling', lastTest ? `Laatste cijfer ${lastTest.grade}` : '', `<img class="mi-peek" src="img/helden/${HERO()}-wijzen.webp" alt="">`)}
        ${mission('mi-pm wide', 'data-go="plusmin"', 'park', 'plus', 'Plus en min', 'Optellen en aftrekken', 'Nieuw!', `<img class="mi-bonno" src="img/helden/${HERO()}-juichen.webp" alt=""><span class="board pm-board">${rand(['8 + 5', '13 − 6', '7 + 4', '15 − 8'])}</span>`)}
        ${mission('mi-games wide', 'data-go="games"', 'wolkenbasis', 'games', 'Spelletjes', `${GAME_DEFS.filter(unlocked).length} van ${GAME_DEFS.length} spelletjes vrij`, 'Win bekers!', `<img class="mi-bonno" src="img/helden/${HERO()}-springen.webp" alt="">`)}
        ${mission('mi-cabinet', 'data-go="cabinet"', '', 'trophy', 'Prijzenkast', `${trophyCount()} van ${TROPHIES.length} bekers`, '', `<span class="mi-cup" data-cup="goud|⭐|0">${cupSVG('goud', '⭐')}</span>`)}
        ${mission('mi-medals', 'data-go="progress"', '', 'medal', 'Medailles', `${known} van 100 sommen`)}
        ${mission('mi-tips', 'data-go="tips"', '', 'bulb', 'Tafeltrucs', 'Slimme ezelsbruggetjes', '', `<img class="mi-peek" src="img/helden/${HERO()}-denken.webp" alt="">`)}
        ${mission('mi-album', 'data-go="album"', '', 'book', 'Stickerboek', `${stickerCount()} van ${STICKERS.length} stickers`, stickerNewToday() ? 'Nieuw!' : '')}
        ${hard.length ? mission('mi-hard wide', 'id="hard"', '', 'hard', 'Lastige sommen', `${hard.length} ${hard.length === 1 ? 'som' : 'sommen'} om nog even te oefenen`) : ''}
      </div>
      ${backupDue() ? '<p class="center" style="margin-top:20px"><button class="btn ghost bk-remind" data-go="settings">💾 Tijd voor een back-up (voor ouders)</button></p>' : ''}
      <p class="center muted" style="font-size:13px;margin-top:24px">Rekenheld versie ${VERSION}${window.BUILD ? ' · ' + window.BUILD : ''}</p>`;
    if (installEvt) $('#install').hidden = false;
    // Grote installatiekaart: alleen in de browser (niet als de app al geïnstalleerd is).
    const card = $('#installcard');
    if (!isApp() && (installEvt || /Android/i.test(navigator.userAgent))) {
      card.hidden = false;
      if (!installEvt) {
        $('#installbtn').hidden = true;
        $('#installtxt').innerHTML = /SamsungBrowser/i.test(navigator.userAgent)
          ? 'Open deze pagina in <b>Chrome</b>, of tik onderin op <b>☰ → Pagina toevoegen aan → Apps-scherm</b>.'
          : 'Tik rechtsboven op <b>⋮</b> en kies <b>App installeren</b> (of <b>Toevoegen aan startscherm → Installeren</b>).';
      }
    }
    $('#installx').onclick = () => { S.installed = true; save(); card.hidden = true; };
    $('#installbtn').onclick = async () => { if (!installEvt) return; installEvt.prompt(); const r = await installEvt.userChoice; installEvt = null; if (r.outcome === 'accepted') card.hidden = true; };
    $('#install').onclick = async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('#install').hidden = true; };
    fillCupImages(app);
    const dm = $('#daily'); if (dm) dm.onclick = () => dailyGo(dm.dataset.kind, dm.dataset.arg, hard);
    const h = $('#hard');
    if (h) h.onclick = () => startSession({ mode: 'calm', tables: [], pool: hard, n: Math.min(Math.max(hard.length, 5), S.settings.length) });
  },

  setup({ mode }) {
    const m = MODES[mode];
    if (mode !== 'calm' && engine() === 'offline') OFF.load().catch(() => {});
    let sel = new Set(S.tables);
    let how = 'paper';
    let level = S.clockOff ? 1 : 2;
    let tlen = S.settings.testLength;
    const draw = () => {
      app.innerHTML = `
        ${topbar(m.title, 'home', m.ico)}
        <div class="stack">
          <div class="setup-hero" style="background-image:url(img/plek/${{ calm: 'park', voice: 'straat', juf: 'klas', test: 'toren' }[mode]}.webp)">
            ${owl({ calm: 'happy', voice: 'point', juf: 'think', test: 'jump' }[mode], 'setup-bonno')}
            <div class="speech">${{
              calm: 'Hier oefen je <b>zonder klokje</b>. Weet je het even niet? Dan geef ik je een tip!',
              voice: 'Zeg het antwoord <b>hardop</b>. Ik luister mee!',
              juf: 'Net als in de klas: de juf vraagt een som en jij zegt <b>snel</b> het antwoord.',
              test: 'Een echte <b>toets</b>, net als op school. Laat maar zien wat je kunt!',
            }[mode]}<br><small>Kies hieronder je tafels.</small></div>
          </div>
          <div class="card stack">
            <h3>Welke tafels?</h3>
            <div class="tables">
              ${Array.from({ length: 10 }, (_, i) => i + 1).map((t) => {
                const on = sel.has(t); const ms = mastery(t);
                return `<button class="tchip ${on ? 'on' : ''}" data-t="${t}" aria-pressed="${on}" style="${on ? `background:${color(t)}` : `color:${color(t)}`}">
                  ${t}<span class="stars-mini">${ms >= 100 ? '⭐⭐⭐' : ms >= 70 ? '⭐⭐' : ms >= 30 ? '⭐' : ''}</span></button>`;
              }).join('')}
            </div>
            <div class="row"><button class="btn ghost" id="all">Alle tafels</button><button class="btn ghost" id="none">Niks</button></div>
          </div>
          ${canDivide() ? `<div class="card stack"><h3>Keer of delen?</h3>${opSeg()}</div>` : ''}
          ${mode === 'test' ? `
          <div class="card stack">
            <h3>Hoe wil je de toets maken?</h3>
            <div class="seg" id="how">
              <button data-v="paper" class="${how === 'paper' ? 'on' : ''}">✏️ Op papier</button>
              <button data-v="oral" class="${how === 'oral' ? 'on' : ''}">🎤 Mondeling</button>
            </div>
            <h3>Hoeveel sommen?</h3>
            <div class="seg" id="tlen">${[10, 20, 30].map((n) => `<button data-v="${n}" class="${tlen === n ? 'on' : ''}">${n}</button>`).join('')}</div>
          </div>` : ''}
          ${mode === 'juf' || mode === 'voice' ? `
          <div class="card stack">
            <h3>Klokje</h3>
            <div class="seg" id="lvl">
              <button data-v="2" class="${level === 2 ? 'on' : ''}">⏱️ Mijn klokje: ${clockSecs()} sec</button>
              <button data-v="1" class="${level === 1 ? 'on' : ''}">🐢 Zonder klokje</button>
            </div>
            <p class="muted" style="margin:0">Jij bent <b>${lvName(levelNow())}</b> (niveau ${levelNow() + 1}). Hoe hoger je niveau, hoe sneller het klokje.</p>
          </div>` : ''}
          ${(mode === 'voice' || mode === 'juf' || (mode === 'test' && how === 'oral')) && !canListen() ? `<div class="notice">🎤 Deze browser kan niet luisteren. Je kunt je antwoord typen.</div>` : ''}
          <div class="center"><button class="btn big green" id="go" ${sel.size ? '' : 'disabled'}>Start! 🚀</button></div>
        </div>`;
      app.querySelectorAll('.tchip').forEach((b) => (b.onclick = () => { const t = +b.dataset.t; sel.has(t) ? sel.delete(t) : sel.add(t); draw(); }));
      $('#all').onclick = () => { sel = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); draw(); };
      $('#none').onclick = () => { sel.clear(); draw(); };
      const seg = (id, fn) => { const el = $(id); if (el) el.querySelectorAll('button').forEach((b) => (b.onclick = () => { fn(b.dataset.v); draw(); })); };
      seg('#how', (v) => (how = v));
      seg('#lvl', (v) => (level = +v));
      seg('#tlen', (v) => (tlen = +v));
      seg('#op', (v) => { S.op = v; save(); });
      $('#go').onclick = () => {
        const tables = [...sel].sort((a, b) => a - b);
        S.tables = tables;
        if (mode === 'juf' || mode === 'voice') S.clockOff = level === 1;
        if (mode === 'test') S.settings.testLength = tlen;
        save();
        if (mode === 'juf') go('jufIntro', { tables, level });
        else if (mode === 'test' && how === 'paper') go('sheet', { tables, n: tlen });
        else if (mode === 'test') startSession({ mode: 'oral', tables, n: tlen });
        else startSession({ mode, tables, level: mode === 'voice' ? level : 1 });
      };
    };
    draw();
  },

  jufIntro({ tables, level, pool }) {
    app.innerHTML = `
      ${topbar('Juf vraagt!', 'home', 'juf')}
      <div class="card stack center" style="max-width:640px;margin:0 auto">
        <h2>Eerst even rustig worden</h2>
        <div class="breathe-row">${owl('happy', 'breathe-bonno')}<div class="breathe" id="br">Adem in…</div></div>
        <p class="muted" style="margin:0">Adem samen met ${heroName()} in en uit.</p>
        <div class="tips" style="text-align:left">
          <div><b>🌬️</b><span>Vraagt de juf iets? Adem eerst <b>rustig in en uit</b>. Dat mag gewoon.</span></div>
          <div><b>🤫</b><span>Zeg de som <b>zachtjes in je hoofd</b>: "${pool && pool.length && isPM(pool[0]) ? 'acht plus vijf' : 'zes keer zeven'}…"</span></div>
          <div><b>💬</b><span>Even denken? Zeg: <b>"Mag ik even nadenken?"</b> Dat is heel slim.</span></div>
          <div><b>🌈</b><span>Fout? <b>Geeft niks!</b> Iedereen zegt weleens iets fout. Zo leer je.</span></div>
        </div>
        <button class="btn big orange" id="go">Ik ben er klaar voor!</button>
      </div>`;
    const my = epoch; let inhale = true;
    const iv = setInterval(() => { if (my !== epoch) return clearInterval(iv); inhale = !inhale; const b = $('#br'); if (b) b.textContent = inhale ? 'Adem in…' : 'Adem uit…'; }, 4000);
    $('#go').onclick = () => startSession({ mode: 'juf', tables, level, pool });
  },

  play() { renderPlay(); askOut(); },

  sheet({ tables, n }) {
    const deck = makeDeck(tables, n);
    const started = Date.now();
    const date = new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
    app.innerHTML = `
      ${topbar('Proeftoets', 'home', 'test')}
      <div class="sheet" id="sheet">
        <div class="sheet-head"><span>Naam: <u>${esc(S.name)}</u></span><span>Datum: <u>${date}</u></span><span>Tafels: <u>${tables.join(', ')}</u></span></div>
        <div class="sums">
          ${deck.map((q, i) => `<label class="sum" data-i="${i}"><span class="n">${i + 1}.</span><span class="s">${qText(q)} =</span>
            <input inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" aria-label="${qSay(q)}"><span class="mark"></span><span class="fix"></span></label>`).join('')}
        </div>
      </div>
      <p class="center muted sheet-tip" id="sheettip">${owl('point', 'tip-bonno')}<span>Neem je tijd. Klaar? Kijk alles nog één keer na en lever dan in.</span></p>
      <div class="center"><button class="btn big" id="hand">Inleveren ✋</button></div>`;
    const inputs = [...app.querySelectorAll('.sum input')];
    inputs[0].focus();
    inputs.forEach((inp, i) => {
      inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); (inputs[i + 1] || $('#hand')).focus(); } });
    });
    $('#hand').onclick = () => {
      const empty = inputs.filter((x) => !x.value).length;
      const btn = $('#hand');
      if (empty && btn.dataset.sure !== '1') {
        btn.dataset.sure = '1';
        btn.textContent = `Er ${empty === 1 ? 'is nog 1 som' : `zijn nog ${empty} sommen`} leeg. Toch inleveren?`;
        btn.classList.add('orange');
        return;
      }
      let score = 0; const wrong = [];
      deck.forEach((q, i) => {
        const [a, t, op] = q;
        const el = app.querySelector(`.sum[data-i="${i}"]`);
        const ok = parseInt(inputs[i].value, 10) === qAns(q);
        inputs[i].disabled = true;
        el.classList.add(ok ? 'ok' : 'no');
        el.querySelector('.mark').textContent = ok ? '✓' : '✗';
        if (!ok) { el.querySelector('.fix').textContent = qAns(q); wrong.push(q); } else score++;
        record(a, t, ok, undefined, op);
      });
      finishTest({ kind: 'papier', score, total: deck.length, wrong, secs: Math.round((Date.now() - started) / 1000), tables, stampOn: $('#sheet') });
      btn.remove();
    };
  },

  result(r) {
    const pct = r.total ? r.score / r.total : 0;
    const stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
    const msg = pct === 1 ? 'Alles goed! Jij bent een echte Tafelheld! 🏆'
      : pct >= 0.8 ? 'Wat goed! Je bent er bijna.'
        : pct >= 0.5 ? 'Lekker geoefend! Elke keer word je beter.'
          : 'Goed dat je oefent! Zo leer je het. Probeer het nog eens rustig.';
    let extra = '';
    if ((r.mode === 'juf' || r.mode === 'voice') && pct >= 0.9 && r.level === 1) extra = `<div class="notice">🎉 Dat ging super! Probeer het de volgende keer <b>met je klokje</b> ⏱️.</div>`;
    app.innerHTML = `
      <div class="card stack center result-card" style="max-width:640px;margin:2vh auto 0">
        <div class="res-stage ${pct >= 0.8 ? 'party' : ''}" style="background-image:url(img/plek/wolkenbasis.webp)">
          ${pct >= 0.8 ? '<div class="cab-rays"></div>' : ''}
          ${owl(pct === 1 ? 'jump' : pct >= 0.5 ? 'cheer' : 'happy', 'res-bonno')}
        </div>
        <div class="big-stars">${[0, 1, 2].map((k) => `<span class="${k < stars ? 'won' : 'lost'}" style="animation-delay:${0.3 + k * 0.35}s">★</span>`).join('')}</div>
        <h1>${r.score} van de ${r.total} goed</h1>
        ${r.grade ? `<p style="font-size:24px;margin:0">Je cijfer: <b>${r.grade}</b></p>` : ''}
        <p style="font-size:20px">${msg}</p>
        ${extra}
        ${r.wrong.length ? `<h3>Deze oefenen we nog even:</h3><div class="mistakes">${r.wrong.map((q) => `<span>${qText(q)} = ${qAns(q)}</span>`).join('')}</div>` : ''}
        <div class="row" style="justify-content:center">
          ${r.wrong.length ? '<button class="btn orange" id="fix">💪 Oefen mijn foutjes</button>' : ''}
          <button class="btn green" id="again">🔁 Nog een keer</button>
          <button class="btn ghost" data-go="home">🏠 Home</button>
        </div>
      </div>`;
    if (pct >= 0.8) { confetti(); tone([523, 659, 784, 1047], 0.16); }
    if (r.wrong.length) $('#fix').onclick = () => startSession({ mode: r.mode === 'voice' || r.mode === 'juf' ? 'voice' : 'calm', tables: [], pool: r.wrong, n: Math.max(5, r.wrong.length * 2) });
    $('#again').onclick = r.again;
  },

  progress() {
    const legend = `<div class="legend"><span><i class="st-good"></i>Kan ik!</span><span><i class="st-learning"></i>Bijna</span><span><i class="st-bad"></i>Nog oefenen</span><span><i class="st-new"></i>Nog niet gedaan</span></div>`;
    let grid = '<div class="h"></div>' + Array.from({ length: 10 }, (_, i) => `<div class="h" style="color:${color(i + 1)}">${i + 1}</div>`).join('');
    for (let a = 1; a <= 10; a++) {
      grid += `<div class="h">${a}×</div>`;
      for (let t = 1; t <= 10; t++) grid += `<div class="st-${factState(a, t)}" title="${a} × ${t} = ${a * t}">${a * t}</div>`;
    }
    // Deeltafels: rij = tafel (deler), kolom = uitkomst
    let dgrid = '<div class="h"></div>' + Array.from({ length: 10 }, (_, i) => `<div class="h">${i + 1}</div>`).join('');
    for (let t = 1; t <= 10; t++) {
      dgrid += `<div class="h" style="color:${color(t)}">:${t}</div>`;
      for (let a = 1; a <= 10; a++) dgrid += `<div class="st-${factState(a, t, 'd')}" title="${a * t} : ${t} = ${a}">${a * t}</div>`;
    }
    const hist = S.history.slice(-8).reverse();
    app.innerHTML = `
      ${topbar('Mijn medailles', 'home', 'medal')}
      <div class="stack">
        <div class="tprog">
          ${Array.from({ length: 10 }, (_, i) => i + 1).map((t) => {
            const m = mastery(t);
            return `<div class="card tcard">${medal(t, m)}
              <div style="flex:1"><b>Tafel van ${t}</b><div class="minibar"><div style="width:${m}%;background:${color(t)}"></div></div><div class="muted" style="font-size:14px">${m === 100 ? 'Goud! 🏅' : m >= 70 ? 'Zilver, bijna goud!' : m >= 30 ? 'Brons, ga zo door!' : 'Nog te verdienen'}</div></div></div>`;
          }).join('')}
        </div>
        <div class="card stack">
          <h3>Alle sommen</h3>
          <p class="muted" style="margin:0">Een som wordt groen als je hem 2 keer achter elkaar goed hebt.</p>
          ${legend}
          <div class="grid100">${grid}</div>
        </div>
        ${canDivide() ? `<div class="card stack">
          <h3>Deeltafels</h3>
          <p class="muted" style="margin:0">Per rij een deeltafel: het getal gedeeld door de tafel. ${divGood()} van de 100 deelsommen kun je al.</p>
          ${legend}
          <div class="grid100">${dgrid}</div>
        </div>` : `<div class="card row" style="gap:12px">${owl('point', 'tip-bonno')}<div><b>Deeltafels</b><br><span class="muted">Op niveau 4 leer je ook delen: 42 : 6 = 7. Dat komt in groep 5 na de keersommen.</span></div></div>`}
        ${hist.length ? `<div class="card stack"><h3>Mijn toetsen</h3>
          <table class="hist"><tr><th>Datum</th><th>Soort</th><th>Goed</th><th>Cijfer</th></tr>
          ${hist.map((h) => `<tr><td>${new Date(h.date).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}</td><td>${h.kind === 'papier' ? '✏️ Papier' : '🎤 Mondeling'}</td><td>${h.score}/${h.total}</td><td><b>${h.grade}</b></td></tr>`).join('')}
          </table></div>` : ''}
      </div>`;
  },

  settings() {
    app.innerHTML = `
      ${topbar('Instellingen', 'home', 'settings')}
      <div class="stack" style="max-width:640px;margin:0 auto">
        <div class="card stack">
          <label class="field">Naam<input type="text" id="nm" maxlength="20" value="${esc(S.name)}"></label>
          <div class="field">Jouw dier<div class="avatars" id="avs">${AVATARS.map((x) => `<button class="avbtn ${x === S.avatar ? 'on' : ''}" data-av="${x}" aria-label="${x}">${x}</button>`).join('')}</div></div>
          <div class="field">Jouw held${heroPicker(HERO())}</div>
          <label class="switch">🔊 ${heroName()} leest de som voor<input type="checkbox" id="speak" ${S.settings.speak ? 'checked' : ''}></label>
          <label class="switch">🦸 Echte stem van ${heroName()}<small style="display:block;font-weight:500;opacity:.75">Uit = computerstem</small><input type="checkbox" id="herostem" ${heroVoice() ? 'checked' : ''}></label>
          <label class="switch">🎵 Geluidjes<input type="checkbox" id="sound" ${S.settings.sound ? 'checked' : ''}></label>
          <div class="helpers">
            <h3>Extra hulp</h3>
            <label class="switch rustig-switch"><span>🌿 Rustig beeld<small>Geen bewegende plaatjes en confetti, effen rustige kleuren en grotere sommen. Fijn bij bijvoorbeeld CVI of als je kind snel afgeleid is.</small></span><input type="checkbox" id="rustig" ${S.settings.rustig ? 'checked' : ''}></label>
            <label class="switch rustig-switch"><span>🗣️ Taalhulp<small>${heroName()} leest alles langzaam voor, met 🔊 om het nog een keer te horen. Korte zinnen, typen kan altijd naast praten, en het klokje krijgt twee keer zoveel tijd. De plaatjes blijven, want die helpen juist. Fijn bij bijvoorbeeld TOS.</small></span><input type="checkbox" id="taal" ${S.settings.taal ? 'checked' : ''}></label>
          </div>
          <label class="switch">➗ Deeltafels nu al vrijgeven<small style="display:block;font-size:13px" class="muted">Normaal vanaf niveau 4 (groep 5).</small><input type="checkbox" id="deelvrij" ${S.settings.deelVrij ? 'checked' : ''}></label>
          <div class="field">Dagdoel (sommen per dag)
            <div class="seg" id="goal">${[10, 15, 20, 30].map((n) => `<button data-v="${n}" class="${dayGoal() === n ? 'on' : ''}">${n}</button>`).join('')}</div>
          </div>
          <div class="field">Sommen per oefenronde
            <div class="seg" id="len">${[5, 10, 15, 20].map((n) => `<button data-v="${n}" class="${S.settings.length === n ? 'on' : ''}">${n}</button>`).join('')}</div>
          </div>
          <button class="btn green" id="save">Opslaan</button>
        </div>
        <div class="card stack">
          <h3>Voor ouders</h3>
          <p style="margin:0">Alle voortgang blijft op dit apparaat (geen account, geen cloud).</p>
          <button class="btn big" data-go="ouders">📊 Overzicht voor ouders</button>
          <div class="backup">
            <b>💾 Back-up</b>
            <p class="muted" style="margin:0">Bewaar de voortgang van alle spelers in een bestandje. Handig bij een nieuwe telefoon of als de browser wordt leeggemaakt.<br>${backupWhen()}</p>
            <div class="row"><button class="btn green" id="bk-make">💾 Back-up maken</button><button class="btn ghost" id="bk-load">📂 Terugzetten</button></div>
            <input type="file" id="bk-file" accept=".json,application/json" hidden>
            <div id="bk-msg"></div>
          </div>
          <div class="field">🎤 Luisteren
            <div class="seg" id="eng">
              <button data-v="auto" class="${!S.settings.engineChosen ? 'on' : ''}">✨ Automatisch (aanbevolen)</button>
              ${SR ? `<button data-v="browser" class="${S.settings.engineChosen && S.settings.engine === 'browser' ? 'on' : ''}">🌐 Via de browser</button>` : ''}
              ${OFF ? `<button data-v="offline" class="${S.settings.engineChosen && S.settings.engine === 'offline' ? 'on' : ''}">📱 Op dit apparaat</button>` : ''}
            </div>
          </div>
          <p style="margin:0;font-size:15px" class="muted"><b>Automatisch:</b> via de browser als die kan luisteren, anders op dit apparaat.<br><b>Op dit apparaat:</b> ${heroName()} luistert zelf, zonder internet. Er gaat geen geluid naar buiten. De eerste keer wordt eenmalig een luister-bestand van ±45 MB gedownload.<br>
          <b>Via de browser:</b> Chrome en Android sturen het geluid naar Google, Edge naar Microsoft, Safari naar Apple. Werkt alleen met internet.</p>
          <p style="margin:0" class="muted">Spraak: ${canListen() ? '✅ beschikbaar' : '❌ niet beschikbaar in deze browser (typen werkt wel)'} · Voorleesstem: ${nlVoice() ? '✅ ' + esc(nlVoice().name) : '⚠️ geen Nederlandse stem gevonden'}</p>
          <button class="btn ghost" id="testmic">🎤 Test de microfoon</button>
          <div class="progress" aria-label="Geluidsniveau"><div id="lvlbar" style="width:0%;transition:width .08s"></div></div>
          <div class="heard" id="mictest"></div>
          <pre id="micdiag" style="white-space:pre-wrap;font-size:13px;background:#f3f0ff;border-radius:12px;padding:10px;margin:0" hidden></pre>
          <div id="michelp">${MIC_SETTINGS ? micHelpHtml() : ''}</div>
        </div>
        <div class="card stack">
          <h3>Opnieuw beginnen</h3>
          <button class="btn red" id="reset">Alle sterren en voortgang van ${esc(S.name)} wissen</button>
          ${P.list.length > 1 ? `<button class="btn ghost" id="delp">Speler ${esc(S.name)} verwijderen</button>` : ''}
        </div>
      </div>`;
    let len = S.settings.length;
    $('#avs').querySelectorAll('.avbtn').forEach((b) => (b.onclick = () => { S.avatar = b.dataset.av; save(); $('#avs').querySelectorAll('.avbtn').forEach((x) => x.classList.toggle('on', x === b)); }));
    app.querySelectorAll('.heropick button').forEach((b) => (b.onclick = () => { S.hero = b.dataset.hero; save(); location.hash = 'instellingen'; location.reload(); }));
    $('#bk-make').onclick = makeBackup;
    $('#bk-load').onclick = () => $('#bk-file').click();
    $('#bk-file').onchange = (e) => { const f = e.target.files[0]; if (f) readBackup(f); e.target.value = ''; };
    let eng = engine();
    $('#eng').querySelectorAll('button').forEach((b) => (b.onclick = () => { eng = b.dataset.v; S.settings.engine = eng; S.settings.engineChosen = eng !== 'auto'; save(); $('#eng').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); }));
    $('#goal').querySelectorAll('button').forEach((b) => (b.onclick = () => { S.settings.dayGoal = +b.dataset.v; save(); $('#goal').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); }));
    $('#len').querySelectorAll('button').forEach((b) => (b.onclick = () => { len = +b.dataset.v; $('#len').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); }));
    $('#save').onclick = () => {
      const v = $('#nm').value.trim(); if (v) S.name = v;
      S.settings.speak = $('#speak').checked; S.settings.heroStem = $('#herostem').checked; S.settings.sound = $('#sound').checked; S.settings.length = len; S.settings.rustig = $('#rustig').checked; S.settings.taal = $('#taal').checked; S.settings.deelVrij = $('#deelvrij').checked; applyLook();
      save(); go('home');
    };
    // Diagnose op het scherm (voor foutzoeken op telefoon/tablet).
    const showDiag = (stap) => {
      const el = $('#micdiag'); if (!el) return;
      const d = OFF ? OFF.diag : {};
      el.hidden = false;
      el.textContent = [
        `Versie ${VERSION} · bouw ${window.BUILD || '?'}`,
        `Luisteren via: ${engine() === 'offline' ? 'dit apparaat' : engine() === 'browser' ? 'de browser' : 'niet mogelijk'}`,
        `Stap: ${stap}`,
        `Luisterbestand geladen: ${OFF && OFF.isLoaded() ? 'ja' : 'nee'}${d.openError ? ' · fout: ' + d.openError : ''}`,
        `Microfoon: ${d.label || '?'} · ${d.ready || '?'}${d.muted ? ' (gedempt!)' : ''}`,
        `Geluid binnen: ${d.events || 0} blokjes · hardste ${((d.peak || 0) * 100).toFixed(0)}%`,
        `Herkend: ${(d.raw || []).filter((x) => x.length > 2).slice(-3).join(' | ') || '(niets)'}`,
      ].join('\n');
    };
    $('#testmic').onclick = () => {
      showDiag('starten…');
      const tick = setInterval(() => { if (!listening) return clearInterval(tick); showDiag('luisteren…'); }, 500);
      const out = $('#mictest');
      out.textContent = OFF && engine() === 'offline' && !OFF.isLoaded() ? `👂 ${heroName()} leert luisteren… (eerste keer even geduld)` : 'Zeg maar een getal…';
      listen({
        onStart: () => (out.textContent = 'Zeg maar een getal… 👂'),
        onLevel: (v) => { const m = $('#lvlbar'); if (m) m.style.width = Math.round(v * 100) + '%'; },
        onInterim: (t) => (out.textContent = '👂 ' + t),
        onNumbers: (nums, t) => { out.textContent = `✅ Ik hoorde "${t}" → ${nums[0]}`; showDiag('klaar: getal gehoord'); report('ok:' + t); if (OFF) OFF.release(); },
        onNothing: (x) => { out.textContent = x === '?' ? 'Ik hoorde wel iets, maar geen getal. Zeg één getal, bijvoorbeeld "twaalf".' : 'Ik hoorde niks. Probeer nog eens.'; showDiag('klaar: niets gehoord'); report('nothing:' + x); if (OFF) OFF.release(); },
        onError: (e) => { out.textContent = SPEECH_ERR[e] || 'Fout: ' + e; showDiag('fout: ' + e); report('error:' + e); if (OFF) OFF.release(); },
      });
    };
    const dp = $('#delp');
    if (dp) dp.onclick = () => {
      if (dp.dataset.sure !== '1') { dp.dataset.sure = '1'; dp.textContent = 'Weet je het zeker? Klik nog een keer.'; return; }
      removePlayer(P.current); go(P.list.length > 1 ? 'who' : 'home');
    };
    $('#reset').onclick = (e) => {
      const b = e.currentTarget;
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Weet je het zeker? Klik nog een keer.'; return; }
      const name = S.name; const av = S.avatar; S = structuredClone(DEFAULTS); S.name = name; S.avatar = av; save(); go('home');
    };
  },
};

/* ================= oefensessie (rustig / hardop / juf / mondelinge toets) ================= */
let sess = null;

function startSession({ mode, tables, pool, n, level }) {
  const len = n || (mode === 'oral' ? S.settings.testLength : S.settings.length);
  sess = {
    mode, tables, level: level || 1, pool,
    deck: makeDeck(tables, len, pool),
    i: 0, results: [], started: Date.now(),
    typed: !canListen() && mode !== 'calm',
  };
  sess.useVoice = mode !== 'calm' && canListen();
  newQuestion();
  go('play');
}
function newQuestion() {
  sess.askedAt = performance.now();
  Object.assign(sess, { micHelp: false, input: '', tries: 0, status: 'ask', heard: '', msg: '', showHint: false, firstRecorded: false });
}
const cur = () => sess.deck[sess.i];
const isExam = () => sess.mode === 'oral';

const IDLE = ['Jij kan dit!', 'Rustig nadenken…', 'Wat is het antwoord?', 'Zet hem op!', 'Ik ben benieuwd!'];
// Aantal goede antwoorden op rij (eerste poging) aan het eind van de reeks.
function combo() { let n = 0; for (let k = sess.results.length - 1; k >= 0 && sess.results[k].ok; k--) n++; return n; }

function renderPlay() {
  const q = cur(); const [a, t] = q;
  const m = sess.mode;
  const pct = (sess.i / sess.deck.length) * 100;
  const title = m === 'juf' ? '🙋 Juf vraagt!' : m === 'oral' ? '🎤 Mondelinge toets' : m === 'voice' ? '🎤 Hardop zeggen' : '🧘 Rustig oefenen';
  const boxText = sess.status === 'reveal' ? qAns(q) : sess.input || '?';
  const pmc = q[2] === 'p' ? '#17b3a6' : '#ff8a3d';
  const qHtml = `<div class="question">${isPM(q)
    ? `<span style="color:${pmc}">${a}</span><span class="x">${q[2] === 'p' ? '+' : '−'}</span><span style="color:${pmc}">${t}</span>`
    : isDiv(q)
    ? `<span style="color:${color(t)}">${a * t}</span><span class="x">:</span><span style="color:${color(t)}">${t}</span>`
    : `<span style="color:${color(t)}">${a}</span><span class="x">×</span><span style="color:${color(t)}">${t}</span>`}<span class="x">=</span>
    <span class="answer-box ${sess.input ? 'filled' : ''}" id="box">${boxText}</span></div>`;
  const showPad = !sess.useVoice || sess.typed || taalhulp();
  const done = sess.status === 'good' || sess.status === 'reveal' || sess.status === 'exam-done';

  let stage;
  if (m === 'juf') {
    const kids = ['🧒', '👧🏽', '👦🏼', '🧑🏻', '👧', '👦🏾', '🧒🏼'];
    stage = `<div class="classroom">
      <div class="juf"><span class="face">👩‍🏫</span><div class="bubble">${esc(S.name)}, hoeveel is ${qSay(q)}?</div></div>
      <div class="card qcard ${sess.status === 'good' ? 'good' : sess.status === 'bad' || sess.status === 'reveal' ? 'bad' : ''}" style="margin-top:14px">${qHtml}</div>
      ${sess.level > 1 ? '<div class="timer"><div id="tbar"></div></div>' : ''}
      <div class="kids">${kids.map((k) => `<span>${k}</span>`).join('')}</div>
    </div>`;
  } else {
    stage = `<div class="card qcard ${sess.status === 'good' ? 'good' : sess.status === 'bad' || sess.status === 'reveal' ? 'bad' : ''}">${qHtml}</div>
      ${sess.level > 1 ? '<div class="timer"><div id="tbar"></div></div>' : ''}`;
  }

  app.innerHTML = `
    <div class="topbar">
      <button class="navbtn round" data-go="home" aria-label="Stoppen en naar het hoofdmenu">${icon('home')}</button>
      <div class="path" role="progressbar" aria-valuenow="${sess.i}" aria-valuemax="${sess.deck.length}" aria-label="Som ${sess.i + 1} van ${sess.deck.length}">
        ${sess.deck.map((_, k) => { const r = sess.results[k]; return `<i class="${k < sess.results.length ? (r.ok ? 'ok' : 'no') : k === sess.i ? 'now' : ''}"></i>`; }).join('')}
      </div>
      <span class="pill">${sess.i + 1}/${sess.deck.length}</span>
    </div>
    <h3 class="muted" style="margin:-4px 0 10px">${title}</h3>
    <div class="stack">
      ${stage}
      <div class="play-scene" style="background-image:url(img/plek/${{ calm: 'park', voice: 'straat', oral: 'toren', juf: 'klas' }[m] || 'park'}.webp)">
        <div class="feedback bubble-fb ${sess.status === 'good' ? 'good' : sess.status === 'bad' || sess.status === 'reveal' ? 'bad' : ''}" id="fb">${sess.msg || IDLE[sess.i % IDLE.length]}</div>
        ${owl(sess.status === 'good' ? (combo() >= 3 ? 'jump' : 'cheer') : sess.status === 'bad' || sess.status === 'reveal' ? 'think' : 'point', 'play-bonno')}
        ${taalhulp() ? '<button class="navbtn round hear" id="hear" aria-label="Som nog een keer horen">🔊</button>' : ''}
        ${combo() >= 3 && sess.status === 'good' ? `<span class="combo">🔥 ${combo()} op rij!</span>` : ''}
      </div>
      ${sess.micHelp ? micHelpHtml() : ''}
      ${sess.showHint ? `<div class="hint">💡 ${hintQ(q)}${dotsHtml(q)}</div>` : ''}
      ${done ? `<div class="center"><button class="btn big green" id="next">${sess.i + 1 < sess.deck.length ? 'Volgende ➡️' : 'Klaar! 🎉'}</button></div>` : ''}
      ${!done && sess.useVoice && !sess.typed ? `
        <button class="mic" id="mic" aria-label="Zeg je antwoord">🎤</button>
        <div class="heard" id="heard">${esc(sess.heard)}</div>
        <div class="center row" style="justify-content:center">
          ${!isExam() && sess.status === 'bad' && !sess.showHint ? '<button class="btn ghost" id="hintbtn">💡 Tip</button>' : ''}
          <button class="btn ghost" id="totype">⌨️ Liever typen</button>
        </div>` : ''}
      ${!done && showPad ? `
        <div class="pad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-d="${d}">${d}</button>`).join('')}
          <button class="del" data-d="del" aria-label="Wissen">⌫</button><button data-d="0">0</button><button class="ok" data-d="ok" aria-label="Controleren">✓</button>
        </div>
        <div class="center row" style="justify-content:center">
          ${!isExam() && sess.status === 'bad' && !sess.showHint ? '<button class="btn ghost" id="hintbtn">💡 Tip</button>' : ''}
          ${sess.useVoice ? '<button class="btn ghost" id="tovoice">🎤 Toch zeggen</button>' : ''}
        </div>` : ''}
    </div>`;

  const my = epoch;
  app.querySelectorAll('.pad button').forEach((b) => (b.onclick = () => padKey(b.dataset.d)));
  const nx = $('#next'); if (nx) { nx.onclick = nextQuestion; nx.focus(); }
  const hb = $('#hintbtn'); if (hb) hb.onclick = () => { sess.showHint = true; renderPlay(); };
  const tt = $('#totype'); if (tt) tt.onclick = () => { stopListening(); sess.typed = true; epoch++; renderPlay(); };
  const tv = $('#tovoice'); if (tv) tv.onclick = () => { sess.typed = false; epoch++; renderPlay(); askOut(); };
  const mic = $('#mic'); if (mic) mic.onclick = () => { if (listening) { stopListening(); setMic('idle'); setHeard('Druk op 🎤 als je klaar bent.'); } else startListening(my); };

  onKey = (e) => {
    if (done) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nextQuestion(); } return; }
    if (/^[0-9]$/.test(e.key)) padKey(e.key);
    else if (e.key === 'Backspace') padKey('del');
    else if (e.key === 'Enter') padKey('ok');
  };
}

function setMic(state) { const m = $('#mic'); if (!m) return; m.classList.toggle('listening', state === 'listening'); m.classList.toggle('speaking', state === 'speaking'); m.textContent = state === 'speaking' ? '🗣️' : state === 'listening' ? '👂' : '🎤'; }
function setHeard(t) { sess.heard = t; const h = $('#heard'); if (h) h.textContent = t; }

// Som voorlezen (indien aan) en daarna automatisch luisteren.
function askOut() {
  if (sess.mode === 'calm' && !taalhulp()) return;
  const my = epoch;
  const text = sess.mode === 'juf' ? `${S.name}, hoeveel is ${qSay(cur())}?` : qSay(cur());
  if (sess.useVoice && !sess.typed) setMic('speaking');
  speak(text, () => {
    if (my !== epoch) return;
    sess.askedAt = performance.now();
    if ((sess.mode === 'juf' || sess.mode === 'voice') && sess.level > 1) startTimer(my);
    if (sess.useVoice && !sess.typed) startListening(my);
    else setMic('idle');
  }, [qClip(cur(), 'q')]);
}

function startListening(my) {
  if (my !== epoch) return;
  listen({
    onLoading: () => { setMic('speaking'); setHeard(`👂 ${heroName()} leert luisteren… (alleen de eerste keer, even geduld)`); },
    onStart: () => { setMic('listening'); setHeard('Ik luister… 👂'); setTimeout(() => { if (listening) report('luistert-3s'); }, 3000); },
    onLevel: (v) => { const m = $('#mic'); if (m) m.style.setProperty('--lvl', v.toFixed(2)); },
    onInterim: (t) => { if (my === epoch) setHeard('👂 ' + t); },
    onNumbers: (nums, said) => {
      if (my !== epoch) return;
      setMic('idle');
      const ans = qAns(cur());
      const n = nums.includes(ans) ? ans : nums[0];
      sess.heard = `Ik hoorde: "${said}"`; report('ok:' + said);
      submit(n, true);
    },
    onNothing: (x) => { report('nothing:' + x); if (my !== epoch) return; setMic('idle'); setHeard('Ik hoorde geen getal. Druk op de microfoon 🎤 en zeg het nog eens.'); },
    onError: (err) => {
      report('error:' + err);
      if (my !== epoch) return;
      setMic('idle');
      if (err === 'no-speech' || err === 'aborted') { setHeard('Ik hoorde niks. Druk op de microfoon 🎤 als je klaar bent.'); return; }
      const msg = SPEECH_ERR[err] || 'Er ging iets mis met de microfoon. Druk nog eens op 🎤.';
      if (['not-allowed', 'unsupported', 'service-not-allowed', 'audio-capture', 'network', 'silent-mic'].includes(err)) {
        sess.typed = true; sess.msg = '⚠️ ' + msg; sess.micHelp = ['silent-mic', 'not-allowed', 'audio-capture'].includes(err); epoch++; renderPlay();
      } else setHeard(msg);
    },
  });
}

function startTimer(my) {
  const total = clockSecs() * 1000;
  const t0 = performance.now();
  const qi = sess.i; const s0 = sess;
  const tick = (now) => {
    if (sess !== s0 || sess.i !== qi || !['ask', 'bad'].includes(sess.status) || !$('#tbar')) return;
    const left = Math.max(0, 1 - (now - t0) / total);
    const bar = $('#tbar'); if (bar) bar.style.width = left * 100 + '%';
    if (left > 0) timerRAF = requestAnimationFrame(tick);
    else timeUp();
  };
  timerRAF = requestAnimationFrame(tick);
}
function timeUp() {
  stopListening();
  const q = cur(); const [a, t, op] = q;
  if (!sess.firstRecorded) { record(a, t, false, undefined, op); sess.firstRecorded = true; sess.results.push({ a, t, op, ok: false }); }
  sess.status = 'reveal';
  sess.msg = taalhulp() ? `${qText(q)} = ${qAns(q)}.` : `Geeft niks! ${qText(q)} = ${qAns(q)}. Zeg het maar even hardop na.`;
  sess.showHint = true;
  epoch++; renderPlay();
  speak(`Geeft niks, hoor. ${qSay(q)} is ${qAns(q)}.`, null, ['p11', qClip(q, 'r')]);
}

function padKey(d) {
  if (sess.status === 'good' || sess.status === 'reveal' || sess.status === 'exam-done') return;
  if (d === 'del') sess.input = sess.input.slice(0, -1);
  else if (d === 'ok') { if (sess.input) submit(parseInt(sess.input, 10), false); return; }
  else if (sess.input.length < 3) sess.input += d;
  const box = $('#box'); if (box) { box.textContent = sess.input || '?'; box.classList.toggle('filled', !!sess.input); }
}

function submit(n, spoken) {
  const q = cur(); const [a, t, op] = q;
  const ans = qAns(q);
  const ok = n === ans;
  sess.input = String(n);
  cancelAnimationFrame(timerRAF);
  stopListening();
  const ms = performance.now() - (sess.askedAt || performance.now());
  sess.fast = ok && !sess.firstRecorded && ms <= clockSecs() * 1000;
  if (!sess.firstRecorded) { record(a, t, ok, ms, op); sess.firstRecorded = true; sess.results.push({ a, t, op, ok }); if (ok) { S.stars++; save(); } }

  if (isExam()) {
    // Mondelinge toets: geen goed/fout per som, wel laten zien wat er gehoord is.
    sess.status = 'exam-done';
    sess.msg = spoken ? `${sess.heard} → ${n}` : `Jouw antwoord: ${n}`;
    epoch++; renderPlay();
    const my = epoch;
    setTimeout(() => { if (my === epoch) nextQuestion(); }, 1400);
    return;
  }

  epoch++;
  if (ok) {
    sess.status = 'good';
    const p = rand(PRAISE);
    sess.msg = (sess.tries ? 'Ja, nu klopt het! ' : p + ' ') + `${qText(q)} = ${ans} ⭐` + (sess.fast ? ' ⚡ Snel!' : '');
    sGood();
    renderPlay();
    const my = epoch;
    if (spoken || sess.useVoice) speak(sess.tries ? 'Ja, goed zo!' : p, null, [sess.tries ? 'p9' : PRAISE_CLIP(p)].filter(Boolean));
    setTimeout(() => { if (my === epoch) nextQuestion(); }, sess.useVoice && !sess.typed ? 1500 : 1100);
  } else {
    sess.tries++;
    sBad();
    if (sess.tries >= 2) {
      sess.status = 'reveal';
      sess.msg = `Het antwoord is ${ans}. Volgende keer weet je het!`;
      sess.showHint = true;
      renderPlay();
      if (sess.useVoice) speak(`${qSay(q)} is ${ans}.`, null, [qClip(q, 'r')]);
    } else {
      sess.status = 'bad';
      sess.msg = (spoken ? `${sess.heard}: ${n}. ` : '') + rand(TRY_AGAIN);
      sess.input = '';
      renderPlay();
      const my = epoch;
      if (sess.useVoice && !sess.typed) speak('Probeer nog eens.', () => { if (my === epoch) startListening(my); }, ['p10']);
    }
  }
}

function nextQuestion() {
  if (sess.i + 1 >= sess.deck.length) return endSession();
  sess.i++;
  newQuestion();
  epoch++;
  renderPlay();
  askOut();
}

function endSession() {
  touchStreak();
  const score = sess.results.filter((r) => r.ok).length;
  const wrong = sess.results.filter((r) => !r.ok).map((r) => toQ(r.a, r.t, r.op));
  const s = sess;
  const again = () => (s.mode === 'juf' ? go('jufIntro', { tables: s.tables, level: s.level, pool: s.pool }) : startSession({ mode: s.mode, tables: s.tables, pool: s.pool, n: s.deck.length, level: s.level }));
  if (s.mode === 'oral') {
    finishTest({ kind: 'mondeling', score, total: s.deck.length, wrong, secs: Math.round((Date.now() - s.started) / 1000), tables: s.tables, again });
    return;
  }
  let run = 0; let bestRun = 0;
  for (const r of s.results) { run = r.ok ? run + 1 : 0; bestRun = Math.max(bestRun, run); }
  checkTrophies({ event: 'session', mode: s.mode, level: s.level, score, total: s.deck.length, bestRun });
  go('result', { score, total: s.deck.length, wrong, mode: s.mode, level: s.level, again });
}

function finishTest({ kind, score, total, wrong, secs, tables, stampOn, again }) {
  touchStreak();
  const g = Math.round((score / total * 9 + 1) * 10) / 10;
  const grade = g.toLocaleString('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  S.stars += score >= total ? 10 : score >= total * 0.8 ? 5 : 2;
  S.history.push({ date: Date.now(), kind, score, total, grade, secs, tables });
  if (S.history.length > 50) S.history.shift();
  checkTrophies({ event: 'test', kind, score, total, g });
  save();
  const againFn = again || (() => go('sheet', { tables, n: total }));
  if (stampOn) {
    // Papieren toets: cijfer als stempel op het blad, resultaat eronder.
    stampOn.classList.add('graded');
    $('#sheettip')?.remove();
    stampOn.insertAdjacentHTML('beforeend', `<div class="grade">${grade}</div>`);
    const mins = Math.floor(secs / 60); const sec = secs % 60;
    stampOn.insertAdjacentHTML('afterend', `
      <div class="card stack center" style="margin-top:18px">
        <h2>${score} van de ${total} goed — cijfer ${grade}</h2>
        <p class="muted" style="margin:0">Tijd: ${mins ? mins + ' min ' : ''}${sec} sec</p>
        <p style="font-size:19px;margin:0">${score === total ? 'Alles goed! Jij bent er klaar voor! 🏆' : score >= total * 0.8 ? 'Heel goed! Oefen de rode sommen nog even.' : 'Goed geoefend! De rode sommen gaan we samen oefenen.'}</p>
        <div class="row" style="justify-content:center">
          ${wrong.length ? '<button class="btn orange" id="fix">💪 Oefen mijn foutjes</button>' : ''}
          <button class="btn green" id="again">🔁 Nieuwe toets</button>
          <button class="btn ghost" data-go="home">🏠 Home</button>
        </div>
      </div>`);
    if (score >= total * 0.8) { confetti(); tone([523, 659, 784, 1047], 0.16); }
    const f = $('#fix'); if (f) f.onclick = () => startSession({ mode: 'calm', tables: [], pool: wrong, n: Math.max(5, wrong.length * 2) });
    $('#again').onclick = againFn;
    return;
  }
  go('result', { score, total, wrong, grade, mode: 'oral', again: againFn });
}

/* ---------------- automatisch bijwerken ---------------- */
// deploy.sh schrijft bij elke publicatie een nieuw bouwnummer in build.js en version.json.
const BUSY = ['play', 'sheet', 'jufIntro'];
let updateReady = false;
async function checkUpdate() {
  if (!window.BUILD || document.visibilityState !== 'visible') return;
  try {
    const r = await fetch('version.json', { cache: 'no-store' });
    if (!r.ok) return;
    const { build } = await r.json();
    if (build && build !== window.BUILD) updateReady = true;
  } catch { return; /* offline: later opnieuw */ }
  applyUpdate();
}
function applyUpdate() {
  if (!updateReady) return;
  if (!BUSY.includes(currentScreen)) { location.reload(); return; }
  if (!$('#updbar')) {
    document.body.insertAdjacentHTML('beforeend', '<button id="updbar" class="updbar">✨ Er is een nieuwe versie. Tik om te verversen</button>');
    $('#updbar').onclick = () => location.reload();
  }
}
document.addEventListener('visibilitychange', checkUpdate);
setInterval(checkUpdate, 30 * 60 * 1000);
// Na een oefening terug op een rustig scherm: dan alsnog verversen.
const _go = go;
go = function (screen, opts) { _go(screen, opts); if (updateReady && !BUSY.includes(screen)) setTimeout(() => location.reload(), 300); };

/* ---------------- start ---------------- */
if (synth) synth.onvoiceschanged = () => {};
// Starten gebeurt in main.js (na trophies.js en games.js).
