'use strict';
/* Bekers en de 3D-prijzenkast. Gebruikt de globale functies uit app.js (S, save, go, owl, ...). */

const GAME_NAMES = { balloon: 'Ballonnen knallen', memory: 'Tafel-memory', rocket: 'Raketrace' };
const GAME_GOALS = {
  balloon: ['Knal 6 goede ballonnen.', 'Knal 12 goede ballonnen.', 'Knal 18 goede ballonnen.'],
  memory: ['Speel memory helemaal uit.', 'Speel memory uit in 12 beurten of minder.', 'Speel memory uit in 8 beurten of minder.'],
  rocket: ['Vlieg 7 stappen hoog.', 'Vlieg 13 stappen hoog.', 'Vlieg 20 stappen hoog.'],
};
const allGold = () => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((t) => mastery(t) === 100);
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
  { id: 'juf3', name: 'Klasse-held', how: '"Juf vraagt!" op ⚡ Snel met 9 of meer goed.', tier: 'goud', em: '⚡', test: (c) => c.event === 'session' && c.mode === 'juf' && c.level === 3 && c.score >= 9 },
  { id: 'dag7', name: 'Weekkampioen', how: 'Oefen 7 dagen achter elkaar.', tier: 'goud', em: '🗓️', test: () => S.streak >= 7 },
  { id: 'goud1', name: 'Gouden tafel', how: 'Haal goud op een tafel: alle 10 sommen groen.', tier: 'goud', em: '🏅', test: () => goldCount() >= 1 },
  { id: 'goud5', name: 'Vijf keer goud', how: 'Haal goud op 5 tafels.', tier: 'goud', em: '🎖️', test: () => goldCount() >= 5 },
  { id: 'ster1000', name: 'Sterrenregen', how: 'Verzamel 1000 sterren.', tier: 'goud', em: '💫', test: () => S.stars >= 1000 },
  ...['balloon', 'memory', 'rocket'].flatMap((g) => ['brons', 'zilver', 'goud'].map((tier, k) => ({
    id: `${g}-${tier}`, name: `${GAME_NAMES[g]}: ${tier}`, how: GAME_GOALS[g][k], tier,
    em: { balloon: '🎈', memory: '🃏', rocket: '🚀' }[g], game: g,
    test: (c) => c.event === 'game' && c.game === g && c.tierWon >= k + 1,
  }))),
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
        <div class="spin-stage">${cup3D(t.tier, t.em, false, 9)}</div>
        <h2>${esc(t.name)}</h2>
        <p class="tier-label">${t.tier === 'diamant' ? '💎 Diamanten beker' : t.tier[0].toUpperCase() + t.tier.slice(1) + 'en beker'}</p>
        <p style="margin:0">${esc(t.how)}</p>
        ${when ? `<p class="muted" style="margin:0;font-size:14px">Gewonnen op ${when}</p>` : ''}
        <button class="btn big green" id="mclose">${fresh ? 'Zet in mijn prijzenkast 🏆' : 'Mooi!'}</button>
      </div>
    </div>`);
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
SCREENS.cabinet = function () {
  const n = trophyCount();
  const perShelf = innerWidth < 600 ? 4 : 5;
  const shelves = [];
  for (let k = 0; k < TROPHIES.length; k += perShelf) shelves.push(TROPHIES.slice(k, k + perShelf));
  app.innerHTML = `
    ${topbar('🏆 Mijn prijzenkast')}
    <p class="center" style="margin:-4px 0 14px;font-size:18px">Je hebt <b>${n}</b> van de <b>${TROPHIES.length}</b> bekers. Tik op een beker!</p>
    <div class="cab-scene" id="scene">
      <div class="cabinet" id="cab">
        <div class="cab-crest"><span>🏆 ${esc(S.name)}s prijzenkast</span></div>
        <div class="cab-inner">
          ${shelves.map((row) => `
            <div class="shelf">
              <div class="cups">${row.map((t) => {
                const won = !!S.trophies[t.id];
                return `<button class="cup-slot ${won ? 'won' : 'locked'} tier-${t.tier}" data-id="${t.id}" aria-label="${won ? esc(t.name) : 'Nog niet gewonnen: ' + esc(t.how)}">
                  ${cup3D(t.tier, t.em, !won, won ? 5 : 3)}<span class="shadow"></span></button>`;
              }).join('')}</div>
              <div class="plank"><i></i></div>
            </div>`).join('')}
        </div>
        <div class="glass"></div>
      </div>
    </div>
    <div class="cab-legend">
      ${['brons', 'zilver', 'goud', 'diamant'].map((tier) => {
        const all = TROPHIES.filter((t) => t.tier === tier);
        const won = all.filter((t) => S.trophies[t.id]).length;
        return `<span class="tier-${tier}"><i></i>${tier[0].toUpperCase() + tier.slice(1)} ${won}/${all.length}</span>`;
      }).join('')}
    </div>
    <div class="center" style="margin-top:14px"><button class="btn" data-go="games">🎮 Speel een spelletje en win bekers</button></div>`;

  // Kantelen met vinger of muis
  const scene = $('#scene'); const cab = $('#cab');
  const tilt = (x, y) => { cab.style.setProperty('--ry', ((x - 0.5) * 34).toFixed(1) + 'deg'); cab.style.setProperty('--rx', ((0.5 - y) * 18 + 4).toFixed(1) + 'deg'); };
  scene.addEventListener('pointermove', (e) => { const r = scene.getBoundingClientRect(); tilt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
  scene.addEventListener('pointerleave', () => { cab.style.removeProperty('--ry'); cab.style.removeProperty('--rx'); });

  app.querySelectorAll('.cup-slot').forEach((b) => (b.onclick = () => {
    const t = TROPHIES.find((x) => x.id === b.dataset.id);
    if (S.trophies[t.id]) {
      b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
      setTimeout(() => trophyModal(t, { fresh: false }), 700);
    } else {
      toast(`🔒 ${t.how}`);
    }
  }));
};

function toast(msg) {
  const old = $('#toast'); if (old) old.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="toast" id="toast">${esc(msg)}</div>`);
  setTimeout(() => { const t = $('#toast'); if (t) t.remove(); }, 2600);
}
