'use strict';
/* Plus en min tot 20, in de volgorde van school (groep 3–4): eerst tot 10, dan tot 20 zonder de tien over te gaan,
   dan over de tien heen ("brug"). Sommen zijn [a, b, 'p'] of [a, b, 'm'] en lopen door dezelfde oefenmotor als de tafels. */

const PM_GROUPS = [
  { id: '10', name: 'Tot 10', sub: 'zoals 4 + 3 en 9 − 5', color: '#3cb94a' },
  { id: '20', name: 'Tot 20', sub: 'zoals 13 + 4 en 18 − 6', color: '#2f95f0' },
  { id: 'brug', name: 'Over de 10', sub: 'zoals 8 + 5 en 14 − 6', color: '#a64cf0' },
];
function pmSums(g, op) {
  const out = [];
  if (g === '10') for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) {
    if (op === 'p' && a + b <= 10) out.push([a, b, 'p']);
    if (op === 'm' && a - b >= 1) out.push([a, b, 'm']);
  }
  if (g === '20') for (let a = 10; a <= 19; a++) for (let b = 1; b <= 9; b++) {
    if (op === 'p' && (a % 10) + b <= 9) out.push([a, b, 'p']);
    if (op === 'm' && a > 10 && b <= a - 10) out.push([a, b, 'm']);
  }
  if (g === 'brug') {
    if (op === 'p') for (let a = 2; a <= 9; a++) for (let b = 2; b <= 9; b++) if (a + b > 10) out.push([a, b, 'p']);
    if (op === 'm') for (let a = 11; a <= 18; a++) for (let b = 2; b <= 9; b++) if (a - b < 10 && a - b >= 2) out.push([a, b, 'm']);
  }
  return out;
}
const PM_OPS = () => ({ p: ['p'], m: ['m'], mix: ['p', 'm'] }[S.pmOp || 'p'] || ['p']);
const pmPool = (groups, ops = PM_OPS()) => groups.flatMap((g) => ops.flatMap((o) => pmSums(g, o)));
function pmMastery(g) {
  const all = pmPool([g], ['p', 'm']);
  return all.length ? Math.round(all.filter((q) => factState(q[0], q[1], q[2]) === 'good').length / all.length * 100) : 0;
}

function hintPM(q) {
  const [a, b, op] = q; const ans = qAns(q);
  const tel = (from, n, dir) => Array.from({ length: n }, (_, i) => from + dir * (i + 1)).join(', ');
  if (op === 'p') {
    if (a === b) return `Dubbel ${a} is ${ans}.`;
    if (Math.abs(a - b) === 1 && a + b > 6) { const s = Math.min(a, b); return `Bijna dubbel: dubbel ${s} is ${s * 2}, en nog 1 erbij is ${ans}.`; }
    if (a === 10 || b === 10) return `Plus 10: zet een 1 voor het getal. Het wordt ${ans}.`;
    if (a + b <= 10) return b <= 4 ? `Begin bij ${a} en tel ${b} verder: ${tel(a, b, 1)}.` : `Begin bij het grootste getal: ${b} + ${a}. Tel verder: ${tel(b, a, 1)}.`;
    if (a >= 10) return `${a} is 10 en ${a - 10}. ${a - 10} + ${b} = ${a - 10 + b}. Dus 10 + ${a - 10 + b} = ${ans}.`;
    const big = Math.max(a, b); const small = Math.min(a, b); const rest = small - (10 - big);
    return `Eerst naar de 10: ${big} + ${10 - big} = 10. Je hebt nog ${rest} over. 10 + ${rest} = ${ans}.`;
  }
  if (b === a - 10) return `Haal de ${b} eraf, dan hou je de 10 over.`;
  if (a <= 10) return b <= 4 ? `Begin bij ${a} en tel ${b} terug: ${tel(a, b, -1)}.` : `Denk aan de plussom: ${b} + ? = ${a}. Tel verder vanaf ${b} tot je bij ${a} bent.`;
  if (b <= a - 10) return `${a} is 10 en ${a - 10}. ${a - 10} − ${b} = ${a - 10 - b}. Dus 10 + ${a - 10 - b} = ${ans}.`;
  const first = a - 10; const rest = b - first;
  return `Eerst terug naar de 10: ${a} − ${first} = 10. Er moet nog ${rest} af. 10 − ${rest} = ${ans}.`;
}

// Kralen in rijtjes van 10 (zoals een rekenrek): bij plus twee kleuren, bij min worden de laatste kralen weggestreept.
function pmDots(q) {
  const [a, b, op] = q;
  const n = op === 'p' ? a + b : a;
  const bead = (i) => `<i class="${op === 'p' ? (i < a ? 'k1' : 'k2') : i >= a - b ? 'weg' : 'k1'}"></i>`;
  const rows = [];
  for (let r = 0; r * 10 < n; r++) rows.push(`<span class="dr">${Array.from({ length: Math.min(10, n - r * 10) }, (_, k) => bead(r * 10 + k)).join('')}</span>`);
  return `<div class="dots pmdots" aria-hidden="true">${rows.join('')}</div>
    <small class="dots-cap">${op === 'p' ? `${a} kralen en ${b} kralen erbij = ${a + b}.` : `${a} kralen, ${b} weggestreept: er blijven ${a - b} over.`}</small>`;
}

SCREENS.plusmin = function () {
  let sel = new Set(S.pmGroups && S.pmGroups.length ? S.pmGroups : ['10']);
  const draw = () => {
    const stars = (m) => (m >= 100 ? '⭐⭐⭐' : m >= 70 ? '⭐⭐' : m >= 30 ? '⭐' : '');
    const op = S.pmOp || 'p';
    app.innerHTML = `
      ${topbar('Plus en min', 'home', 'plus')}
      <div class="stack">
        <div class="setup-hero" style="background-image:url(img/plek/park.webp)">
          ${owl('point', 'setup-bonno')}
          <div class="speech">Plussen en minnen! Kies hieronder <b>welke sommen</b> en <b>hoe</b> je wilt oefenen.</div>
        </div>
        <div class="card stack">
          <h3>Welke sommen?</h3>
          <div class="pmgroups">
            ${PM_GROUPS.map((g) => { const on = sel.has(g.id); return `<button class="tchip pmchip ${on ? 'on' : ''}" data-g="${g.id}" aria-pressed="${on}" style="${on ? `background:${g.color}` : `color:${g.color}`}">
              ${g.name}<small>${g.sub}</small><span class="stars-mini">${stars(pmMastery(g.id))}</span></button>`; }).join('')}
          </div>
          <h3>Plus of min?</h3>
          <div class="seg opseg" id="pmop">${[['p', '➕ Plus'], ['m', '➖ Min'], ['mix', '🔀 Allebei']].map(([v, l]) => `<button data-v="${v}" class="${op === v ? 'on' : ''}">${l}</button>`).join('')}</div>
        </div>
        <div class="card stack">
          <h3>Hoe wil je oefenen?</h3>
          <div class="pmmodes">
            <button class="btn big green" data-m="calm" ${sel.size ? '' : 'disabled'}>🧘 Rustig oefenen</button>
            <button class="btn big" data-m="voice" ${sel.size ? '' : 'disabled'}>🎤 Hardop zeggen</button>
            <button class="btn big orange" data-m="juf" ${sel.size ? '' : 'disabled'}>🙋 Juf vraagt!</button>
          </div>
          <label class="switch rustig-switch" style="text-align:left"><span>⏱️ Met klokje (${clockSecs()} sec)<small>Bij Hardop zeggen en Juf vraagt.</small></span><input type="checkbox" id="pmclock" ${S.clockOff ? '' : 'checked'}></label>
        </div>
      </div>`;
    app.querySelectorAll('.pmchip').forEach((b) => (b.onclick = () => { const g = b.dataset.g; sel.has(g) ? sel.delete(g) : sel.add(g); S.pmGroups = [...sel]; save(); draw(); }));
    app.querySelectorAll('#pmop button').forEach((b) => (b.onclick = () => { S.pmOp = b.dataset.v; save(); draw(); }));
    $('#pmclock').onchange = (e) => { S.clockOff = !e.target.checked; save(); };
    app.querySelectorAll('.pmmodes button').forEach((b) => (b.onclick = () => {
      const pool = pmPool(PM_GROUPS.map((g) => g.id).filter((g) => sel.has(g)));
      if (!pool.length) return;
      const mode = b.dataset.m; const level = mode === 'calm' || S.clockOff ? 1 : 2;
      if (mode !== 'calm' && engine() === 'offline') OFF.load().catch(() => {});
      if (mode === 'juf') go('jufIntro', { tables: [], level, pool });
      else startSession({ mode, tables: [], pool, level });
    }));
  };
  draw();
};
