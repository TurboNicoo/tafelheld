'use strict';
/* Rekenspelletjes met de tafels, met Bonno. Per niveau komt er een spel bij en worden de spellen moeilijker.
   Elk spel heeft brons/zilver/goud (doelen in GAME_DEFS, trophies.js). */

const GAME_IDS = GAME_DEFS.map((d) => d.id);
BUSY.push(...GAME_IDS);
const TIER_NAME = ['', 'brons', 'zilver', 'goud'];
const tierFor = (g, val, extra) => {
  if (g === 'memory') { const pairs = extra; return val <= pairs + 2 ? 3 : val <= pairs * 2 ? 2 : 1; }
  const goals = GAME_DEFS.find((d) => d.id === g).goals;
  return val >= goals[2] ? 3 : val >= goals[1] ? 2 : val >= goals[0] ? 1 : 0;
};
const gameLv = () => levelNow(); // 0..4: moeilijkheid volgt je niveau
const unlocked = (d) => levelNow() + 1 >= d.lv;
const gameTables = () => (S.tables && S.tables.length ? S.tables : LEVELS[levelNow()].tables);
let qShown = performance.now();
// keerOnly: voor spellen die alleen met keersommen werken (Wat mist er?)
const nextQ = (prev, keerOnly) => {
  qShown = performance.now(); let q; let n = 0;
  do { q = makeDeck(gameTables(), 1, keerOnly ? gameTables().flatMap((t) => Array.from({ length: 10 }, (_, i) => [i + 1, t])) : null)[0]; } while (prev && q[0] === prev[0] && q[1] === prev[1] && q[2] === prev[2] && ++n < 5);
  return q;
};
// Foute antwoorden voor een som; bij delen liggen ze rond de uitkomst.
function wrongsQ(q, n) {
  if (!isDiv(q)) return wrongs(q[0], q[1], n);
  const a = q[0]; const set = new Set();
  for (const c of [a + 1, a - 1, a + 2, a - 2, q[1], a + 3, a * 2, a - 3].sort(() => Math.random() - 0.5)) { if (c > 0 && c !== a && c <= 20) set.add(c); if (set.size >= n) break; }
  let k = 4; while (set.size < n) { if (a + k !== a) set.add(a + k); k++; }
  return [...set];
}
// Geloofwaardige foute antwoorden; op hogere niveaus liggen ze dichter bij het goede antwoord.
function wrongs(a, t, n) {
  const ans = a * t; const set = new Set();
  const near = gameLv() >= 2;
  const cand = near
    ? [(a + 1) * t, (a - 1) * t, a * (t + 1), a * (t - 1), ans + 1, ans - 1, ans + 2, ans - 2, (a + 2) * t]
    : [(a + 1) * t, (a - 1) * t, ans + 10, ans - 10, ans + 5, ans - 5, (a + 3) * t, ans + 1];
  for (const c of cand.sort(() => Math.random() - 0.5)) { if (c > 0 && c !== ans && c <= 110) set.add(c); if (set.size >= n) break; }
  let k = 3; while (set.size < n) { if (ans + k !== ans) set.add(ans + k); k++; }
  return [...set];
}
const nOpts = () => (gameLv() >= 3 ? 6 : 4);

/* ---------- spelletjes-overzicht ---------- */
const GAME_INFO = {
  balloon: { ico: 'balloon', bg: 'park', cls: 'g-balloon', desc: 'Tik op de ballon met het goede antwoord, voordat hij wegvliegt!' },
  memory: { ico: 'cards', bg: 'toren', cls: 'g-memory', desc: 'Draai kaartjes om en zoek de som en het antwoord die bij elkaar horen.' },
  rocket: { ico: 'rocket', bg: 'wolkenbasis', cls: 'g-rocket', desc: `Kies het goede antwoord en ${heroName()} vliegt omhoog, tot in de ruimte!` },
  truefalse: { ico: 'star', bg: 'straat', cls: 'g-tf', desc: 'Klopt de som? Tik zo snel je kunt op Waar of Niet waar.' },
  missing: { ico: 'test', bg: 'klas', cls: 'g-missing', desc: 'Er mist een getal: ? × 6 = 42. Welk getal hoort op de plek van het vraagteken?' },
  stairs: { ico: 'hard', bg: 'toren', cls: 'g-stairs', desc: `Tel met sprongen van de tafel: 7, 14, 21… Help ${heroName()} de trap op!` },
  sprint: { ico: 'clock', bg: 'straat', cls: 'g-sprint', desc: 'Typ zo veel mogelijk antwoorden in één minuut. Voor echte kampioenen!' },
};
SCREENS.games = function () {
  const sel = new Set(gameTables());
  const card = (d) => {
    const g = d.id; const I = GAME_INFO[g];
    const best = (S.games[g] && S.games[g].best);
    if (!unlocked(d)) {
      return `<div class="gcard ${I.cls} locked"><span class="g-bg" style="background-image:url(img/plek/${I.bg}.webp)"></span>
        <div class="glock">${icon('lock')}<b>Vrij op niveau ${d.lv}</b><small>${esc(lvName(d.lv - 1))}</small></div>
        <div class="gtop"><span class="gico">${icon(I.ico)}</span><div><b>${d.name}</b><div class="gdesc">${I.desc}</div></div></div>
      </div>`;
    }
    const isNew = !(S.games[g] && S.games[g].plays) && d.lv > 1;
    return `<div class="gcard ${I.cls}"><span class="g-bg" style="background-image:url(img/plek/${I.bg}.webp)"></span>
      ${isNew ? '<span class="gnew">NIEUW!</span>' : ''}
      <div class="gtop"><span class="gico">${icon(I.ico)}</span><div><b>${d.name}</b><div class="gdesc">${I.desc}</div></div></div>
      <div class="gcups">${['brons', 'zilver', 'goud'].map((tier) => `<span class="mini-cup ${S.trophies[g + '-' + tier] ? '' : 'off'}" data-cup="${tier}|${d.em}|${S.trophies[g + '-' + tier] ? 0 : 1}">${cupSVG(tier, '', !S.trophies[g + '-' + tier])}</span>`).join('')}
        <span class="gbest">${best != null ? (g === 'memory' ? `Beste: ${best} beurten` : `Record: ${best}`) : 'Nog niet gespeeld'}</span></div>
      <button class="btn big green" data-play="${g}">Spelen ▶</button>
    </div>`;
  };
  const draw = () => {
    const free = GAME_DEFS.filter(unlocked).length;
    app.innerHTML = `
      ${topbar('Spelletjes', 'home', 'games')}
      <div class="stack">
        <div class="games-hero">
          <img src="img/helden/${HERO()}-springen.webp" alt="">
          <div><b>${free} van de ${GAME_DEFS.length} spelletjes vrij</b><br>Ga een niveau omhoog en speel een nieuw spel vrij. Hoe hoger je niveau, hoe moeilijker de spelletjes!</div>
        </div>
        <div class="card stack">
          <h3>Met welke tafels speel je?</h3>
          <div class="tables">${Array.from({ length: 10 }, (_, i) => i + 1).map((t) => `<button class="tchip ${sel.has(t) ? 'on' : ''}" data-t="${t}" style="${sel.has(t) ? `background:${color(t)}` : `color:${color(t)}`}">${t}</button>`).join('')}</div>
          ${opSeg()}
        </div>
        <div class="games">${GAME_DEFS.map(card).join('')}</div>
      </div>`;
    app.querySelectorAll('.tchip').forEach((b) => (b.onclick = () => { const t = +b.dataset.t; if (sel.has(t) && sel.size > 1) sel.delete(t); else sel.add(t); S.tables = [...sel].sort((x, y) => x - y); save(); draw(); }));
    app.querySelectorAll('#op button').forEach((b) => (b.onclick = () => { S.op = b.dataset.v; save(); draw(); }));
    app.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => go(b.dataset.play)));
    app.querySelectorAll('.gcard.locked').forEach((b) => (b.onclick = () => { const lv = GAME_DEFS.find((d) => b.classList.contains(GAME_INFO[d.id].cls)).lv; gameSay(['g-l' + lv], true); toast(`🔒 Ga eerst naar niveau ${lv}. Bekijk je niveau op het hoofdscherm!`); }));
    fillCupImages(app);
  };
  draw();
};

/* ---------- gedeeld: einde van een spel ---------- */
function gameOver(g, { score, moves, bestRun, secs, pairs }) {
  const val = g === 'memory' ? moves : score;
  const tierWon = tierFor(g, val, pairs);
  S.games[g] = S.games[g] || { best: null, plays: 0 };
  const prev = S.games[g].best;
  const rec = prev == null || (g === 'memory' ? val < prev : val > prev);
  if (rec) S.games[g].best = val;
  S.games[g].plays++;
  S.stars += g === 'memory' ? 4 + tierWon * 2 : score;
  touchStreak();
  checkTrophies({ event: 'game', game: g, tierWon, score, bestRun: bestRun || 0 });
  const next = tierWon < 3 ? GAME_GOALS[g][tierWon] : '';
  app.innerHTML = `
    <div class="card stack center gameover" style="max-width:600px;margin:3vh auto 0">
      ${owl(tierWon ? (tierWon === 3 ? 'jump' : 'cheer') : 'point', 'owl-lg')}
      <h1>${g === 'memory' ? `Klaar in ${moves} beurten!` : `${score} punten!`}</h1>
      ${rec && prev != null ? '<p class="newrec">🎉 Nieuw record!</p>' : ''}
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
  if (tierWon) { confetti(120); spinInto($('#woncup'), TIER_NAME[tierWon], GAME_EM[g]); }
  gameSay([g === 'memory' ? 'g-o-klaar' : 'g-o-tijd', ['g-o-bijna', 'g-o-brons', 'g-o-zilver', 'g-o-goud'][tierWon], ...(rec && prev != null ? ['g-o-record'] : [])], true);
  currentScreen = 'gameover';
  if (pendingTrophies.length || pendingLevelUps.length || pendingStickers.length || pendingGoal) setTimeout(showNextTrophy, 1400);
}

function gameHeader(g, extra = '') {
  const seen = 'tafelheld-intro-' + g;
  if (!sessionStorage.getItem(seen)) { sessionStorage.setItem(seen, '1'); setTimeout(() => gameSay(['g-i-' + g], true), 350); }
  return `<div class="topbar">
    <button class="navbtn round" data-go="games" aria-label="Terug naar de spelletjes">${icon('back')}</button>
    ${homeBtn()}
    <div class="timer-bar"><div id="gtime"></div></div>
    <span class="pill gold" id="gscore">${extra}</span>
  </div><h3 class="gtitle">${icon(GAME_INFO[g].ico, 'tb-ic')} ${GAME_NAMES[g]} <span class="glv">niveau ${gameLv() + 1}</span></h3>`;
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
// De held praat mee in het spel (alleen echte opnames, niet door elkaar heen).
function gameSay(clips, priority) {
  if (!S.settings.speak || !heroVoice()) return;
  if (voiceAudio && !priority) return;
  speak('', null, clips, true);
}
// Bonno reageert in het spel
function bonnoReact(ok) {
  if (ok) { if (Math.random() < 0.5) gameSay([rand(['g-ja1', 'g-ja2', 'g-ja3', 'p2', 'g-ja5', 'g-ja6', currentScreen === 'balloon' ? 'g-knal' : currentScreen === 'rocket' || currentScreen === 'stairs' ? 'g-hoger' : currentScreen === 'memory' ? 'g-gevonden' : 'p1'])]); }
  else gameSay([rand(['g-nee1', 'g-nee2', 'g-nee3', 'g-nee4'])]);
  const b = $('#gbonno'); if (!b) return;
  b.src = `img/helden/${HERO()}-${ok ? rand(['juichen', 'springen']) : 'denken'}.webp`;
  b.classList.remove('hop', 'nope'); void b.offsetWidth; b.classList.add(ok ? 'hop' : 'nope');
  clearTimeout(b._t); b._t = setTimeout(() => { if (b.isConnected) b.src = `img/helden/${HERO()}-wijzen.webp`; }, 900);
}
const gameSecs = () => (taalhulp() ? 90 : 60);

/* ---------- 1. Ballonnen knallen ---------- */
SCREENS.balloon = function () {
  const my = epoch; const lv = gameLv();
  let score = 0; let q = nextQ(); let missed = false; let sinceRight = 0; let run = 0; let bestRun = 0; let over = false;
  const BCOL = ['#ff5d73', '#ff8a3d', '#ffc53d', '#5cd65c', '#2ec4b6', '#3da5ff', '#8b6cff', '#f0479f'];
  app.innerHTML = `${gameHeader('balloon', '🎈 0')}
    <div class="gq" id="gq">${qText(q)} = ?</div>
    <div class="balloon-sky" id="sky" style="background-image:linear-gradient(180deg,rgba(143,211,255,.2),rgba(255,255,255,.1)),url(img/plek/park.webp)">
      <img class="gbonno" id="gbonno" src="img/helden/${HERO()}-wijzen.webp" alt="${heroName()}"></div>`;
  const sky = $('#sky');
  const showQ = () => { $('#gq').textContent = `${qText(q)} = ?`; $('#gq').classList.remove('flash'); void $('#gq').offsetWidth; $('#gq').classList.add('flash'); };
  const spawn = () => {
    if (my !== epoch || over) return;
    const ans = qAns(q);
    const right = sinceRight >= 2 || Math.random() < 0.36;
    const val = right ? ans : rand(wrongsQ(q, 4));
    sinceRight = right ? 0 : sinceRight + 1;
    const b = document.createElement('button');
    b.className = 'balloon'; b.dataset.v = val;
    const col = rand(BCOL);
    b.style.setProperty('--x', (4 + Math.random() * 60) + '%');
    b.style.setProperty('--dur', (7.2 - lv * 0.8 + Math.random() * 1.5) + 's');
    b.style.setProperty('--sway', (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 14) + 'px');
    b.innerHTML = `<svg viewBox="0 0 80 120" aria-hidden="true"><path d="M40 92 q-6 12 2 26" stroke="#8a7fb0" stroke-width="2" fill="none"/>
      <ellipse cx="40" cy="44" rx="34" ry="42" fill="${col}"/><ellipse cx="28" cy="28" rx="8" ry="13" fill="#fff" opacity=".35"/>
      <polygon points="34,86 46,86 40,94" fill="${col}"/></svg><span>${val}</span>`;
    b.setAttribute('aria-label', 'Ballon ' + val);
    b.onpointerdown = (e) => {
      e.preventDefault();
      if (over || b.classList.contains('pop')) return;
      if (+b.dataset.v === qAns(q)) {
        b.classList.add('pop'); sGood(); bonnoReact(true); score++; run++; bestRun = Math.max(bestRun, run);
        if (!missed) record(q[0], q[1], true, performance.now() - qShown, q[2]);
        $('#gscore').textContent = '🎈 ' + score;
        q = nextQ(q); missed = false; sinceRight = 2; showQ();
        setTimeout(() => b.remove(), 300);
      } else {
        b.classList.add('wrong'); sBad(); bonnoReact(false); run = 0;
        if (!missed) { record(q[0], q[1], false, undefined, q[2]); missed = true; }
        setTimeout(() => b.remove(), 450);
      }
    };
    b.addEventListener('animationend', (e) => { if (e.animationName === 'rise') b.remove(); });
    sky.appendChild(b);
  };
  spawn();
  const iv = setInterval(() => { if (my !== epoch || over) return clearInterval(iv); spawn(); }, 1000 - lv * 90);
  runTimer(gameSecs() * 1000, my, () => { over = true; clearInterval(iv); setTimeout(() => { if (my === epoch) gameOver('balloon', { score, bestRun }); }, 400); });
};

/* ---------- 2. Tafel-memory ---------- */
SCREENS.memory = function () {
  const my = epoch; const lv = gameLv();
  const pairs = lv >= 3 ? 8 : lv >= 1 ? 7 : 6;
  const pool = gameTables().flatMap((t) => Array.from({ length: 10 }, (_, i) => [i + 1, t]));
  const facts = []; const used = new Set();
  for (const f of pool.sort(() => Math.random() - 0.5)) { const v = f[0] * f[1]; if (!used.has(v)) { used.add(v); facts.push(f); } if (facts.length === pairs) break; }
  const cards = facts.flatMap(([a, t]) => [{ v: a * t, label: `${a} × ${t}`, sum: true, t }, { v: a * t, label: String(a * t), sum: false, t }]).sort(() => Math.random() - 0.5);
  let open = []; let moves = 0; let found = 0; let lock = false; const t0 = Date.now();
  app.innerHTML = `
    <div class="topbar"><button class="navbtn round" data-go="games" aria-label="Terug naar de spelletjes">${icon('back')}</button>${homeBtn()}<span class="spacer"></span><span class="pill gold" id="gscore">Beurten: 0</span></div>
    <h3 class="gtitle">${icon('cards', 'tb-ic')} Tafel-memory <span class="glv">${facts.length} paren</span></h3>
    <div class="mem-head"><img class="gbonno static" id="gbonno" src="img/helden/${HERO()}-wijzen.webp" alt="${heroName()}"><div class="speech">Zoek de som en het antwoord die bij elkaar horen!</div></div>
    <div class="memory ${cards.length > 14 ? 'm16' : ''}" id="mem">${cards.map((c, i) => `
      <button class="mcard" data-i="${i}" aria-label="Kaartje ${i + 1}">
        <span class="mface back"><img src="img/helden/${HERO()}-zwaaien.webp" alt=""></span>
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
      sGood(); bonnoReact(true); found++;
      setTimeout(() => { ex.classList.add('done'); ey.classList.add('done'); }, 350);
      if (found === facts.length) setTimeout(() => { if (my === epoch) gameOver('memory', { moves, pairs: facts.length, secs: Math.round((Date.now() - t0) / 1000) }); }, 1100);
    } else {
      lock = true; sBad(); bonnoReact(false);
      setTimeout(() => { ex.classList.remove('flip'); ey.classList.remove('flip'); lock = false; }, 1000);
    }
  }));
};

/* ---------- 3. Bonno vliegt ---------- */
SCREENS.rocket = function () {
  const my = epoch;
  let score = 0; let q = nextQ(); let run = 0; let bestRun = 0; let over = false; let missed = false;
  const SIGHTS = [[3, '☁️', 'Door de wolken!'], [7, '🏰', 'De Wolkenbasis!'], [11, '🌙', 'De maan!'], [15, '🪐', 'Saturnus!'], [20, '🌌', 'De sterrenhemel!'], [26, '👽', 'Hallo ruimtewezen!']];
  app.innerHTML = `${gameHeader('rocket', '🦸 0')}
    <div class="space" id="space">
      <div class="stars-bg"></div>
      <div class="sky-base" style="background-image:url(img/plek/wolkenbasis.webp)"></div>
      <div class="sight" id="sight"></div>
      <div class="flyer" id="rocket"><span class="trail"></span><img src="img/helden/${HERO()}-springen.webp" alt="${heroName()} vliegt"></div>
      <div class="alt" id="alt">Hoogte: 0</div>
    </div>
    <div class="gq" id="gq"></div>
    <div class="choices ${nOpts() > 4 ? 'six' : ''}" id="choices"></div>`;
  const draw = () => {
    const ans = qAns(q);
    const opts = [ans, ...wrongsQ(q, nOpts() - 1)].sort(() => Math.random() - 0.5);
    $('#gq').textContent = `${qText(q)} = ?`;
    $('#choices').innerHTML = opts.map((o, k) => `<button class="choice c${k % 4}" data-v="${o}">${o}</button>`).join('');
    app.querySelectorAll('.choice').forEach((b) => (b.onclick = () => pick(b)));
  };
  const pick = (b) => {
    if (over || my !== epoch) return;
    const ans = qAns(q);
    if (+b.dataset.v === ans) {
      sGood(); score++; run++; bestRun = Math.max(bestRun, run);
      if (!missed) record(q[0], q[1], true, performance.now() - qShown, q[2]);
      $('#gscore').textContent = '🦸 ' + score; $('#alt').textContent = 'Hoogte: ' + score;
      const sp = $('#space'); sp.style.setProperty('--h', Math.min(1, score / 22)); sp.classList.remove('boost'); void sp.offsetWidth; sp.classList.add('boost');
      const s = SIGHTS.find((x) => x[0] === score);
      if (s) { const el = $('#sight'); el.innerHTML = `<span>${s[1]}</span><b>${s[2]}</b>`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
      q = nextQ(q); missed = false; draw();
    } else {
      sBad(); run = 0;
      if (!missed) { record(q[0], q[1], false, undefined, q[2]); missed = true; }
      b.classList.add('wrong'); b.disabled = true;
      $('#rocket').classList.remove('shake'); void $('#rocket').offsetWidth; $('#rocket').classList.add('shake');
    }
  };
  draw();
  runTimer(gameSecs() * 1000, my, () => { over = true; setTimeout(() => { if (my === epoch) gameOver('rocket', { score, bestRun }); }, 400); });
};

/* ---------- gedeelde motor voor keuzespellen (Waar of niet waar, Wat mist er, Tafeltrap) ---------- */
function choiceGame(g, { scene, make, sceneHtml = '', onRight }) {
  const my = epoch;
  let score = 0; let run = 0; let bestRun = 0; let over = false; let missed = false; let cur = null;
  app.innerHTML = `${gameHeader(g, `${GAME_EM[g]} 0`)}
    <div class="gscene" style="background-image:url(img/plek/${scene}.webp)">${sceneHtml}<img class="gbonno" id="gbonno" src="img/helden/${HERO()}-wijzen.webp" alt="${heroName()}"></div>
    <div class="gq big" id="gq"></div>
    <div class="choices" id="choices"></div>`;
  const draw = () => {
    cur = make(); missed = false; qShown = performance.now();
    $('#gq').innerHTML = cur.q;
    $('#choices').className = `choices ${cur.opts.length > 4 ? 'six' : ''} ${cur.opts.length === 2 ? 'two' : ''}`;
    $('#choices').innerHTML = cur.opts.map((o, k) => `<button class="choice c${o.cls != null ? o.cls : k % 4}" data-k="${k}">${o.label}</button>`).join('');
    app.querySelectorAll('.choice').forEach((b) => (b.onclick = () => pick(b, cur.opts[+b.dataset.k])));
  };
  const pick = (b, o) => {
    if (over || my !== epoch) return;
    if (o.ok) {
      sGood(); bonnoReact(true); score++; run++; bestRun = Math.max(bestRun, run);
      if (!missed && cur.fact) record(cur.fact[0], cur.fact[1], true, performance.now() - qShown, cur.fact[2]);
      $('#gscore').textContent = `${GAME_EM[g]} ${score}`;
      if (onRight) onRight(score);
      draw();
    } else {
      sBad(); bonnoReact(false); run = 0;
      if (!missed && cur.fact) { record(cur.fact[0], cur.fact[1], false, undefined, cur.fact[2]); }
      missed = true;
      b.classList.add('wrong'); b.disabled = true;
      if (cur.opts.length === 2) setTimeout(() => { if (my === epoch && !over) draw(); }, 600); // waar/niet waar: meteen door
    }
  };
  draw();
  runTimer(gameSecs() * 1000, my, () => { over = true; setTimeout(() => { if (my === epoch) gameOver(g, { score, bestRun }); }, 400); });
}

/* ---------- 4. Waar of niet waar? ---------- */
SCREENS.truefalse = function () {
  let prev = null;
  choiceGame('truefalse', {
    scene: 'straat',
    make: () => {
      const q = nextQ(prev); prev = q;
      const truth = Math.random() < 0.5;
      const shown = truth ? qAns(q) : rand(wrongsQ(q, 3));
      return {
        q: `${qText(q)} = <span class="tf-ans">${shown}</span>`,
        fact: q,
        opts: [{ label: '✓ Waar', ok: truth, cls: 'yes' }, { label: '✗ Niet waar', ok: !truth, cls: 'no' }],
      };
    },
  });
};

/* ---------- 5. Wat mist er? ---------- */
SCREENS.missing = function () {
  let prev = null;
  choiceGame('missing', {
    scene: 'klas',
    sceneHtml: '<span class="chalk" id="chalk"></span>',
    make: () => {
      const q = nextQ(prev, true); prev = q; const [a, t] = q;
      const hideA = Math.random() < 0.5;
      const ans = hideA ? a : t;
      const set = new Set([ans]); while (set.size < nOpts()) { const v = 1 + Math.floor(Math.random() * 10); set.add(v); }
      const text = hideA ? `<span class="hole">?</span> × ${t} = ${a * t}` : `${a} × <span class="hole">?</span> = ${a * t}`;
      setTimeout(() => { const c = $('#chalk'); if (c) c.innerHTML = text; }, 0);
      return { q: text, fact: q, opts: [...set].sort(() => Math.random() - 0.5).map((v) => ({ label: v, ok: v === ans })) };
    },
  });
};

/* ---------- 6. Tafeltrap ---------- */
SCREENS.stairs = function () {
  const tabs = gameTables().filter((t) => t > 1);
  let t = rand(tabs.length ? tabs : [2, 3, 4, 5]); let k = 1;
  choiceGame('stairs', {
    scene: 'toren',
    sceneHtml: '<div class="stairs" id="stairs"></div>',
    make: () => {
      if (k > 10) { t = rand(tabs.length ? tabs : [2, 3, 4, 5]); k = 1; }
      const shown = [];
      for (let j = Math.max(1, k - 3); j < k; j++) shown.push(j * t);
      const ans = k * t;
      const opts = new Set([ans]);
      for (const c of [ans + t, ans - t, ans + 1, ans - 1, ans + 2, (k + 2) * t, ans + 10].sort(() => Math.random() - 0.5)) { if (c > 0 && opts.size < nOpts()) opts.add(c); }
      setTimeout(() => {
        const st = $('#stairs'); if (!st) return;
        st.innerHTML = Array.from({ length: 10 }, (_, j) => `<i class="${j + 1 < k ? 'done' : j + 1 === k ? 'now' : ''}" style="--j:${j}">${j + 1 < k ? (j + 1) * t : ''}</i>`).join('');
        // Bonno gaat op de trede staan die nu aan de beurt is
        const b = $('#gbonno'); const now = st.querySelector('i.now'); const sc = st.closest('.gscene');
        if (b && now && sc) {
          const r = now.getBoundingClientRect(); const s = sc.getBoundingClientRect();
          b.style.left = (r.left - s.left + r.width / 2 - b.offsetWidth / 2) + 'px';
          b.style.bottom = (s.bottom - r.top - 4) + 'px';
        }
      }, 0);
      return {
        q: `Tafel van ${t}: ${shown.length ? shown.join(', ') + ', ' : ''}<span class="hole">?</span>`,
        fact: [k, t],
        opts: [...opts].sort(() => Math.random() - 0.5).map((v) => ({ label: v, ok: v === ans })),
      };
    },
    onRight: () => { k++; },
  });
};

/* ---------- 7. Tafelsprint (typen) ---------- */
SCREENS.sprint = function () {
  const my = epoch;
  let score = 0; let q = nextQ(); let input = ''; let run = 0; let bestRun = 0; let over = false; let missed = false;
  app.innerHTML = `${gameHeader('sprint', '⚡ 0')}
    <div class="sprint-top"><img class="gbonno static" id="gbonno" src="img/helden/${HERO()}-wijzen.webp" alt="${heroName()}">
      <div class="card qcard"><div class="question"><span id="sq"></span><span class="x">=</span><span class="answer-box" id="sbox">?</span></div></div></div>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-d="${d}">${d}</button>`).join('')}<button class="del" data-d="del">⌫</button><button data-d="0">0</button><button class="ok" data-d="ok">✓</button></div>`;
  const show = () => { $('#sq').textContent = `${qText(q)}`; input = ''; $('#sbox').textContent = '?'; $('#sbox').className = 'answer-box'; };
  const check = () => {
    const ans = qAns(q);
    if (+input === ans) {
      sGood(); bonnoReact(true); score++; run++; bestRun = Math.max(bestRun, run);
      if (!missed) record(q[0], q[1], true, performance.now() - qShown, q[2]);
      $('#gscore').textContent = '⚡ ' + score; $('#sbox').classList.add('ok');
      q = nextQ(q); missed = false; setTimeout(() => { if (my === epoch && !over) show(); }, 250);
    } else {
      sBad(); bonnoReact(false); run = 0;
      if (!missed) { record(q[0], q[1], false, undefined, q[2]); missed = true; }
      $('#sbox').classList.add('bad'); setTimeout(() => { if (my === epoch && !over) { input = ''; $('#sbox').textContent = '?'; $('#sbox').className = 'answer-box'; } }, 450);
    }
  };
  const key = (d) => {
    if (over) return;
    if (d === 'del') input = input.slice(0, -1);
    else if (d === 'ok') { if (input) check(); return; } else if (input.length < 3) input += d;
    $('#sbox').textContent = input || '?';
    if (input.length >= String(qAns(q)).length) check();
  };
  app.querySelectorAll('.pad button').forEach((b) => (b.onpointerdown = (e) => { e.preventDefault(); key(b.dataset.d); }));
  onKey = (e) => { if (/^[0-9]$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('del'); else if (e.key === 'Enter') key('ok'); };
  show();
  runTimer(gameSecs() * 1000, my, () => { over = true; setTimeout(() => { if (my === epoch) gameOver('sprint', { score, bestRun }); }, 400); });
};
