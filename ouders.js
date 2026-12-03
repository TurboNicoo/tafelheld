'use strict';
/* Overzicht voor ouders: per tafel hoe goed en hoe snel, lastige sommen, oefenen per dag en toetsen.
   Bekijkt ook andere spelers (alleen lezen) door S tijdelijk te wisselen. */

function withPlayer(id, fn) {
  if (id === P.current) return fn();
  const keep = S;
  try { S = Object.assign(structuredClone(DEFAULTS), JSON.parse(localStorage.getItem('tafelheld-p-' + id) || '{}')); S.settings = Object.assign({}, DEFAULTS.settings, S.settings); return fn(); } finally { S = keep; }
}

function parentData() {
  const lv = levelNow();
  let tot = 0; let good = 0;
  for (const s of Object.values(S.stats)) { tot += s.r + s.w; good += s.r; }
  // per tafel (keer)
  const tables = Array.from({ length: 10 }, (_, i) => {
    const t = i + 1; let r = 0; let w = 0; let msSum = 0; let msN = 0; let fast = 0; let seen = 0;
    for (let a = 1; a <= 10; a++) {
      const s = S.stats[a + 'x' + t]; if (!s) continue;
      seen++; r += s.r; w += s.w; if (s.ms) { msSum += s.ms; msN++; } if (s.f && factState(a, t) === 'good') fast++;
    }
    const d = divGood([t]);
    return { t, m: mastery(t), pct: r + w ? Math.round(r / (r + w) * 100) : null, sec: msN ? msSum / msN / 1000 : null, fast, seen, d };
  });
  // dagen (laatste 14)
  const days = [];
  for (let k = 13; k >= 0; k--) { const d = new Date(Date.now() - k * 864e5); const key = localDay(d); days.push({ d, ...(S.days && S.days[key] || { n: 0, ok: 0 }) }); }
  const hard = hardFacts().slice(0, 12).map((q) => ({ q, s: S.stats[qKey(q[0], q[1], q[2])] }));
  const lastDay = S.days ? Object.keys(S.days).sort().pop() : null;
  return { lv, tot, good, tables, days, hard, lastDay, hist: S.history.slice(-10), clock: clockSecs(), cups: trophyCount(), streak: S.streak, stars: S.stars, name: S.name, div: canDivide(), dtot: divGood() };
}

function parentAdvice(d) {
  const out = [];
  const lvT = LEVELS[d.lv].tables;
  const weak = d.tables.filter((x) => lvT.includes(x.t)).sort((a, b) => a.m - b.m).slice(0, 2).filter((x) => x.m < 100);
  if (d.tot < 20) out.push('Er is nog weinig geoefend. Een paar minuten per dag werkt beter dan één keer lang.');
  if (weak.length) out.push(`Oefen deze week vooral de tafel${weak.length > 1 ? 's' : ''} van <b>${weak.map((x) => x.t).join(' en ')}</b>: die ${weak.length > 1 ? 'zijn' : 'is'} op dit niveau het minst groen.`);
  const often = d.tables.filter((x) => x.pct != null && x.pct < 70 && !weak.includes(x));
  if (often.length) out.push(`De tafel${often.length > 1 ? 's' : ''} van <b>${often.map((x) => x.t).join(', ')}</b> ${often.length > 1 ? 'gaan' : 'gaat'} vaak fout (${often.map((x) => x.pct + '%').join(', ')} goed). Begin daar met "Rustig oefenen", met tips.`);
  const slow = d.tables.filter((x) => x.sec != null && x.sec > d.clock).map((x) => x.t);
  if (slow.length) out.push(`Bij de tafel${slow.length > 1 ? 's' : ''} van <b>${slow.join(', ')}</b> is de gemiddelde bedenktijd langer dan het klokje (${d.clock} sec). Rustig oefenen en daarna "Juf vraagt!" helpt om sneller te worden.`);
  const active = d.days.filter((x) => x.n > 0).length;
  if (d.tot >= 20) out.push(active >= 5 ? `Mooi: in de afgelopen 2 weken is er op <b>${active} dagen</b> geoefend.` : `In de afgelopen 2 weken is er op ${active} ${active === 1 ? 'dag' : 'dagen'} geoefend. Probeer er een vast moment van te maken, bijvoorbeeld na het eten.`);
  if (d.hard.length) out.push(`Er zijn <b>${d.hard.length}</b> lastige sommen. Met de knop hieronder oefent je kind precies die sommen.`);
  return out;
}

SCREENS.ouders = function ({ pid } = {}) {
  pid = pid && P.list.some((p) => p.id === pid) ? pid : P.current;
  const d = withPlayer(pid, parentData);
  const maxN = Math.max(10, ...d.days.map((x) => x.n));
  const pctAll = d.tot ? Math.round(d.good / d.tot * 100) : null;
  const tile = (v, l) => `<div class="pt-tile"><b>${v}</b><small>${l}</small></div>`;
  const secTxt = (s) => (s == null ? '–' : s.toLocaleString('nl-NL', { maximumFractionDigits: 1 }) + ' s');
  app.innerHTML = `
    ${topbar('Voor ouders', 'settings', 'medal')}
    <div class="stack" style="max-width:720px;margin:0 auto">
      ${P.list.length > 1 ? `<div class="pt-players">${P.list.map((p) => `<button class="${p.id === pid ? 'on' : ''}" data-pid="${p.id}">${p.avatar} ${esc(p.name)}</button>`).join('')}</div>` : ''}
      <div class="card stack">
        <h3>${esc(d.name)} · niveau ${d.lv + 1}: ${esc(withPlayer(pid, () => lvName(d.lv)))}</h3>
        <div class="pt-tiles">
          ${tile(d.tot, 'sommen gemaakt')}
          ${tile(pctAll == null ? '–' : pctAll + '%', 'goed')}
          ${tile(d.cups + '/' + TROPHIES.length, 'bekers')}
          ${tile(d.lastDay ? new Date(d.lastDay).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }) : '–', 'laatst geoefend')}
        </div>
      </div>
      <div class="card stack pt-advice">
        <h3>💡 Tips voor deze week</h3>
        ${parentAdvice(d).map((x) => `<p>${x}</p>`).join('') || '<p>Nog geen tips: er is nog niet genoeg geoefend.</p>'}
        ${d.hard.length && pid === P.current ? '<button class="btn orange" id="pt-hard">💪 Laat de lastige sommen oefenen</button>' : ''}
      </div>
      <div class="card stack">
        <h3>Oefenen per dag <small class="muted">(laatste 2 weken)</small></h3>
        <div class="pt-days" role="img" aria-label="Aantal sommen per dag in de laatste 2 weken">
          ${d.days.map((x) => `<div class="pt-day" title="${x.d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}: ${x.n} sommen, ${x.ok} goed">
            <span class="pt-n">${x.n || ''}</span>
            <div class="pt-bar" style="height:${x.n / maxN * 100}%"><i class="ok" style="flex:${x.ok}"></i><i class="no" style="flex:${x.n - x.ok}"></i></div>
            <small>${x.d.toLocaleDateString('nl-NL', { weekday: 'short' }).slice(0, 2)}</small></div>`).join('')}
        </div>
        <div class="pt-key"><span><i class="ok"></i>goed</span><span><i class="no"></i>fout</span></div>
        <p class="muted" style="margin:0;font-size:14px">Het oefenen per dag en de bedenktijd worden bijgehouden vanaf versie 3.8.</p>
      </div>
      <div class="card stack">
        <h3>Per tafel</h3>
        <p class="muted" style="margin:0;font-size:14px">Groen = 2× achter elkaar goed. Snel = goed binnen het klokje (nu ${d.clock} sec).</p>
        <table class="pt-table">
          <tr><th>Tafel</th><th>Kent</th><th>Goed</th><th>Tijd</th><th>Snel</th>${d.div ? '<th>Delen</th>' : ''}</tr>
          ${d.tables.map((x) => `<tr>
            <td><b style="color:${color(x.t)}">${x.t}</b></td>
            <td><div class="minibar"><div style="width:${x.m}%;background:${color(x.t)}"></div></div><small>${x.m / 10}/10</small></td>
            <td>${x.pct == null ? '–' : x.pct + '%'}</td>
            <td class="${x.sec != null && x.sec > d.clock ? 'slow' : ''}">${secTxt(x.sec)}</td>
            <td>${x.fast}/10</td>${d.div ? `<td>${x.d}/10</td>` : ''}</tr>`).join('')}
        </table>
      </div>
      <div class="card stack">
        <h3>Lastige sommen</h3>
        ${d.hard.length ? `<div class="mistakes">${d.hard.map(({ q, s }) => `<span title="${s ? s.w + '× fout' : ''}">${qText(q)} = ${qAns(q)} <small>${s ? s.w + '×' : ''}</small></span>`).join('')}</div>` : '<p class="muted" style="margin:0">Geen lastige sommen. Knap!</p>'}
      </div>
      ${d.hist.length ? `<div class="card stack"><h3>Proeftoetsen</h3>
        <div class="pt-grades">${d.hist.map((h) => `<div title="${new Date(h.date).toLocaleDateString('nl-NL')}: ${h.score}/${h.total}"><b>${h.grade}</b><small>${new Date(h.date).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}</small></div>`).join('')}</div></div>` : ''}
    </div>`;
  app.querySelectorAll('[data-pid]').forEach((b) => (b.onclick = () => go('ouders', { pid: b.dataset.pid })));
  const h = $('#pt-hard'); if (h) h.onclick = () => startSession({ mode: 'calm', tables: [], pool: d.hard.map((x) => x.q), n: Math.min(Math.max(d.hard.length, 5), 15) });
};
