'use strict';
/* Rekenspelletjes met de tafels: Ballonnen knallen, Tafel-memory en Raketrace. Elk spel heeft brons/zilver/goud. */

BUSY.push('balloon', 'memory', 'rocket');
const GAME_TIERS = {
  balloon: (s) => (s >= 18 ? 3 : s >= 12 ? 2 : s >= 6 ? 1 : 0),
  rocket: (s) => (s >= 20 ? 3 : s >= 13 ? 2 : s >= 7 ? 1 : 0),
  memory: (moves) => (moves <= 8 ? 3 : moves <= 12 ? 2 : 1),
};
const TIER_NAME = ['', 'brons', 'zilver', 'goud'];
const gameTables = () => (S.tables && S.tables.length ? S.tables : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
let qShown = performance.now();
const nextQ = (prev) => { qShown = performance.now(); let q; let n = 0; do { q = makeDeck(gameTables(), 1)[0]; } while (prev && q[0] === prev[0] && q[1] === prev[1] && ++n < 5); return q; };
// Geloofwaardige foute antwoorden: buren uit dezelfde tafel en net ernaast.
function wrongs(a, t, n) {
  const ans = a * t; const set = new Set();
  const cand = [(a + 1) * t, (a - 1) * t, a * (t + 1), a * (t - 1), ans + 1, ans - 1, ans + 2, ans - 2, ans + 10, ans - 10, (a + 2) * t];
  for (const c of cand.sort(() => Math.random() - 0.5)) { if (c > 0 && c !== ans && c <= 110) set.add(c); if (set.size >= n) break; }
  return [...set];
}

/* ---------- spelletjes-overzicht ---------- */
SCREENS.games = function () {
  const sel = new Set(gameTables());
  const card = (g, ico, cls, desc) => {
    const best = (S.games[g] && S.games[g].best);
    const bg = { balloon: 'park', memory: 'toren', rocket: 'wolkenbasis' }[g];
    return `<div class="gcard ${cls}"><span class="g-bg" style="background-image:url(img/plek/${bg}.webp)"></span>
      <div class="gtop"><span class="gico">${icon(ico)}</span><div><b>${GAME_NAMES[g]}</b><div class="gdesc">${desc}</div></div></div>
      <div class="gcups">${['brons', 'zilver', 'goud'].map((tier) => `<span class="mini-cup ${S.trophies[g + '-' + tier] ? '' : 'off'}" data-cup="${tier}|${{ balloon: '🎈', memory: '🃏', rocket: '🚀' }[g]}|${S.trophies[g + '-' + tier] ? 0 : 1}">${cupSVG(tier, '', !S.trophies[g + '-' + tier])}</span>`).join('')}
        <span class="gbest">${best != null ? (g === 'memory' ? `Beste: ${best} beurten` : `Record: ${best}`) : 'Nog niet gespeeld'}</span></div>
      <button class="btn big green" data-play="${g}">Spelen ▶</button>
    </div>`;
  };
  const draw = () => {
    app.innerHTML = `
      ${topbar('Spelletjes', 'home', 'games')}
      <div class="stack">
        <div class="card stack">
          <h3>Met welke tafels speel je?</h3>
          <div class="tables">${Array.from({ length: 10 }, (_, i) => i + 1).map((t) => `<button class="tchip ${sel.has(t) ? 'on' : ''}" data-t="${t}" style="${sel.has(t) ? `background:${color(t)}` : `color:${color(t)}`}">${t}</button>`).join('')}</div>
        </div>
        <div class="games">
          ${card('balloon', 'balloon', 'g-balloon', 'Tik op de ballon met het goede antwoord, voordat hij wegvliegt!')}
          ${card('memory', 'cards', 'g-memory', 'Draai kaartjes om en zoek de som en het antwoord die bij elkaar horen.')}
          ${card('rocket', 'rocket', 'g-rocket', 'Kies het goede antwoord en laat je raket zo hoog mogelijk vliegen!')}
        </div>
      </div>`;
    app.querySelectorAll('.tchip').forEach((b) => (b.onclick = () => { const t = +b.dataset.t; if (sel.has(t) && sel.size > 1) sel.delete(t); else sel.add(t); S.tables = [...sel].sort((x, y) => x - y); save(); draw(); }));
    app.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => go(b.dataset.play)));
    fillCupImages(app);
  };
  draw();
};

/* ---------- gedeeld: einde van een spel ---------- */
function gameOver(g, { score, moves, bestRun, secs }) {
  const val = g === 'memory' ? moves : score;
  const tierWon = GAME_TIERS[g](val);
  S.games[g] = S.games[g] || { best: null, plays: 0 };
  const prev = S.games[g].best;
  const record = prev == null || (g === 'memory' ? val < prev : val > prev);
  if (record) S.games[g].best = val;
  S.games[g].plays++;
  S.stars += g === 'memory' ? 4 + tierWon * 2 : score;
  touchStreak();
  checkTrophies({ event: 'game', game: g, tierWon, score, bestRun: bestRun || 0 });
  const next = tierWon < 3 ? GAME_GOALS[g][tierWon] : '';
  app.innerHTML = `
    <div class="card stack center" style="max-width:600px;margin:3vh auto 0">
      ${owl(tierWon ? 'cheer' : 'happy', 'owl-lg')}
      <h1>${g === 'memory' ? `Klaar in ${moves} beurten!` : `${score} punten!`}</h1>
      ${record && prev != null ? '<p class="newrec">🎉 Nieuw record!</p>' : ''}
      ${tierWon ? `<div class="won-cup" id="woncup"></div>
        <p style="font-size:20px;margin:0">Je speelde een <b>${TIER_NAME[tierWon]}en</b> beker bij elkaar!</p>` : '<p style="font-size:20px;margin:0">Bijna een beker! Probeer het nog eens.</p>'}
      ${next ? `<p class="muted" style="margin:0">Volgende beker: ${next}</p>` : '<p class="muted" style="margin:0">Je hebt de gouden beker! Wat een kanjer!</p>'}
      ${secs ? `<p class="muted" style="margin:0;font-size:14px">Tijd: ${secs} sec</p>` : ''}
      <div class="row" style="justify-content:center">
        <button class="btn green" data-go="${g}">🔁 Nog een keer</button>
        <button class="btn" data-go="games">🎮 Spelletjes</button>
        <button class="btn ghost" data-go="cabinet">🏆 Prijzenkast</button>
        <button class="btn ghost" data-go="home">🏠 Menu</button>
      </div>
    </div>`;
  if (tierWon) { confetti(120); spinInto($('#woncup'), TIER_NAME[tierWon], { balloon: '🎈', memory: '🃏', rocket: '🚀' }[g]); }
  currentScreen = 'gameover';
  if (pendingTrophies.length) setTimeout(showNextTrophy, 1400);
}

function gameHeader(title, extra = '') {
  return `<div class="topbar">
    <button class="navbtn round" data-go="games" aria-label="Terug naar de spelletjes">${icon('back')}</button>
    ${homeBtn()}
    <div class="timer-bar"><div id="gtime"></div></div>
    <span class="pill gold" id="gscore">${extra}</span>
  </div><h3 class="muted" style="margin:-6px 0 8px">${title}</h3>`;
}
function runTimer(ms, my, onEnd) {
  const t0 = performance.now();
  const tick = (now) => {
    if (my !== epoch) return;
    const left = Math.max(0, 1 - (now - t0) / ms);
    const bar = $('#gtime');
    if (bar) { bar.style.width = left * 100 + '%'; bar.classList.toggle('low', left < 0.2); }
    if (left > 0) requestAnimationFrame(tick); else onEnd();
  };
  requestAnimationFrame(tick);
}

/* ---------- 1. Ballonnen knallen ---------- */
SCREENS.balloon = function () {
  const my = epoch;
  let score = 0; let q = nextQ(); let missed = false; let sinceRight = 0; let run = 0; let bestRun = 0; let over = false;
  const BCOL = ['#ff5d73', '#ff8a3d', '#ffc53d', '#5cd65c', '#2ec4b6', '#3da5ff', '#8b6cff', '#f0479f'];
  app.innerHTML = `${gameHeader(`${icon('balloon', 'tb-ic')} Ballonnen knallen`, '🎈 0')}
    <div class="gq" id="gq">${q[0]} × ${q[1]} = ?</div>
    <div class="balloon-sky" id="sky"><div class="cloud c1"></div><div class="cloud c2"></div></div>`;
  const sky = $('#sky');
  const showQ = () => { $('#gq').textContent = `${q[0]} × ${q[1]} = ?`; $('#gq').classList.remove('flash'); void $('#gq').offsetWidth; $('#gq').classList.add('flash'); };
  const spawn = () => {
    if (my !== epoch || over) return;
    const ans = q[0] * q[1];
    const right = sinceRight >= 2 || Math.random() < 0.38;
    const val = right ? ans : rand(wrongs(q[0], q[1], 4));
    sinceRight = right ? 0 : sinceRight + 1;
    const b = document.createElement('button');
    b.className = 'balloon'; b.dataset.v = val;
    const col = rand(BCOL);
    b.style.setProperty('--x', (6 + Math.random() * 74) + '%');
    b.style.setProperty('--dur', (6.5 + Math.random() * 2) + 's');
    b.style.setProperty('--sway', (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 14) + 'px');
    b.innerHTML = `<svg viewBox="0 0 80 120" aria-hidden="true"><path d="M40 92 q-6 12 2 26" stroke="#8a7fb0" stroke-width="2" fill="none"/>
      <ellipse cx="40" cy="44" rx="34" ry="42" fill="${col}"/><ellipse cx="28" cy="28" rx="8" ry="13" fill="#fff" opacity=".35"/>
      <polygon points="34,86 46,86 40,94" fill="${col}"/></svg><span>${val}</span>`;
    b.setAttribute('aria-label', 'Ballon ' + val);
    b.onpointerdown = (e) => {
      e.preventDefault();
      if (over || b.classList.contains('pop')) return;
      if (+b.dataset.v === q[0] * q[1]) {
        b.classList.add('pop'); sGood(); score++; run++; bestRun = Math.max(bestRun, run);
        if (!missed) record(q[0], q[1], true, performance.now() - qShown);
        $('#gscore').textContent = '🎈 ' + score;
        q = nextQ(q); missed = false; sinceRight = 2; showQ();
        setTimeout(() => b.remove(), 300);
      } else {
        b.classList.add('wrong'); sBad(); run = 0;
        if (!missed) { record(q[0], q[1], false); missed = true; }
        setTimeout(() => b.remove(), 450);
      }
    };
    b.addEventListener('animationend', (e) => { if (e.animationName === 'rise') b.remove(); });
    sky.appendChild(b);
  };
  spawn();
  const iv = setInterval(() => { if (my !== epoch || over) return clearInterval(iv); spawn(); }, 950);
  runTimer(60000, my, () => { over = true; clearInterval(iv); setTimeout(() => { if (my === epoch) gameOver('balloon', { score, bestRun }); }, 400); });
};

/* ---------- 2. Tafel-memory ---------- */
SCREENS.memory = function () {
  const my = epoch;
  const pool = gameTables().flatMap((t) => Array.from({ length: 10 }, (_, i) => [i + 1, t]));
  const facts = []; const used = new Set();
  for (const f of pool.sort(() => Math.random() - 0.5)) { const v = f[0] * f[1]; if (!used.has(v)) { used.add(v); facts.push(f); } if (facts.length === 6) break; }
  const cards = facts.flatMap(([a, t]) => [{ v: a * t, label: `${a} × ${t}`, sum: true, t }, { v: a * t, label: String(a * t), sum: false, t }]).sort(() => Math.random() - 0.5);
  let open = []; let moves = 0; let found = 0; let lock = false; const t0 = Date.now();
  app.innerHTML = `
    <div class="topbar"><button class="navbtn round" data-go="games" aria-label="Terug naar de spelletjes">${icon('back')}</button>${homeBtn()}<h2 class="tb-title">${icon('cards', 'tb-ic')}<span>Memory</span></h2><span class="spacer"></span><span class="pill gold" id="gscore">Beurten: 0</span></div>
    <p class="center muted" style="margin:-6px 0 12px">Zoek de som en het antwoord die bij elkaar horen.</p>
    <div class="memory" id="mem">${cards.map((c, i) => `
      <button class="mcard" data-i="${i}" aria-label="Kaartje ${i + 1}">
        <span class="mface back">${icon('star', 'owl-card')}</span>
        <span class="mface front ${c.sum ? 'sum' : 'ans'}" style="--tc:${color(c.t)}">${c.label}</span>
      </button>`).join('')}</div>`;
  app.querySelectorAll('.mcard').forEach((el) => (el.onclick = () => {
    if (lock || my !== epoch) return;
    const i = +el.dataset.i;
    if (el.classList.contains('flip') || el.classList.contains('done')) return;
    el.classList.add('flip'); open.push(i);
    if (open.length < 2) return;
    moves++; $('#gscore').textContent = 'Beurten: ' + moves;
    const [x, y] = open; open = [];
    const ex = app.querySelector(`.mcard[data-i="${x}"]`); const ey = app.querySelector(`.mcard[data-i="${y}"]`);
    if (cards[x].v === cards[y].v && cards[x].sum !== cards[y].sum) {
      sGood(); found++;
      setTimeout(() => { ex.classList.add('done'); ey.classList.add('done'); }, 350);
      if (found === facts.length) setTimeout(() => { if (my === epoch) gameOver('memory', { moves, secs: Math.round((Date.now() - t0) / 1000) }); }, 1100);
    } else {
      lock = true; sBad();
      setTimeout(() => { ex.classList.remove('flip'); ey.classList.remove('flip'); lock = false; }, 1000);
    }
  }));
};

/* ---------- 3. Raketrace ---------- */
SCREENS.rocket = function () {
  const my = epoch;
  let score = 0; let q = nextQ(); let run = 0; let bestRun = 0; let over = false; let missed = false;
  const SIGHTS = [[3, '☁️', 'Wolken!'], [7, '✈️', 'Een vliegtuig!'], [11, '🌙', 'De maan!'], [15, '🪐', 'Saturnus!'], [20, '🌌', 'De sterrenhemel!'], [26, '👽', 'Hallo ruimtewezen!']];
  app.innerHTML = `${gameHeader(`${icon('rocket', 'tb-ic')} Raketrace`, '🚀 0')}
    <div class="space" id="space">
      <div class="stars-bg"></div>
      <div class="sight" id="sight"></div>
      <div class="rocket" id="rocket"><svg viewBox="0 0 60 110" aria-hidden="true">
        <path d="M30 4 C48 22 50 52 44 78 H16 C10 52 12 22 30 4 Z" fill="#f4f1ff"/>
        <path d="M30 4 C40 14 45 26 46 36 H14 C15 26 20 14 30 4 Z" fill="#ff5d73"/>
        <circle cx="30" cy="48" r="9" fill="#3da5ff" stroke="#2b2250" stroke-width="3"/>
        <path d="M16 62 L4 84 L16 80 Z M44 62 L56 84 L44 80 Z" fill="#ff5d73"/>
        <path class="flame" d="M20 80 Q30 112 40 80 Z" fill="#ffb22c"/><path class="flame" d="M25 80 Q30 100 35 80 Z" fill="#fff3a8"/>
      </svg></div>
      <div class="alt" id="alt">Hoogte: 0</div>
    </div>
    <div class="gq" id="gq"></div>
    <div class="choices" id="choices"></div>`;
  const draw = () => {
    const ans = q[0] * q[1];
    const opts = [ans, ...wrongs(q[0], q[1], 3)].sort(() => Math.random() - 0.5);
    $('#gq').textContent = `${q[0]} × ${q[1]} = ?`;
    $('#choices').innerHTML = opts.map((o, k) => `<button class="choice c${k}" data-v="${o}">${o}</button>`).join('');
    app.querySelectorAll('.choice').forEach((b) => (b.onclick = () => pick(b)));
  };
  const pick = (b) => {
    if (over || my !== epoch) return;
    const ans = q[0] * q[1];
    if (+b.dataset.v === ans) {
      sGood(); score++; run++; bestRun = Math.max(bestRun, run);
      if (!missed) record(q[0], q[1], true, performance.now() - qShown);
      $('#gscore').textContent = '🚀 ' + score; $('#alt').textContent = 'Hoogte: ' + score;
      const sp = $('#space'); sp.style.setProperty('--h', Math.min(1, score / 22)); sp.classList.remove('boost'); void sp.offsetWidth; sp.classList.add('boost');
      const s = SIGHTS.find((x) => x[0] === score);
      if (s) { const el = $('#sight'); el.innerHTML = `<span>${s[1]}</span><b>${s[2]}</b>`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
      q = nextQ(q); missed = false; draw();
    } else {
      sBad(); run = 0;
      if (!missed) { record(q[0], q[1], false); missed = true; }
      b.classList.add('wrong'); b.disabled = true;
      $('#rocket').classList.remove('shake'); void $('#rocket').offsetWidth; $('#rocket').classList.add('shake');
    }
  };
  draw();
  runTimer(60000, my, () => { over = true; setTimeout(() => { if (my === epoch) gameOver('rocket', { score, bestRun }); }, 400); });
};
