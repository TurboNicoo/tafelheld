// Offline spraakherkenning op het apparaat zelf (Vosk, Nederlands model). Luistert alleen naar getallen.
// Geen geluid naar internet; werkt in Chrome, Edge, Safari en Firefox.
(function (root) {
  'use strict';
  const MODEL_URL = 'vendor/model-nl.tar.gz';
  const U = ['een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen'];
  const T = ['twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];
  const TEENS = ['tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];

  function grammar() {
    const g = ['nul', 'honderd', 'keer', 'maal', 'is', 'en', '[unk]', ...U, ...TEENS, ...T];
    for (const u of U) for (const t of T) {
      g.push(u + (u.endsWith('e') ? 'ën' : 'en') + t); // tweeëntwintig
      g.push(u + ' en ' + t); // "drie en twintig"
    }
    return JSON.stringify(g);
  }

  let modelP = null;
  let model = null;
  let stream = null;
  let ctx = null;
  let active = null; // huidige luistersessie

  const diag = { events: 0, peak: 0, tape: [] };
  // Alleen lokaal (localhost): laatste ~9 s geluid bewaren voor foutzoeken.
  const DIAG_REC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  function tapeWav() {
    const len = diag.tape.reduce((n, c) => n + c.length, 0);
    const buf = new ArrayBuffer(44 + len * 2); const v = new DataView(buf); const rate = diag.tapeRate || 48000;
    const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, len * 2, true);
    let o = 44;
    for (const c of diag.tape) for (let i = 0; i < c.length; i++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 0x7fff, true);
    return new Blob([buf], { type: 'audio/wav' });
  }
  function unlock() {
    try {
      ctx = ctx || new (root.AudioContext || root.webkitAudioContext)();
      if (ctx.state !== 'running') ctx.resume();
    } catch { /* geen audio */ }
  }
  root.addEventListener('pointerdown', unlock, true);
  root.addEventListener('keydown', unlock, true);

  const supported = () => !!(root.WebAssembly && root.Worker && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (root.AudioContext || root.webkitAudioContext));

  // Op hosts met een maximale bestandsgrootte staat het model in stukken (zie deploy.sh); dan plakken we ze aan elkaar.
  async function modelUrl() {
    let info = null;
    try { const r = await fetch('vendor/model-nl.parts.json', { cache: 'no-cache' }); if (r.ok) info = await r.json(); } catch { /* geen stukken */ }
    if (!info || !info.n) return MODEL_URL;
    const parts = await Promise.all(Array.from({ length: info.n }, (_, i) => fetch(`vendor/model-nl.part${i}`).then((r) => { if (!r.ok) throw new Error('model-stuk ' + i); return r.blob(); })));
    return URL.createObjectURL(new Blob(parts, { type: 'application/gzip' }));
  }
  function load() {
    if (!modelP) {
      modelP = (async () => {
        if (!root.Vosk) {
          await new Promise((res, rej) => {
            const s = document.createElement('script');
            s.src = 'vendor/vosk.js'; s.onload = res; s.onerror = () => rej(new Error('vosk.js laden mislukt'));
            document.head.appendChild(s);
          });
        }
        model = await root.Vosk.createModel(await modelUrl(), -1);
        return model;
      })().catch((e) => { modelP = null; throw e; });
    }
    return modelP;
  }

  async function openMic() {
    if (stream && stream.getAudioTracks().some((t) => t.readyState === 'live')) return;
    stream = await navigator.mediaDevices.getUserMedia({
      // Pure microfoon: de geluidsbewerking van de browser (echo-onderdrukking) vervormde op een Mac de stem tot ruis.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      video: false,
    });
  }

  function stop() {
    if (!active) return;
    const a = active; active = null;
    clearTimeout(a.timer); clearTimeout(a.watch);
    try { a.node.disconnect(); a.src.disconnect(); } catch { /* al los */ }
    try { a.rec.remove(); } catch { /* al weg */ }
  }

  // Microfoon helemaal vrijgeven (bij verlaten van een oefenscherm).
  function release() {
    stop();
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
  }

  async function listen({ onStart, onInterim, onNumbers, onNothing, onError, onLevel, maxMs = 9000 }) {
    stop();
    const me = {};
    active = me;
    try {
      await load();
      await openMic();
    } catch (e) {
      if (active !== me) return;
      active = null;
      const name = e && e.name;
      diag.openError = (name || '') + ': ' + (e && e.message);
      onError && onError(name === 'NotAllowedError' || name === 'SecurityError' ? 'not-allowed' : name === 'NotFoundError' ? 'audio-capture' : 'offline-load');
      return;
    }
    if (active !== me) return;
    ctx = ctx || new (root.AudioContext || root.webkitAudioContext)();
    if (ctx.state === 'suspended') { try { await ctx.resume(); } catch { /* */ } }
    const rec = new model.KaldiRecognizer(ctx.sampleRate, grammar());
    const src = ctx.createMediaStreamSource(stream);
    const node = ctx.createScriptProcessor(4096, 1, 1);
    Object.assign(me, { rec, src, node });
    let heardSomething = false;
    const finish = (fn) => { if (active !== me) return; stop(); fn(); };

    diag.partials = 0; diag.raw = []; diag.tape = []; diag.tapeRate = ctx.sampleRate;
    const keep = (t) => { if (t && diag.raw[diag.raw.length - 1] !== t) { diag.raw.push(t); if (diag.raw.length > 12) diag.raw.shift(); } };
    rec.on('partialresult', (m) => {
      diag.partials++; keep('p:' + (m.result.partial || ''));
      const p = (m.result.partial || '').replace(/\[unk\]/g, '').trim();
      if (p && active === me) { heardSomething = true; onInterim && onInterim(p); }
    });
    rec.on('result', (m) => {
      keep('r:' + (m.result.text || ''));
      const text = (m.result.text || '').replace(/\[unk\]/g, '').trim();
      if (!text) return; // alleen ruis: blijf luisteren
      const n = root.Numbers.parseLastNumber(text);
      if (n === null) { heardSomething = true; return; }
      finish(() => onNumbers([n], text));
    });
    rec.on('error', (m) => { diag.recError = String(m && (m.error || JSON.stringify(m))); });
    rec.on('error', () => finish(() => onError && onError('offline-load')));
    // Geluidsniveau meten: voor de meter en om een geblokkeerde microfoon (alleen nullen) te herkennen.
    let peak = 0; const t0 = Date.now(); let warned = false; let events = 0;
    const track = stream.getAudioTracks()[0];
    Object.assign(diag, {
      ctxState: ctx.state, rate: ctx.sampleRate, label: track && track.label, muted: track && track.muted,
      ready: track && track.readyState, settings: track && JSON.stringify(track.getSettings()), events: 0, peak: 0,
    });
    // Komen er na 2 s nog geen geluidsblokken binnen, dan slaapt de audio: nog één keer wekken, anders melden.
    me.watch = setTimeout(() => {
      if (active !== me || events) return;
      diag.ctxState = ctx.state;
      ctx.resume().catch(() => {});
      setTimeout(() => { if (active === me && !events) finish(() => onError && onError('audio-stuck')); }, 1200);
    }, 2000);
    node.onaudioprocess = (ev) => {
      if (active !== me) return;
      events++; diag.events = events;
      const d = ev.inputBuffer.getChannelData(0);
      let sum = 0; for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
      const rms = Math.sqrt(sum / d.length);
      peak = Math.max(peak, rms); diag.peak = peak;
      onLevel && onLevel(Math.min(1, rms * 12));
      if (!warned && peak === 0 && Date.now() - t0 > 2500) { warned = true; finish(() => onError && onError('silent-mic')); return; }
      if (DIAG_REC) { diag.tape.push(new Float32Array(d)); if (diag.tape.length > 110) diag.tape.shift(); }
      try { rec.acceptWaveform(ev.inputBuffer); } catch { /* overslaan */ }
    };
    src.connect(node);
    node.connect(ctx.destination);
    me.timer = setTimeout(() => finish(() => onNothing && onNothing(heardSomething ? '?' : '')), maxMs);
    onStart && onStart();
  }

  root.OfflineSpeech = { supported, load, listen, stop, release, unlock, diag, tapeWav, isLoaded: () => !!model };
})(this);
