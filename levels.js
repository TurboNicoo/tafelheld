'use strict';
/* 5 niveaus, in de volgorde waarin Nederlandse basisscholen de tafels aanleren:
   groep 4: eerst 1, 2 en 10, dan 5, dan 3 en 4 · groep 5: 6, 7, 8 en 9 · daarna alles door elkaar "geautomatiseerd"
   (richtlijn: het antwoord weet je binnen ± 3 seconden). Je begint met een langzaam klokje; het klokje gaat sneller
   naarmate je hoger komt. Omhoog: de tafels van je niveau goed én op tijd kennen + genoeg bekers.
   Bovenaan (met álle bekers) word je Tafelkoning of Tafelkoningin. */

const LEVELS = [
  { name: 'Starter', groep: 'Groep 4', tables: [1, 2, 10], secs: 15, need: 0, cups: 0, color: '#5cd65c', ico: '🌱',
    uitleg: 'De makkelijkste tafels: 1, 2 en 10.' },
  { name: 'Ontdekker', groep: 'Groep 4', tables: [1, 2, 5, 10], secs: 11, need: 0.8, cups: 2, color: '#2ec4b6', ico: '🔍',
    uitleg: 'De tafel van 5 komt erbij. Keer 5 is de helft van keer 10!' },
  { name: 'Doorzetter', groep: 'Groep 4', tables: [1, 2, 3, 4, 5, 10], secs: 8, need: 0.8, cups: 5, color: '#3da5ff', ico: '💪',
    uitleg: 'Nu de tafels van 3 en 4. Keer 4 is twee keer verdubbelen.' },
  { name: 'Tafelheld', groep: 'Groep 5', tables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], secs: 6, need: 0.8, cups: 10, color: '#a64cf0', ico: '🦸',
    uitleg: 'De lastige tafels van 6, 7, 8 en 9. Daarna ken je ze allemaal!' },
  { name: 'Tafelkoning', groep: 'Groep 5 en hoger', tables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], secs: 4, need: 0.9, cups: 'alle', color: '#ffc61a', ico: '👑', crown: true,
    uitleg: 'Alle tafels door elkaar, supersnel. En álle bekers in je kast!' },
];
const royalName = () => (S.royal === 'koningin' ? 'Tafelkoningin' : S.royal === 'koning' ? 'Tafelkoning' : 'Tafelkoning(in)');
const lvName = (k) => (LEVELS[k].crown ? royalName() : LEVELS[k].name);
const cupsNeeded = (k) => (LEVELS[k].cups === 'alle' ? TROPHIES.length : LEVELS[k].cups);
// Deel van de sommen uit deze tafels dat je goed én op tijd weet.
function fastKnown(tables) {
  let n = 0; let ok = 0;
  for (const t of tables) for (let a = 1; a <= 10; a++) { n++; const s = S.stats[a + 'x' + t]; if (s && s.f && factState(a, t) === 'good') ok++; }
  return n ? ok / n : 0;
}
// Om naar niveau k te gaan moet je de tafels van niveau k-1 beheersen (behalve bij de kroon: alles).
const tablesToPass = (k) => (LEVELS[k].crown ? LEVELS[k].tables : LEVELS[k - 1].tables);
function levelNow() {
  let k = 0;
  for (let n = 1; n < LEVELS.length; n++) {
    if (fastKnown(tablesToPass(n)) >= LEVELS[n].need && trophyCount() >= cupsNeeded(n)) k = n; else break;
  }
  return k;
}
const clockSecs = () => Math.round(LEVELS[levelNow()].secs * (S.settings.taal ? 2 : 1));

const pendingLevelUps = [];
function checkLevel() {
  const k = levelNow();
  if (S.levelSeen == null) S.levelSeen = k;
  while (S.levelSeen < k) {
    S.levelSeen++; pendingLevelUps.push(S.levelSeen);
    S.tables = LEVELS[Math.min(S.levelSeen, LEVELS.length - 1)].tables.slice(); // oefen vanaf nu de tafels van je nieuwe niveau
  }
  save();
}
const _checkTrophiesL = checkTrophies;
checkTrophies = function (ctx) { _checkTrophiesL(ctx); checkLevel(); };
const _showNextTrophyL = showNextTrophy;
showNextTrophy = function () {
  if (BUSY.includes(currentScreen) || $('#modal')) return;
  if (pendingTrophies.length) return _showNextTrophyL();
  const k = pendingLevelUps.shift();
  if (k != null) levelModal(k);
};
const _goL = go;
go = function (screen, opts) {
  _goL(screen, opts);
  if (pendingLevelUps.length && !pendingTrophies.length && !BUSY.includes(screen)) setTimeout(showNextTrophy, 700);
};

function lvBadge(k, cls = '') {
  const L = LEVELS[k];
  return `<span class="lvbadge ${L.crown ? 'crown' : ''} ${cls}" style="--lc:${L.color}">
    ${L.crown ? '<svg class="lv-crown" viewBox="0 0 64 40"><path d="M4 36 L8 8 L22 22 L32 4 L42 22 L56 8 L60 36Z" fill="url(#ig-gold)" stroke="#b37b00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="32" cy="24" r="4" fill="#ff5d73"/><circle cx="17" cy="28" r="3" fill="#3da5ff"/><circle cx="47" cy="28" r="3" fill="#5cd65c"/></svg>' : ''}
    <b>${k + 1}</b></span>`;
}
// Wat moet je nog doen voor het volgende niveau?
function nextGoals(k) {
  if (k >= LEVELS.length - 1) return null;
  const n = k + 1; const tabs = tablesToPass(n);
  const know = fastKnown(tabs); const cups = trophyCount(); const needCups = cupsNeeded(n);
  return { know, need: LEVELS[n].need, tabs, cups, needCups, pct: Math.round(Math.min(know / LEVELS[n].need, cups / Math.max(1, needCups), 1) * 100) };
}

function levelCard() {
  const k = levelNow();
  if (S.levelSeen == null) { S.levelSeen = k; save(); } // bestaande spelers: geen feest achteraf
  const g = nextGoals(k);
  const todo = g ? `Naar <b>${lvName(k + 1)}</b>: tafels ${g.tabs.length === 10 ? '1 t/m 10' : g.tabs.join(', ')} snel weten (${Math.round(g.know * 100)}% van ${Math.round(g.need * 100)}%) · bekers ${Math.min(g.cups, g.needCups)}/${g.needCups}`
    : 'Jij bent de baas van alle tafels! 👑';
  return `<button class="levelcard" data-go="levels" style="--lc:${LEVELS[k].color}">
    ${lvBadge(k)}
    <span class="lv-txt"><small>Niveau ${k + 1} van ${LEVELS.length} · ${LEVELS[k].groep}</small><b>${lvName(k)}</b>
      <span class="lv-bar"><i style="width:${g ? g.pct : 100}%"></i></span><span class="lv-todo">${todo}</span></span>
    <span class="lv-clock">${icon('clock')}<b>${clockSecs()}</b><small>sec</small></span>
  </button>`;
}

/* ---------- de niveau-ladder ---------- */
SCREENS.levels = function () {
  const k = levelNow();
  const row = (n) => {
    const L = LEVELS[n]; const state = n < k ? 'done' : n === k ? 'now' : 'todo';
    return `<div class="lvrow ${state}" style="--lc:${L.color}">
      ${lvBadge(n, 'small')}
      <div class="lvr-txt"><b>${L.ico} ${lvName(n)}</b><small>${L.groep} · ${L.uitleg}</small>
        ${n > 0 ? `<small class="lvr-need">Nodig: ${Math.round(L.need * 100)}% snel goed · ${L.cups === 'alle' ? 'álle bekers' : L.cups + ' bekers'}</small>` : ''}</div>
      <span class="lvr-clock">${icon('clock')}${L.secs}s</span>
      ${n === k ? `<img class="lvr-bonno" src="img/helden/${HERO()}-springen.webp" alt="${heroName()} staat bij jouw niveau">` : ''}
    </div>`;
  };
  const g = nextGoals(k);
  app.innerHTML = `
    ${topbar('Mijn niveau', 'home', 'star')}
    ${!S.royal ? `<div class="card stack center">
      <h3>Wat wil jij worden als je helemaal bovenaan staat?</h3>
      <div class="row" style="justify-content:center">
        <button class="btn" data-royal="koning">👑 Tafelkoning</button><button class="btn pink" data-royal="koningin">👑 Tafelkoningin</button>
      </div></div>` : ''}
    <div class="card lv-explain">
      <img src="img/helden/${HERO()}-wijzen.webp" alt="">
      <div><b>Zo werkt het</b><br>Je leert de tafels in dezelfde volgorde als op school. Weet je een som <b>goed én voordat het klokje op is</b>, dan telt hij als "snel goed".
      Ken je de tafels van je niveau en heb je genoeg <b>bekers</b>? Dan ga je omhoog en tikt het klokje bij <b>Juf vraagt!</b> en <b>Hardop zeggen</b> sneller.</div>
    </div>
    ${g ? `<div class="card stack"><h3>Op weg naar ${lvName(k + 1)}</h3>
      <div class="goal"><span>${icon('clock')}</span><div><b>Tafels ${g.tabs.length === 10 ? '1 t/m 10' : g.tabs.join(', ')} snel goed</b><div class="minibar"><div style="width:${Math.min(100, g.know / g.need * 100)}%;background:#5cd65c"></div></div><small class="muted">${Math.round(g.know * 100)}% van de ${Math.round(g.need * 100)}%</small></div></div>
      <div class="goal"><span>${icon('trophy')}</span><div><b>Bekers in je kast</b><div class="minibar"><div style="width:${Math.min(100, g.cups / g.needCups * 100)}%;background:#ffc61a"></div></div><small class="muted">${Math.min(g.cups, g.needCups)} van de ${g.needCups}</small></div></div>
    </div>` : ''}
    <div class="ladder">${LEVELS.map((_, n) => row(n)).reverse().join('')}</div>`;
  app.querySelectorAll('[data-royal]').forEach((b) => (b.onclick = () => { S.royal = b.dataset.royal; save(); go('levels'); }));
};

function levelModal(k) {
  closeModal();
  const L = LEVELS[k]; const prev = LEVELS[k - 1];
  document.body.insertAdjacentHTML('beforeend', `
    <div class="modal" id="modal" role="dialog" aria-modal="true" aria-label="Niveau omhoog">
      <div class="modal-card levelup ${L.crown ? 'royal' : ''}">
        <div class="ribbon">${L.crown ? 'JIJ BENT HET!' : 'Niveau omhoog!'}</div>
        <div class="lu-stage"><div class="rays"></div><img src="img/helden/${HERO()}-juichen.webp" alt="${heroName()} juicht">${lvBadge(k, 'big')}</div>
        <h2>${L.crown ? `${esc(S.name)} is ${royalName()}!` : `Je bent nu ${lvName(k)}!`}</h2>
        <p style="margin:0">${L.crown ? `Je kent alle tafels supersnel en je hebt alle bekers. ${heroName()} is zó trots op jou!` : `${L.uitleg} Het klokje gaat nu sneller: <b>${prev.secs} → ${L.secs} seconden</b>.`}</p>
        <button class="btn big green" id="mclose">${L.crown ? 'Hoera! 👑' : 'Joepie! 🚀'}</button>
      </div>
    </div>`);
  $('#mclose').onclick = () => { closeModal(); setTimeout(showNextTrophy, 250); };
  confetti(L.crown ? 400 : 200); tone([392, 523, 659, 784, 1047, 1319], 0.13);
}
