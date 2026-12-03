'use strict';
/* Bonno's missie voor vandaag: één duidelijke tip op het hoofdmenu. */
function dailyMission(hard) {
  let kind; let arg = ''; let title; let sub; let pose = 'wijzen';
  const fresh = GAME_DEFS.find((d) => unlocked(d) && d.lv > 1 && !(S.games[d.id] && S.games[d.id].plays));
  const g = nextGoals(levelNow());
  if (hard.length >= 3) { kind = 'hard'; title = 'Lastige sommen temmen'; sub = `Er zijn ${hard.length} sommen die nog lastig zijn. Zullen we ze samen oefenen?`; pose = 'denken'; }
  else if (fresh) { kind = 'game'; arg = fresh.id; title = `Nieuw spel: ${fresh.name}`; sub = 'Je hebt een nieuw spelletje vrijgespeeld. Probeer het maar!'; pose = 'juichen'; }
  else if (g && g.know < g.need) { kind = 'juf'; title = 'Word sneller dan het klokje'; sub = `Oefen de tafels ${g.tabs.length === 10 ? '1 t/m 10' : g.tabs.join(', ')} bij Juf vraagt! Dan ga je omhoog naar ${lvName(levelNow() + 1)}.`; }
  else if (g && g.cups < g.needCups) { kind = 'games'; title = 'Win een nieuwe beker'; sub = `Nog ${g.needCups - g.cups} ${g.needCups - g.cups === 1 ? 'beker' : 'bekers'} en je gaat een niveau omhoog!`; pose = 'springen'; }
  else { kind = 'games'; title = 'Verbeter je record'; sub = 'Kun jij je eigen record verbreken bij de spelletjes?'; pose = 'springen'; }
  return `<button class="daily" id="daily" data-kind="${kind}" data-arg="${arg}">
    <img src="img/helden/bonno-${pose}.webp" alt="">
    <span class="d-txt"><small>⭐ Missie van vandaag</small><b>${esc(title)}</b><span>${esc(sub)}</span></span>
    <span class="d-go">▶</span>
  </button>`;
}
function dailyGo(kind, arg, hard) {
  if (kind === 'hard') startSession({ mode: 'calm', tables: [], pool: hard, n: Math.min(Math.max(hard.length, 5), S.settings.length) });
  else if (kind === 'game') go(arg);
  else if (kind === 'juf') go('setup', { mode: 'juf' });
  else go('games');
}

/* Opstartscherm: Bonno vliegt binnen. Eén keer per keer dat je de app opent. */
function splash(next) {
  if (sessionStorage.getItem('tafelheld-splash')) return next();
  const one = P.list.length === 1 ? P.list[0] : null;
  document.body.insertAdjacentHTML('beforeend', `
    <div class="splash" id="splash" role="button" tabindex="0" aria-label="Tik om te beginnen">
      <div class="sp-rays"></div>
      <div class="sp-base" style="background-image:url(img/plek/wolkenbasis.webp)"></div>
      <div class="sp-stars">${'<i></i>'.repeat(14)}</div>
      <div class="logo sp-logo"><span>Tafel</span><span>held</span></div>
      <div class="sp-sub">Word kampioen in de tafels!</div>
      <div class="sp-bonno"><span class="trail"></span><img src="img/helden/bonno-springen.webp" alt="Bonno"></div>
      <div class="sp-bottom">
        ${one ? `<div class="sp-hi">Welkom terug, <b>${esc(one.name)}</b>! ${one.avatar}</div>` : ''}
        <button class="btn big green sp-btn">Tik om te beginnen ▶</button>
      </div>
    </div>`);
  const el = $('#splash');
  let done = false;
  const start = () => {
    if (done) return; done = true;
    sessionStorage.setItem('tafelheld-splash', '1');
    try { tone([523, 659, 784, 1047], 0.09); } catch { /* geen geluid */ }
    el.classList.add('away');
    next();
    setTimeout(() => el.remove(), 700);
  };
  el.onclick = start;
  el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') start(); };
}

// Opstarten: Bonno onthoudt wie er speelt. Eén speler: direct naar het begin. Meer spelers: eerst kiezen.
(function start() {
  if (P.list.length && !P.list.some((p) => p.id === P.current)) { P.current = P.list[0].id; savePlayers(); S = load(); }
  const picked = sessionStorage.getItem('tafelheld-gekozen');
  let first = 'home';
  if (!P.list.length) first = 'name';
  else if (P.list.length > 1 && !picked) first = 'who';
  else if (location.hash === '#instellingen') first = 'settings';
  splash(() => go(first));
  checkUpdate();
})();
