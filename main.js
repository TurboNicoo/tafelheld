'use strict';
// Opstarten: Uil onthoudt wie er speelt. Eén speler: direct naar het begin. Meer spelers: eerst kiezen.
(function start() {
  if (P.list.length && !P.list.some((p) => p.id === P.current)) { P.current = P.list[0].id; savePlayers(); S = load(); }
  const picked = sessionStorage.getItem('tafelheld-gekozen');
  let first = 'home';
  if (!P.list.length) first = 'name';
  else if (P.list.length > 1 && !picked) first = 'who';
  else if (location.hash === '#instellingen') first = 'settings';
  go(first);
  checkUpdate();
})();
