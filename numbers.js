// Zet gesproken tekst ("zesendertig", "6 keer 6 is 36") om naar het laatst genoemde getal.
(function (root) {
  'use strict';
  const UNITS = { nul: 0, een: 1, twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, zeven: 7, acht: 8, negen: 9 };
  const TEENS = {
    tien: 10, elf: 11, twaalf: 12, dertien: 13, veertien: 14, vijftien: 15,
    zestien: 16, zeventien: 17, achttien: 18, negentien: 19,
  };
  const TENS = {
    twintig: 20, dertig: 30, veertig: 40, vijftig: 50,
    zestig: 60, zeventig: 70, tachtig: 80, negentig: 90,
  };
  const U = 'een|twee|drie|vier|vijf|zes|zeven|acht|negen';
  const T = 'twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig';
  const COMPOUND = new RegExp('^(' + U + ')en(' + T + ')$');

  function norm(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  function wordToNumber(w) {
    if (w in UNITS) return UNITS[w];
    if (w in TEENS) return TEENS[w];
    if (w in TENS) return TENS[w];
    if (w === 'honderd' || w === 'honderdd') return 100;
    const m = w.match(COMPOUND);
    if (m) return UNITS[m[1]] + TENS[m[2]];
    return null;
  }

  function parseLastNumber(text) {
    if (!text) return null;
    let s = norm(text);
    // "zes en dertig" -> "zesendertig"
    s = s.replace(new RegExp('\\b(' + U + ')\\s+en\\s+(' + T + ')\\b', 'g'), '$1en$2');
    const tokens = s.split(/[^a-z0-9]+/).filter(Boolean);
    let last = null;
    for (const tok of tokens) {
      if (/^\d+$/.test(tok)) last = parseInt(tok, 10);
      else {
        const n = wordToNumber(tok);
        if (n !== null) last = n;
      }
    }
    return last;
  }

  const api = { parseLastNumber };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Numbers = api;
})(this);
