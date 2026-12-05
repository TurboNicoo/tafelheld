'use strict';
/* Tafeltrucs (ezelsbruggetjes met plaatjes) en het stickerboek. */

/* ================= Tafeltrucs ================= */
const TRUCS = {
  1: { kort: 'Keer 1 blijft hetzelfde.', uitleg: (a) => `${a} × 1 = ${a}. Eén groepje van ${a} is gewoon ${a}.` },
  2: { kort: 'Keer 2 is dubbel.', uitleg: (a) => `${a} × 2 = ${a} + ${a} = ${a * 2}.` },
  3: { kort: 'Keer 3 is dubbel en er nog één keer bij.', uitleg: (a) => `${a} × 2 = ${a * 2}, plus nog ${a} is ${a * 3}.` },
  4: { kort: 'Keer 4 is twee keer verdubbelen.', uitleg: (a) => `${a} → ${a * 2} → ${a * 4}.` },
  5: { kort: 'Keer 5 is de helft van keer 10. Het antwoord eindigt altijd op 0 of 5.', uitleg: (a) => `${a} × 10 = ${a * 10}. De helft daarvan is ${a * 5}.` },
  6: { kort: 'Keer 6 is keer 5 en er nog één keer bij.', uitleg: (a) => `${a} × 5 = ${a * 5}, plus nog ${a} is ${a * 6}.` },
  7: { kort: 'Keer 7 is keer 5 plus keer 2.', uitleg: (a) => `${a} × 5 = ${a * 5} en ${a} × 2 = ${a * 2}. Samen ${a * 7}.` },
  8: { kort: 'Keer 8 is drie keer verdubbelen.', uitleg: (a) => `${a} → ${a * 2} → ${a * 4} → ${a * 8}.` },
  9: { kort: 'Keer 9 is keer 10 en er één keer af.', uitleg: (a) => `${a} × 10 = ${a * 10}, min ${a} is ${a * 9}. Tel de cijfers op: ${String(a * 9).split('').join(' + ')} = ${String(a * 9).split('').reduce((s, c) => s + +c, 0)}.` },
  10: { kort: 'Keer 10: zet een 0 achter het getal.', uitleg: (a) => `${a} wordt ${a * 10}.` },
};

// Rijtjes stippen: a rijen van t stippen (bij delen: hoeveel rijen van t?)
function dotsHtml(q) {
  const [a, t] = q;
  if (isPM(q)) return pmDots(q);
  if (a * t > 100) return '';
  const rows = Array.from({ length: a }, () => `<span class="dr">${'<i></i>'.repeat(t)}</span>`).join('');
  return `<div class="dots" style="--t:${t};--c:${color(t)}" aria-hidden="true">${rows}</div>
    <small class="dots-cap">${isDiv(q) ? `${a * t} stippen in rijtjes van ${t}: dat zijn ${a} rijtjes.` : `${a} rijtjes van ${t} stippen = ${a * t}.`}</small>`;
}

SCREENS.tips = function ({ t } = {}) {
  t = t || +(sessionStorage.getItem('tafelheld-truc') || 2);
  sessionStorage.setItem('tafelheld-truc', t);
  let a = 3;
  const draw = () => {
    const T = TRUCS[t];
    app.innerHTML = `
      ${topbar('Tafeltrucs', 'home', 'bulb')}
      <div class="stack">
        <div class="tables">${Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `<button class="tchip ${n === t ? 'on' : ''}" data-t="${n}" style="${n === t ? `background:${color(n)}` : `color:${color(n)}`}">${n}</button>`).join('')}</div>
        <div class="truc-hero" style="--c:${color(t)}">
          ${owl('point', 'truc-hero-img')}
          <div class="speech"><b>De truc van ${t}</b><br>${T.kort} <span class="mi-say" role="button" aria-label="Voorlezen" data-say="${esc('De truc van ' + t + '. ' + T.kort)}" data-clip="t-k${t}">🔊</span></div>
        </div>
        <div class="card stack center">
          <div class="truc-sum"><span style="color:${color(t)}">${a}</span> × <span style="color:${color(t)}">${t}</span> = <b>${a * t}</b></div>
          <p class="truc-uitleg">${T.uitleg(a)} <span class="mi-say" role="button" aria-label="Voorlezen" data-say="${esc(T.uitleg(a))}" data-clip="t-u${a}x${t}">🔊</span></p>
          ${dotsHtml([a, t])}
          <div class="truc-a">${Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `<button class="${n === a ? 'on' : ''}" data-a="${n}">${n}</button>`).join('')}</div>
          <small class="muted">Tik op een getal om een andere som te zien.</small>
        </div>
        <div class="card stack">
          <h3>Sprongen van ${t}</h3>
          <div class="jumps">${Array.from({ length: 10 }, (_, i) => `<span class="${i + 1 === a ? 'on' : ''}" style="--c:${color(t)}">${(i + 1) * t}</span>`).join('')}</div>
          <p class="muted" style="margin:0">Tel mee in sprongen. Bij de ${a}e sprong ben je bij ${a * t}.</p>
          <p class="muted" style="margin:0">Omdraaien mag altijd: ${a} × ${t} is hetzelfde als ${t} × ${a}.</p>
        </div>
        <div class="center"><button class="btn big green" id="oefen">Oefen de tafel van ${t} 🚀</button></div>
      </div>`;
    app.querySelectorAll('.tchip').forEach((b) => (b.onclick = () => { t = +b.dataset.t; sessionStorage.setItem('tafelheld-truc', t); draw(); speak('De truc van ' + t + '. ' + TRUCS[t].kort, null, ['t-k' + t]); }));
    app.querySelectorAll('.truc-a button').forEach((b) => (b.onclick = () => { a = +b.dataset.a; draw(); speak(TRUCS[t].uitleg(a), null, [`t-u${a}x${t}`]); }));
    $('#oefen').onclick = () => startSession({ mode: 'calm', tables: [t] });
  };
  draw();
};

/* ================= Stickerboek ================= */
const POSE_NAME = { zwaaien: 'zwaait', juichen: 'juicht', springen: 'vliegt', denken: 'denkt na', wijzen: 'wijst de weg', verdrietig: 'is even verdrietig' };
const PLEK_NAME = { wolkenbasis: 'De Wolkenbasis', toren: 'De toren', park: 'Het park', straat: 'De straat', klas: 'De klas' };
const STICKERS = [
  ...['zwaaien', 'juichen', 'springen', 'denken', 'wijzen'].flatMap((p) => [
    { id: 'b-' + p, page: 'team', img: `img/helden/bonno-${p}.webp`, name: `Bonno ${POSE_NAME[p]}` },
    { id: 'l-' + p, page: 'team', img: `img/helden/lettie-${p}.webp`, name: `Lettie ${POSE_NAME[p]}` },
  ]),
  ...Object.keys(PLEK_NAME).map((p) => ({ id: 'p-' + p, page: 'plek', img: `img/plek/${p}.webp`, name: PLEK_NAME[p] })),
  ...[1, 2, 3, 4].map((k) => ({ id: 'lv' + k, page: 'glim', em: LEVELS[k].ico, name: `Niveau ${k + 1}`, how: `Kom op niveau ${k + 1}.`, test: () => levelNow() >= k })),
  ...[5, 10, 20, 30].map((n) => ({ id: 'c' + n, page: 'glim', em: n >= 30 ? '💎' : n >= 20 ? '👑' : n >= 10 ? '🏆' : '🥉', name: `${n} bekers`, how: `Win ${n} bekers.`, test: () => trophyCount() >= n })),
];
const STICKER_PAGES = [['team', 'Team Bonno', 'Elke dag dat je je dagdoel haalt, krijg je een sticker.'], ['plek', 'Plekken', 'Ook deze stickers krijg je door elke dag te oefenen.'], ['glim', 'Glimmers', 'Speciale glimstickers voor nieuwe niveaus en veel bekers.']];
const stickerCount = () => STICKERS.filter((s) => S.stickers && S.stickers[s.id]).length;
const stickerNewToday = () => S.stickerDay === localDay() && S.stickerSeen !== localDay();
const pendingStickers = [];

function checkStickers() {
  S.stickers = S.stickers || {};
  // glimmers: niveaus en bekers
  for (const s of STICKERS) if (s.test && !S.stickers[s.id] && s.test()) { S.stickers[s.id] = Date.now(); pendingStickers.push(s); }
  // dagsticker: 10 sommen geoefend vandaag
  const today = localDay();
  const done = S.days && S.days[today] ? S.days[today].n : 0;
  if (S.stickerDay !== today && done >= dayGoal()) {
    const free = STICKERS.filter((s) => !s.test && !S.stickers[s.id]);
    if (free.length) {
      // eerst de stickers van je eigen held
      const mine = free.filter((s) => s.id[0] === HERO()[0]);
      const pick = rand(mine.length && Math.random() < 0.6 ? mine : free);
      S.stickers[pick.id] = Date.now(); pendingStickers.push(pick);
    }
    S.stickerDay = today;
  }
  save();
}
const stickerFace = (s) => (s.img ? `<img src="${s.img}" alt="" draggable="false">` : `<span class="st-em">${s.em}</span>`);

function stickerModal(s) {
  closeModal();
  const n = stickerCount();
  document.body.insertAdjacentHTML('beforeend', `
    <div class="modal" id="modal" role="dialog" aria-modal="true" aria-label="Nieuwe sticker">
      <div class="modal-card stack center">
        <div class="ribbon">${s.page === 'glim' ? 'Glimsticker!' : 'Sticker van de dag!'}</div>
        <div class="pack" id="pack"><div class="pack-in">
          <div class="pack-front">${owl('cheer', 'pack-hero')}<b>Tik!</b></div>
          <div class="pack-back sticker big ${s.page}">${stickerFace(s)}</div>
        </div></div>
        <h2 id="st-name" style="visibility:hidden">${esc(s.name)}</h2>
        <p class="muted" style="margin:0">Je hebt nu <b>${n}</b> van de ${STICKERS.length} stickers.</p>
        <div class="row" style="justify-content:center"><button class="btn green" id="st-album">📒 Naar mijn stickerboek</button><button class="btn ghost" id="mclose">Later</button></div>
      </div>
    </div>`);
  let opened = false;
  const open = () => { if (opened) return; opened = true; $('#pack').classList.add('open'); $('#st-name').style.visibility = 'visible'; tone([660, 880, 1320], 0.1); confetti(80); setTimeout(() => gameSay(['st-' + s.id], true), 350); };
  gameSay([s.page === 'glim' ? 'st-glim' : 'st-dag', 'st-tik'], true);
  $('#pack').onclick = open;
  setTimeout(() => { if ($('#pack')) open(); }, 1600);
  $('#mclose').onclick = () => { closeModal(); setTimeout(showNextTrophy, 250); };
  $('#st-album').onclick = () => { closeModal(); go('album'); };
}

// In de wachtrij na bekers en niveaus
const _checkTrophiesS = checkTrophies;
checkTrophies = function (ctx) { _checkTrophiesS(ctx); checkStickers(); };
const _showNextTrophyS = showNextTrophy;
showNextTrophy = function () {
  if (BUSY.includes(currentScreen) || $('#modal')) return;
  if (pendingTrophies.length || pendingLevelUps.length) return _showNextTrophyS();
  const s = pendingStickers.shift();
  if (s) stickerModal(s);
};
const _goS = go;
go = function (screen, opts) {
  _goS(screen, opts);
  if ((pendingStickers.length || pendingGoal) && !pendingTrophies.length && !pendingLevelUps.length && !BUSY.includes(screen)) setTimeout(showNextTrophy, 800);
};

SCREENS.album = function () {
  S.stickerSeen = localDay(); save();
  const today = S.days && S.days[localDay()] ? S.days[localDay()].n : 0;
  const n = stickerCount();
  app.innerHTML = `
    ${topbar('Mijn stickerboek', 'home', 'book')}
    <div class="album-hero">
      ${owl(n ? 'cheer' : 'happy', 'album-hero-img')}
      <div class="speech"><b>${n} van de ${STICKERS.length} stickers!</b><br>${S.stickerDay === localDay() ? 'Je sticker van vandaag heb je al. Morgen weer een nieuwe!' : `Oefen vandaag nog <b>${Math.max(0, dayGoal() - today)}</b> ${dayGoal() - today === 1 ? 'som' : 'sommen'} voor een nieuwe sticker.`}</div>
    </div>
    ${STICKER_PAGES.map(([pg, title, sub]) => `
      <div class="album-page">
        <h3>${title}</h3><p class="muted">${sub}</p>
        <div class="album-grid ${pg}">${STICKERS.filter((s) => s.page === pg).map((s, i) => {
          const has = S.stickers && S.stickers[s.id];
          return `<button class="slot ${has ? 'has' : ''}" data-s="${s.id}" style="--r:${((i * 37) % 11) - 5}deg" aria-label="${has ? esc(s.name) : 'Nog niet verzameld'}">
            ${has ? `<span class="sticker ${pg}">${stickerFace(s)}</span><small>${esc(s.name)}</small>` : `<span class="empty">?</span><small>${s.how ? esc(s.how) : '&nbsp;'}</small>`}</button>`;
        }).join('')}</div>
      </div>`).join('')}`;
  app.querySelectorAll('.slot.has').forEach((b) => (b.onclick = () => {
    const s = STICKERS.find((x) => x.id === b.dataset.s);
    closeModal();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="modal" role="dialog" aria-modal="true"><div class="modal-card stack center">
      <div class="sticker big ${s.page}">${stickerFace(s)}</div><h2>${esc(s.name)}</h2>
      <p class="muted" style="margin:0">Verzameld op ${new Date(S.stickers[s.id]).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}</p>
      <button class="btn green" id="mclose">Mooi!</button></div></div>`);
    $('#mclose').onclick = closeModal;
    gameSay(['st-' + s.id], true);
  }));
};

/* ================= Dagdoel en reeks ================= */
const dayGoal = () => (S.settings && S.settings.dayGoal) || 15;
const todayN = () => (S.days && S.days[localDay()] ? S.days[localDay()].n : 0);
// Reeks = dagen achter elkaar geoefend; telt alleen als vandaag of gisteren geoefend is.
function streakNow() {
  const y = new Date(Date.now() - 864e5).toDateString();
  return S.streakDay === new Date().toDateString() || S.streakDay === y ? S.streak : 0;
}
function goalCard() {
  const n = todayN(); const g = dayGoal(); const done = n >= g;
  const pct = Math.min(1, n / g); const R = 34; const C = 2 * Math.PI * R;
  const st = streakNow();
  // week: maandag t/m zondag van deze week
  const now = new Date(); const dow = (now.getDay() + 6) % 7;
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now); d.setDate(now.getDate() - dow + i);
    const dd = S.days && S.days[localDay(d)];
    const state = dd && dd.n >= g ? 'hit' : dd && dd.n > 0 ? 'some' : i === dow ? 'today' : i > dow ? 'future' : 'miss';
    return `<span class="wd ${state} ${i === dow ? 'now' : ''}"><i>${state === 'hit' ? '✓' : ''}</i><small>${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'][i]}</small></span>`;
  }).join('');
  return `<div class="goalcard ${done ? 'done' : ''}">
    <svg class="ring" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="${R}" class="ring-bg"/><circle cx="40" cy="40" r="${R}" class="ring-fg" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - pct)}"/>
    </svg>
    <span class="ring-txt">${done ? '🎯' : `<b>${n}</b><small>/${g}</small>`}</span>
    <div class="gc-mid">
      <b>${done ? 'Dagdoel gehaald!' : `Dagdoel: nog ${g - n} ${g - n === 1 ? 'som' : 'sommen'}`}</b>
      <small>${done ? 'Knap gedaan. Morgen weer!' : 'Haal je dagdoel en krijg een sticker.'}</small>
      <div class="week">${week}</div>
    </div>
    <div class="gc-fire ${st ? '' : 'off'}" title="Dagen achter elkaar geoefend">${icon('fire')}<b>${st}</b><small>${st === 1 ? 'dag' : 'dagen'}</small></div>
  </div>`;
}

let pendingGoal = false;
function checkGoal() {
  const today = localDay();
  if (S.goalDay !== today && todayN() >= dayGoal()) { S.goalDay = today; pendingGoal = true; save(); }
}
function goalModal() {
  closeModal();
  const st = streakNow();
  const big = [3, 5, 7, 10, 14, 21, 30, 50, 100].includes(st);
  document.body.insertAdjacentHTML('beforeend', `
    <div class="modal" id="modal" role="dialog" aria-modal="true" aria-label="Dagdoel gehaald">
      <div class="modal-card stack center levelup">
        <div class="ribbon">Dagdoel gehaald!</div>
        <div class="lu-stage"><div class="rays"></div>${owl('jump', '')}<span class="goal-badge">🎯</span></div>
        <h2>${todayN()} sommen vandaag!</h2>
        <p style="margin:0">${big ? `<b>🔥 ${st} dagen op rij!</b> Wat een doorzetter ben jij!` : st > 1 ? `🔥 Al ${st} dagen op rij geoefend. Kom je morgen weer?` : 'Kom je morgen weer? Dan begint je reeks! 🔥'}</p>
        <button class="btn big green" id="mclose">Yes! 🎉</button>
      </div>
    </div>`);
  confetti(big ? 260 : 140); tone([523, 659, 784, 1047, 1319], 0.11);
  $('#mclose').onclick = () => { closeModal(); setTimeout(showNextTrophy, 250); };
}
// In de wachtrij: dagdoel vóór de sticker (die erbij hoort)
const _checkTrophiesG = checkTrophies;
checkTrophies = function (ctx) { checkGoal(); _checkTrophiesG(ctx); };
const _showNextTrophyG = showNextTrophy;
showNextTrophy = function () {
  if (BUSY.includes(currentScreen) || $('#modal')) return;
  if (!pendingTrophies.length && !pendingLevelUps.length && pendingGoal) { pendingGoal = false; return goalModal(); }
  return _showNextTrophyG();
};

/* ================= Heldenstem offline ================= */
// Na het starten, rustig op de achtergrond: alle zinnen van je eigen held in de cache, zodat de stem ook zonder internet werkt.
(function stemVooruit() {
  const h = HERO(); const flag = 'tafelheld-stem-' + h + '-v5';
  if (localStorage.getItem(flag) || !('caches' in window) || !navigator.serviceWorker || !navigator.onLine) return;
  setTimeout(async () => {
    try {
      const zinnen = await (await fetch('stem/zinnen.json')).json();
      const c = await caches.open('tafelheld-stem-v1');
      let missing = 0;
      for (const k of Object.keys(zinnen)) {
        const url = `stem/${h}/${k}.mp3`;
        if (!(await c.match(url))) { const r = await fetch(url); if (r.ok) await c.put(url, r); else missing++; }
      }
      if (!missing) localStorage.setItem(flag, '1');
    } catch { /* volgende keer verder */ }
  }, 8000);
})();
