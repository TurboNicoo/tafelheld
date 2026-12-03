'use strict';
/* Eigen iconen in "klei/3D"-stijl: kleurverloop, glans bovenop en een zachte schaduw. */
(function () {
  const G = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const R = (id, a, b) => `<radialGradient id="${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    ${G('ig-gold', '#ffe680', '#f5a400')}${G('ig-gold2', '#ffd54a', '#c98400')}
    ${G('ig-red', '#ff8a9b', '#e8304f')}${G('ig-blue', '#7cc6ff', '#2a78e4')}${G('ig-green', '#8cf08c', '#25a845')}
    ${G('ig-purple', '#b9a4ff', '#6a48f0')}${G('ig-pink', '#ff9bd0', '#e2338f')}${G('ig-orange', '#ffc073', '#f2711c')}
    ${G('ig-teal', '#7ff0e0', '#12a594')}${G('ig-white', '#ffffff', '#e6e0f7')}${G('ig-grey', '#9aa3b5', '#5b6478')}
    ${G('ig-wood', '#c98b52', '#7a4a1c')}${G('ig-paper', '#ffffff', '#efe9ff')}${R('ig-ball', '#fff', '#ffd3e6')}
    ${R('ow-body', '#ffc864', '#f08c14')}${G('ow-belly', '#fff3cc', '#ffd98a')}${G('ow-wing', '#f5a028', '#c8650a')}
    <filter id="ig-sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="2.2" flood-color="#2b2250" flood-opacity=".28"/></filter>
  </defs></svg>`;
  document.body.insertAdjacentHTML('afterbegin', DEFS);
  const shine = (x, y, w, h, r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#fff" opacity=".45"/>`;
  const I = {
    home: `<path d="M10 31 L32 12 L54 31 V52 a5 5 0 0 1 -5 5 H15 a5 5 0 0 1 -5 -5 Z" fill="url(#ig-orange)"/>
      <path d="M6 32 L32 9 L58 32" stroke="url(#ig-red)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <rect x="26" y="37" width="12" height="20" rx="3" fill="url(#ig-wood)"/>${shine(16, 30, 7, 14, 3)}`,
    back: `<circle cx="32" cy="32" r="24" fill="url(#ig-purple)"/><path d="M36 20 L24 32 L36 44" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>${shine(18, 14, 16, 6, 3)}`,
    calm: `<path d="M32 54 C14 50 8 36 10 24 C22 26 30 34 32 54Z" fill="url(#ig-green)"/><path d="M32 54 C50 50 56 36 54 24 C42 26 34 34 32 54Z" fill="url(#ig-teal)"/>
      <path d="M32 54 C24 40 26 22 32 10 C38 22 40 40 32 54Z" fill="url(#ig-pink)"/>${shine(29, 16, 4, 14, 2)}`,
    mic: `<rect x="21" y="6" width="22" height="34" rx="11" fill="url(#ig-red)"/><path d="M14 30 a18 18 0 0 0 36 0" stroke="url(#ig-grey)" stroke-width="5" fill="none" stroke-linecap="round"/>
      <rect x="29" y="47" width="6" height="8" fill="url(#ig-grey)"/><rect x="20" y="54" width="24" height="6" rx="3" fill="url(#ig-grey)"/>${shine(25, 10, 5, 18, 3)}
      <path d="M21 20 H29 M21 27 H29" stroke="#fff" stroke-opacity=".4" stroke-width="2.5" stroke-linecap="round"/>`,
    juf: `<rect x="6" y="8" width="52" height="34" rx="6" fill="url(#ig-wood)"/><rect x="10" y="12" width="44" height="26" rx="3" fill="#2f6b4f"/>
      <text x="32" y="31" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" font-family="Fredoka,sans-serif">6×7</text>
      <path d="M44 42 L52 56 M20 42 L12 56" stroke="url(#ig-wood)" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="12" r="8" fill="url(#ig-gold)"/><text x="50" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="#7a4a00" font-family="Fredoka,sans-serif">?</text>`,
    test: `<rect x="12" y="6" width="36" height="50" rx="5" fill="url(#ig-paper)" transform="rotate(-6 30 31)"/>
      <path d="M19 20 H39 M19 29 H36 M19 38 H33" stroke="#c7bdf0" stroke-width="3.5" stroke-linecap="round" transform="rotate(-6 30 31)"/>
      <path d="M17 19 l3 3 5-6" stroke="#25a845" stroke-width="3" fill="none" stroke-linecap="round" transform="rotate(-6 30 31)"/>
      <g transform="rotate(38 44 40)"><rect x="40" y="14" width="10" height="36" rx="2" fill="url(#ig-gold)"/><path d="M40 50 L45 60 L50 50Z" fill="#f6d5a8"/><path d="M43.5 56 L45 60 L46.5 56Z" fill="#2b2250"/><rect x="40" y="10" width="10" height="6" rx="2" fill="url(#ig-pink)"/></g>`,
    hard: `<rect x="4" y="22" width="10" height="20" rx="3" fill="url(#ig-grey)"/><rect x="50" y="22" width="10" height="20" rx="3" fill="url(#ig-grey)"/>
      <rect x="12" y="16" width="9" height="32" rx="3" fill="url(#ig-red)"/><rect x="43" y="16" width="9" height="32" rx="3" fill="url(#ig-red)"/>
      <rect x="20" y="28" width="24" height="8" rx="3" fill="url(#ig-grey)"/>${shine(14, 19, 3, 12, 1.5)}${shine(45, 19, 3, 12, 1.5)}`,
    games: `<path d="M14 20 H50 a10 10 0 0 1 10 10 L58 46 a7 7 0 0 1 -12 3 L41 42 H23 L18 49 a7 7 0 0 1 -12 -3 L4 30 a10 10 0 0 1 10 -10Z" fill="url(#ig-purple)"/>
      <rect x="13" y="28" width="12" height="4" rx="2" fill="#fff"/><rect x="17" y="24" width="4" height="12" rx="2" fill="#fff"/>
      <circle cx="44" cy="27" r="3.5" fill="url(#ig-gold)"/><circle cx="51" cy="33" r="3.5" fill="url(#ig-green)"/><circle cx="44" cy="37" r="3.5" fill="url(#ig-red)"/><circle cx="37" cy="33" r="3.5" fill="url(#ig-blue)"/>${shine(12, 22, 30, 4, 2)}`,
    trophy: `<path d="M18 10 H46 V24 a14 14 0 0 1 -28 0Z" fill="url(#ig-gold)"/><path d="M18 14 H10 a8 8 0 0 0 8 14 M46 14 H54 a8 8 0 0 1 -8 14" stroke="url(#ig-gold2)" stroke-width="4.5" fill="none"/>
      <rect x="28" y="37" width="8" height="8" fill="url(#ig-gold2)"/><rect x="20" y="44" width="24" height="12" rx="3" fill="url(#ig-wood)"/><rect x="25" y="47" width="14" height="5" rx="1.5" fill="#ffe27a"/>${shine(22, 13, 5, 14, 2.5)}
      <path d="M32 16 l2 4 4.4.6 -3.2 3 .8 4.4 -4-2.1 -4 2.1 .8-4.4 -3.2-3 4.4-.6z" fill="#fff8d0"/>`,
    medal: `<path d="M18 4 H30 L36 26 H24Z" fill="url(#ig-blue)"/><path d="M46 4 H34 L28 26 H40Z" fill="url(#ig-red)"/>
      <circle cx="32" cy="40" r="18" fill="url(#ig-gold)"/><circle cx="32" cy="40" r="12.5" fill="none" stroke="#c98400" stroke-width="2.5"/>
      <path d="M32 31 l2.6 5.3 5.8.8 -4.2 4.1 1 5.8 -5.2-2.7 -5.2 2.7 1-5.8 -4.2-4.1 5.8-.8z" fill="#fff6c4"/>${shine(20, 30, 4, 10, 2)}`,
    settings: `<path d="M27 6 h10 l1.5 7 a20 20 0 0 1 5.5 3.2 l6.8-2.3 5 8.6 -5.3 4.8 a20 20 0 0 1 0 6.4 l5.3 4.8 -5 8.6 -6.8-2.3 a20 20 0 0 1 -5.5 3.2 L37 58 h-10 l-1.5-7 a20 20 0 0 1 -5.5-3.2 l-6.8 2.3 -5-8.6 5.3-4.8 a20 20 0 0 1 0-6.4 L8.2 25.5 l5-8.6 6.8 2.3 a20 20 0 0 1 5.5-3.2Z" fill="url(#ig-grey)"/>
      <circle cx="32" cy="32" r="9" fill="#f3f0ff"/>${shine(26, 9, 12, 4, 2)}`,
    star: `<path d="M32 5 l8 16.5 18 2.6 -13 12.7 3.1 18 -16.1-8.5 -16.1 8.5 3.1-18 -13-12.7 18-2.6z" fill="url(#ig-gold)" stroke="#e09a00" stroke-width="2" stroke-linejoin="round"/>${shine(26, 18, 6, 10, 3)}`,
    fire: `<path d="M32 58 C16 58 10 46 14 34 C17 26 24 22 24 12 C34 18 38 26 36 34 C40 32 42 28 42 24 C50 32 54 42 50 50 C47 55 40 58 32 58Z" fill="url(#ig-orange)"/>
      <path d="M32 58 C24 58 21 51 23 46 C25 41 30 40 31 34 C37 39 41 45 40 51 C39 55 36 58 32 58Z" fill="url(#ig-gold)"/>`,
    balloon: `<path d="M32 46 q-3 8 2 14" stroke="#8a7fb0" stroke-width="2" fill="none"/><ellipse cx="32" cy="25" rx="17" ry="20" fill="url(#ig-red)"/><path d="M29 45 h6 l-3 4z" fill="#e8304f"/>${shine(22, 12, 6, 12, 3)}`,
    cards: `<rect x="8" y="12" width="28" height="38" rx="5" fill="url(#ig-purple)" transform="rotate(-12 22 31)"/><rect x="28" y="12" width="28" height="38" rx="5" fill="url(#ig-paper)" transform="rotate(10 42 31)"/>
      <text x="42" y="37" text-anchor="middle" font-size="15" font-weight="700" fill="#6a48f0" font-family="Fredoka,sans-serif" transform="rotate(10 42 31)">42</text>`,
    rocket: `<g transform="rotate(35 32 32)"><path d="M32 4 C44 14 46 32 42 46 H22 C18 32 20 14 32 4Z" fill="url(#ig-white)"/><path d="M32 4 C38 9 42 16 43 22 H21 C22 16 26 9 32 4Z" fill="url(#ig-red)"/>
      <circle cx="32" cy="29" r="5.5" fill="url(#ig-blue)" stroke="#2b2250" stroke-width="2"/><path d="M22 36 L14 50 L22 47Z M42 36 L50 50 L42 47Z" fill="url(#ig-red)"/><path d="M26 46 Q32 64 38 46Z" fill="url(#ig-orange)"/></g>`,
    plus: `<circle cx="32" cy="32" r="24" fill="url(#ig-green)"/><path d="M32 20 V44 M20 32 H44" stroke="#fff" stroke-width="7" stroke-linecap="round"/>${shine(20, 14, 16, 6, 3)}`,
    lock: `<path d="M22 28 V20 a10 10 0 0 1 20 0 V28" stroke="url(#ig-grey)" stroke-width="6" fill="none"/><rect x="14" y="27" width="36" height="28" rx="7" fill="url(#ig-gold)"/><circle cx="32" cy="39" r="4" fill="#7a4a00"/><rect x="30.5" y="40" width="3" height="8" rx="1.5" fill="#7a4a00"/>`,
    clock: `<circle cx="32" cy="35" r="23" fill="url(#ig-red)"/><circle cx="32" cy="35" r="17" fill="url(#ig-paper)"/><rect x="27" y="5" width="10" height="7" rx="2" fill="url(#ig-grey)"/>
      <path d="M32 35 V24 M32 35 L40 40" stroke="#2b2250" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="35" r="2.5" fill="#2b2250"/>${shine(20, 22, 4, 10, 2)}`,
    bulb: `<path d="M32 6 C20 6 13 15 13 25 C13 33 18 37 22 42 C24 45 24 47 24 50 H40 C40 47 40 45 42 42 C46 37 51 33 51 25 C51 15 44 6 32 6Z" fill="url(#ig-gold)"/><path d="M24 50 H40 V55 C40 58 37 60 32 60 C27 60 24 58 24 55Z" fill="#9aa7b8"/><path d="M24 54 H40" stroke="#6b7789" stroke-width="2"/><path d="M26 18 C28 14 32 13 34 13" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".8"/>`,
    book: `<path d="M8 12 C18 9 26 10 32 15 C38 10 46 9 56 12 V54 C46 51 38 52 32 57 C26 52 18 51 8 54Z" fill="url(#ig-pink)"/><path d="M32 15 V57" stroke="#fff" stroke-width="3" opacity=".7"/><circle cx="20" cy="28" r="6" fill="#ffd23f"/><path d="M42 22 l2 5 5 1 -4 3 1 5 -4 -3 -4 3 1 -5 -4 -3 5 -1z" fill="#fff"/><rect x="38" y="38" width="12" height="9" rx="2" fill="#5cd65c"/>`,
    sparkle: `<path d="M32 4 C34 24 40 30 60 32 C40 34 34 40 32 60 C30 40 24 34 4 32 C24 30 30 24 32 4Z" fill="url(#ig-gold)"/>`,
  };
  window.icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 64 64" aria-hidden="true"><g filter="url(#ig-sh)">${I[name] || ''}</g></svg>`;
})();
