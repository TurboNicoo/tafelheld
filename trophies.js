'use strict';
/* Bekers en de 3D-prijzenkast. Gebruikt de globale functies uit app.js (S, save, go, owl, ...). */

// Spelletjes: naam, symbool, vanaf welk niveau vrij (1 = meteen) en de doelen voor brons/zilver/goud.
const GAME_DEFS = [
  { id: 'balloon', name: 'Ballonnen knallen', em: '🎈', lv: 1, goals: [6, 12, 18], unit: 'goede ballonnen knallen' },
  { id: 'memory', name: 'Tafel-memory', em: '🃏', lv: 1, goals: null },
  { id: 'rocket', name: `${heroName()} vliegt`, em: '🦸', lv: 1, goals: [7, 13, 20], unit: 'keer omhoog vliegen' },
  { id: 'truefalse', name: 'Waar of niet waar?', em: '✅', lv: 2, goals: [10, 18, 26], unit: 'keer goed kiezen' },
  { id: 'missing', name: 'Wat mist er?', em: '🔎', lv: 3, goals: [6, 11, 16], unit: 'keer het missende getal vinden' },
  { id: 'stairs', name: 'Tafeltrap', em: '🪜', lv: 4, goals: [8, 15, 22], unit: 'treden omhoog klimmen' },
  { id: 'sprint', name: 'Tafelsprint', em: '⚡', lv: 5, goals: [8, 14, 20], unit: 'sommen goed typen in 1 minuut' },
];
const GAME_NAMES = Object.fromEntries(GAME_DEFS.map((d) => [d.id, d.name]));
const GAME_EM = Object.fromEntries(GAME_DEFS.map((d) => [d.id, d.em]));
const GAME_GOALS = Object.fromEntries(GAME_DEFS.map((d) => [d.id, d.goals
  ? d.goals.map((n) => `${n} ${d.unit}.`)
  : ['Speel memory helemaal uit.', 'Speel memory uit met hooguit 2 keer zoveel beurten als paren.', 'Speel memory uit met hooguit 2 beurten meer dan paren.']]));
const allGold = () => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((t) => mastery(t) === 100);
// Deeltafels: hoeveel deelsommen zijn groen (2× achter elkaar goed)?
function divGood(tables = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  let n = 0; for (const t of tables) for (let a = 1; a <= 10; a++) if (factState(a, t, 'd') === 'good') n++;
  return n;
}
const goldCount = () => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((t) => mastery(t) === 100).length;

const TROPHIES = [
  { id: 'start', name: 'Eerste stap', how: 'Maak je eerste oefenronde, toets of spelletje af.', tier: 'brons', em: '👣', test: (c) => !!c.event },
  { id: 'juf', name: 'Dappere leerling', how: 'Speel een ronde "Juf vraagt!".', tier: 'brons', em: '🙋', test: (c) => c.event === 'session' && c.mode === 'juf' },
  { id: 'dag3', name: '3 dagen op rij', how: 'Oefen 3 dagen achter elkaar.', tier: 'brons', em: '📅', test: () => S.streak >= 3 },
  { id: 'ster100', name: '100 sterren', how: 'Verzamel 100 sterren.', tier: 'brons', em: '⭐', test: () => S.stars >= 100 },
  { id: 'rij10', name: '10 op rij', how: 'Beantwoord 10 sommen achter elkaar goed.', tier: 'zilver', em: '🔥', test: (c) => (c.bestRun || 0) >= 10 },
  { id: 'perfect', name: 'Foutloos', how: 'Maak een oefenronde van 10 sommen zonder fouten.', tier: 'zilver', em: '💯', test: (c) => c.event === 'session' && c.total >= 10 && c.score === c.total },
  { id: 'toets8', name: 'Toetsheld', how: 'Haal een 8 of hoger op een proeftoets.', tier: 'zilver', em: '✏️', test: (c) => c.event === 'test' && c.g >= 8 },
  { id: 'ster500', name: '500 sterren', how: 'Verzamel 500 sterren.', tier: 'zilver', em: '🌟', test: () => S.stars >= 500 },
  { id: 'toets10', name: 'Een dikke tien', how: 'Maak een proeftoets van 10 of meer sommen helemaal goed.', tier: 'goud', em: '📝', test: (c) => c.event === 'test' && c.total >= 10 && c.score === c.total },
  { id: 'mondeling', name: 'Praatkampioen', how: 'Haal een 8 of hoger op een mondelinge toets.', tier: 'goud', em: '🎤', test: (c) => c.event === 'test' && c.kind === 'mondeling' && c.g >= 8 },
  { id: 'juf3', name: 'Klasse-held', how: '"Juf vraagt!" met je klokje en 9 of meer goed, vanaf niveau 3.', tier: 'goud', em: '⚡', test: (c) => c.event === 'session' && c.mode === 'juf' && c.level > 1 && levelNow() >= 2 && c.score >= 9 },
  { id: 'dag7', name: 'Weekkampioen', how: 'Oefen 7 dagen achter elkaar.', tier: 'goud', em: '🗓️', test: () => S.streak >= 7 },
  { id: 'goud1', name: 'Gouden tafel', how: 'Haal goud op een tafel: alle 10 sommen groen.', tier: 'goud', em: '🏅', test: () => goldCount() >= 1 },
  { id: 'goud5', name: 'Vijf keer goud', how: 'Haal goud op 5 tafels.', tier: 'goud', em: '🎖️', test: () => goldCount() >= 5 },
  { id: 'ster1000', name: 'Sterrenregen', how: 'Verzamel 1000 sterren.', tier: 'goud', em: '💫', test: () => S.stars >= 1000 },
  ...GAME_DEFS.map((d) => d.id).flatMap((g) => ['brons', 'zilver', 'goud'].map((tier, k) => ({
    id: `${g}-${tier}`, name: `${GAME_NAMES[g]}: ${tier}`, how: GAME_GOALS[g][k], tier,
    em: GAME_EM[g], game: g,
    test: (c) => c.event === 'game' && c.game === g && c.tierWon >= k + 1,
  }))),
  { id: 'deel1', name: 'Eerste deelsom', how: 'Maak je eerste deelsom goed, zoals 12 : 3 = 4.', tier: 'brons', em: '➗', test: () => Object.entries(S.stats).some(([k, s]) => k[0] === 'd' && s.r > 0) },
  { id: 'deel2', name: 'Makkelijke deeltafels', how: 'Ken de deeltafels van 1, 2, 5 en 10 (alle 40 sommen groen).', tier: 'zilver', em: '✂️', test: () => divGood([1, 2, 5, 10]) === 40 },
  { id: 'deel3', name: 'Deelkampioen', how: 'Ken alle 100 deelsommen (alles groen).', tier: 'goud', em: '🍰', test: () => divGood() === 100 },
  { id: 'kampioen', name: 'Tafelkampioen', how: 'Haal goud op alle 10 tafels. De mooiste beker van allemaal!', tier: 'diamant', em: '👑', test: allGold },
];
const trophyCount = () => TROPHIES.filter((t) => S.trophies && S.trophies[t.id]).length;

/* ---------- beker tekenen ---------- */
const METAL = {
  brons: ['#ffd9b5', '#d9894a', '#8a4a1c'],
  zilver: ['#ffffff', '#cdd5df', '#7d8a9b'],
  goud: ['#fff6bf', '#ffc61a', '#b37b00'],
  diamant: ['#ecfdff', '#7fd9ff', '#3a6fd5'],
  dicht: ['#5a5178', '#3f3860', '#2a2443'],
};
let cupSeq = 0;
function cupSVG(tier, emblem, locked = false) {
  const [c1, c2, c3] = METAL[locked ? 'dicht' : tier];
  const id = 'cg' + (++cupSeq);
  return `<svg class="cup" viewBox="0 0 100 132" aria-hidden="true">
    <defs>
      <linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${c3}"/><stop offset=".35" stop-color="${c1}"/><stop offset=".6" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient>
      <linearGradient id="${id}w" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8a5a2b"/><stop offset="1" stop-color="#5a3412"/></linearGradient>
    </defs>
    <path d="M24 26 C4 26 6 56 30 58" fill="none" stroke="url(#${id})" stroke-width="7" stroke-linecap="round"/>
    <path d="M76 26 C96 26 94 56 70 58" fill="none" stroke="url(#${id})" stroke-width="7" stroke-linecap="round"/>
    <path d="M20 16 H80 Q80 66 50 74 Q20 66 20 16 Z" fill="url(#${id})"/>
    <ellipse cx="50" cy="16" rx="30" ry="6" fill="${c1}" opacity=".95"/>
    <ellipse cx="50" cy="17" rx="25" ry="3.6" fill="${c3}" opacity=".45"/>
    <path d="M30 24 Q30 52 44 64" stroke="#fff" stroke-opacity="${locked ? 0.08 : 0.55}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <rect x="44" y="72" width="12" height="14" fill="url(#${id})"/>
    <ellipse cx="50" cy="88" rx="12" ry="4" fill="${c2}"/>
    <path d="M32 98 L68 98 L64 90 L36 90 Z" fill="url(#${id})"/>
    <rect x="26" y="98" width="48" height="22" rx="3" fill="url(#${id}w)"/>
    <rect x="34" y="104" width="32" height="9" rx="2" fill="${locked ? '#4a4266' : '#ffd66b'}"/>
    ${tier === 'diamant' && !locked ? '<path d="M78 8 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z" fill="#fff"/><path d="M14 40 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" fill="#fff"/>' : ''}
    <text x="50" y="${locked ? 50 : 49}" text-anchor="middle" font-size="${locked ? 26 : 24}" ${locked ? 'fill="#8d84b0" font-weight="700" font-family="Fredoka, sans-serif"' : ''}>${locked ? '?' : emblem}</text>
  </svg>`;
}
// Beker met "dikte": een paar lagen achter elkaar, zodat hij bij draaien echt 3D oogt.
function cup3D(tier, emblem, locked = false, layers = 6) {
  const svg = cupSVG(tier, emblem, locked);
  let out = '';
  for (let k = 0; k < layers; k++) out += `<div class="cup-layer" style="transform:translateZ(${(k - (layers - 1) / 2) * 1.4}px);${k < layers - 1 ? 'filter:brightness(.7)' : ''}">${svg}</div>`;
  return `<div class="cup3d">${out}</div>`;
}

/* ---------- echte 3D (three.js), met de SVG-beker als reserve ---------- */
let T3P = null;
function load3D() {
  if (!T3P) {
    const ok = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
    T3P = ok ? import('./trophy3d.js?v=' + (window.BUILD || VERSION)).catch(() => null) : Promise.resolve(null);
  }
  return T3P;
}
// Plaats in `holder` een draaiende 3D-beker (of de SVG als 3D niet kan).
function spinInto(holder, tier, em) {
  holder.innerHTML = cup3D(tier, em, false, 9);
  load3D().then((m) => {
    if (!m || !holder.isConnected) return;
    const c = document.createElement('canvas'); c.className = 'spin3d';
    holder.innerHTML = ''; holder.appendChild(c);
    try { m.spinView(c, tier, em); } catch { holder.innerHTML = cup3D(tier, em, false, 9); }
  });
}
// Stilstaand 3D-plaatje van een beker in een <img data-cup="tier|em|locked">
function fillCupImages(root = document) {
  load3D().then((m) => {
    if (!m) return;
    root.querySelectorAll('[data-cup]').forEach((el) => {
      const [tier, em, locked] = el.dataset.cup.split('|');
      try { el.innerHTML = `<img alt="" src="${m.snapshot(tier, em, locked === '1', 180)}">`; } catch { /* SVG blijft staan */ }
    });
  });
}

/* ---------- bekers vrijspelen ---------- */
const pendingTrophies = [];
function checkTrophies(ctx = {}) {
  S.trophies = S.trophies || {};
  for (const t of TROPHIES) {
    if (S.trophies[t.id]) continue;
    let ok = false;
    try { ok = !!t.test(ctx); } catch { ok = false; }
    if (ok) { S.trophies[t.id] = Date.now(); pendingTrophies.push(t); }
  }
  save();
}
// Na elk schermwissel: nieuwe bekers vieren (niet tijdens een oefening of spel).
const _goT = go;
go = function (screen, opts) {
  _goT(screen, opts);
  if (pendingTrophies.length && !BUSY.includes(screen)) setTimeout(showNextTrophy, 600);
};
function trophyModal(t, { fresh }) {
  closeModal();
  const when = S.trophies[t.id] ? new Date(S.trophies[t.id]).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  document.body.insertAdjacentHTML('beforeend', `
    <div class="modal" id="modal" role="dialog" aria-modal="true" aria-label="${esc(t.name)}">
      <div class="modal-card tier-${t.tier}">
        ${fresh ? `<div class="ribbon">Nieuwe beker!</div>` : ''}
        <div class="spin-wrap"><div class="spin-stage" id="spinstage"></div><img class="spin-bonno" src="img/helden/${HERO()}-juichen.webp" alt="${heroName()} juicht"></div>
        <h2>${esc(t.name)}</h2>
        <p class="tier-label">${t.tier === 'diamant' ? '💎 Diamanten beker' : t.tier[0].toUpperCase() + t.tier.slice(1) + 'en beker'}</p>
        <p style="margin:0">${esc(t.how)}</p>
        ${when ? `<p class="muted" style="margin:0;font-size:14px">Gewonnen op ${when}</p>` : ''}
        <button class="btn big green" id="mclose">${fresh ? 'Zet in mijn prijzenkast 🏆' : 'Mooi!'}</button>
      </div>
    </div>`);
  spinInto($('#spinstage'), t.tier, t.em);
  gameSay(fresh ? ['c-nieuw', 'c-' + t.id] : ['c-' + t.id], true);
  $('#mclose').onclick = () => { closeModal(); if (fresh) setTimeout(showNextTrophy, 250); };
  $('#modal').onclick = (e) => { if (e.target.id === 'modal') $('#mclose').click(); };
  $('#mclose').focus();
  if (fresh) { confetti(180); tone([523, 659, 784, 1047, 1319], 0.14); }
}
function closeModal() { const m = $('#modal'); if (m) m.remove(); }
function showNextTrophy() {
  if (BUSY.includes(currentScreen) || $('#modal')) return;
  const t = pendingTrophies.shift();
  if (t) trophyModal(t, { fresh: true });
}

/* ---------- de 3D-prijzenkast ---------- */
// Bonno's tip: de eerstvolgende beker die je kunt halen.
function nextCupHint() {
  const order = { brons: 0, zilver: 1, goud: 2, diamant: 3 };
  const open = TROPHIES.filter((t) => !S.trophies[t.id] && (!t.game || unlocked(GAME_DEFS.find((d) => d.id === t.game))));
  open.sort((x, y) => order[x.tier] - order[y.tier]);
  return open[0];
}
SCREENS.cabinet = function ({ tab } = {}) {
  tab = tab || sessionStorage.getItem('tafelheld-kast') || 'oefen';
  sessionStorage.setItem('tafelheld-kast', tab);
  const n = trophyCount();
  const list = TROPHIES.filter((t) => (tab === 'spel' ? !!t.game : !t.game));
  const cnt = (arr) => arr.filter((t) => S.trophies[t.id]).length;
  const oef = TROPHIES.filter((t) => !t.game); const spel = TROPHIES.filter((t) => t.game);
  const perShelf = innerWidth < 600 ? 4 : 5;
  const rows = Math.ceil(list.length / perShelf);
  const hint = nextCupHint();
  const say = n === 0 ? `Hoi ${esc(S.name)}! Deze kast is nog leeg. Zullen we hem samen vullen?`
    : n === TROPHIES.length ? `WAUW ${esc(S.name)}! Alle ${n} bekers! Jij bent een echte kampioen!`
      : `Wauw ${esc(S.name)}, al <b>${n}</b> ${n === 1 ? 'beker' : 'bekers'}!`;
  app.innerHTML = `
    ${topbar('Mijn prijzenkast', 'home', 'trophy')}
    <div class="cab-hero">
      <div class="cab-rays"></div>
      <img src="img/helden/${HERO()}-wijzen.webp" alt="${heroName()}">
      <div class="speech">${say}${hint ? `<br><span class="hint-next">Volgende beker: <b>${esc(hint.name)}</b><br>${esc(hint.how)}</span>` : ''}</div>
    </div>
    <div class="cab-tabs">
      <button class="${tab === 'oefen' ? 'on' : ''}" data-tab="oefen">${icon('medal')}<span>Oefenbekers</span><em>${cnt(oef)}/${oef.length}</em></button>
      <button class="${tab === 'spel' ? 'on' : ''}" data-tab="spel">${icon('games')}<span>Spelbekers</span><em>${cnt(spel)}/${spel.length}</em></button>
    </div>
    <div class="cab3d-wrap" id="cabwrap"><div class="cab3d-loading">${owl('happy', 'owl-sm')}<span>De kast gaat open…</span></div></div>
    <p class="center lead" style="margin-top:10px">Tik op een beker om hem te bekijken. Sleep opzij om de kast te draaien.</p>
    <div class="cab-legend">
      ${['brons', 'zilver', 'goud', 'diamant'].map((tier) => {
        const all = TROPHIES.filter((t) => t.tier === tier);
        const won = all.filter((t) => S.trophies[t.id]).length;
        return `<span class="tier-${tier}"><i></i>${tier[0].toUpperCase() + tier.slice(1)} ${won}/${all.length}</span>`;
      }).join('')}
    </div>
    <div class="center" style="margin-top:16px"><button class="btn big" data-go="games">${icon('games')} Speel en win bekers</button></div>`;
  app.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => go('cabinet', { tab: b.dataset.tab })));
  const wrap = $('#cabwrap');
  const pick = (id) => {
    const t = TROPHIES.find((x) => x.id === id);
    if (S.trophies[t.id]) setTimeout(() => trophyModal(t, { fresh: false }), 650);
    else { toast(`🔒 ${t.how}`); gameSay(['c-' + t.id], true); }
  };
  load3D().then((m) => {
    if (!wrap.isConnected) return;
    if (m && !S.settings.rustig) {
      try {
        const c = document.createElement('canvas'); c.className = 'cab3d';
        const W = perShelf * 1.25 + 1.5; const H = rows * 1.75 + 1.6 + 2.3;
        c.style.aspectRatio = `${W} / ${H}`;
        wrap.innerHTML = ''; wrap.appendChild(c);
        m.cabinetView(c, list.map((t) => ({ id: t.id, tier: t.tier, em: t.em, won: !!S.trophies[t.id] })), perShelf, pick,
          { name: `${S.name}s prijzenkast`, bonno: `img/helden/${HERO()}-${n ? 'juichen' : 'zwaaien'}.webp`, velvet: HERO() === 'lettie' ? ['#3f6fd8', '#0f1f55'] : null });
        return;
      } catch { /* val terug op 2D */ }
    }
    wrap.innerHTML = `<div class="cups flat">${list.map((t) => `<button class="cup-slot ${S.trophies[t.id] ? 'won' : 'locked'}" data-id="${t.id}">${cup3D(t.tier, t.em, !S.trophies[t.id], 3)}</button>`).join('')}</div>`;
    wrap.querySelectorAll('.cup-slot').forEach((b) => (b.onclick = () => pick(b.dataset.id)));
  });
};

function toast(msg) {
  const old = $('#toast'); if (old) old.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="toast" id="toast">${esc(msg)}</div>`);
  setTimeout(() => { const t = $('#toast'); if (t) t.remove(); }, 2600);
}
