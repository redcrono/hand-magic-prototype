// 소리는 모두 Web Audio로 그 자리에서 만들어요. 가락도 이 게임을 위해 새로 지었어요.
window.Snd = (() => {
  let ac, master, mus, sfx, on = true, notes = {}, noiseB, timer, step = 0, next = 0, mode = null;
  try { on = localStorage.getItem('jw_mad_snd') !== '0' } catch (e) {}
  const F = {A3:220, B3:246.9, D4:293.7, E4:329.6, G4:392, A4:440, B4:493.9, D5:587.3, E5:659.3, G5:784, A5:880, D3:146.8, G3:196, E3:164.8, G2:98, D2:73.4, A2:110, E2:82.4};
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = on ? 0.8 : 0;
    const c = ac.createDynamicsCompressor(); master.connect(c); c.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = 0.34; mus.connect(master); sfx = ac.createGain(); sfx.gain.value = 0.55; sfx.connect(master);
    noiseB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ac.resume().catch(() => {}); timer = setInterval(sched, 60);
  }
  function pluck(f) { // 가야금처럼 뜯는 소리 (Karplus-Strong)
    if (notes[f]) return notes[f];
    const sr = 22050, n = Math.floor(sr * 1.1), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), N = Math.round(sr / f), r = new Float32Array(N);
    let lp = 0; for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.6; r[i] = lp }
    for (let i = 0, k = 0; i < n; i++) { const a = r[k], q = r[(k + 1) % N]; d[i] = a * Math.min(1, (n - i) / 2000); r[k] = (a * 0.52 + q * 0.48) * 0.9965; k = (k + 1) % N }
    return notes[f] = b;
  }
  function play(f, t, g) { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = pluck(f); v.gain.value = g; s.connect(v); v.connect(mus); s.start(t) }
  function osc(type, f0, f1, dur, g, t = ac.currentTime, out = sfx) {
    const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(g, t + 0.006); v.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(v); v.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(f0, f1, q, dur, g, t = ac.currentTime, out = sfx, type = 'bandpass') {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noiseB; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(b); b.connect(v); v.connect(out); s.start(t, Math.random() * 0.4, dur + 0.05);
  }
  const kung = (t, g) => { osc('sine', 130, 62, 0.22, 0.9 * g, t, mus) }, duk = (t, g) => { noise(2600, 1500, 1.2, 0.07, 0.6 * g, t, mus); osc('triangle', 520, 380, 0.05, 0.3 * g, t, mus) };
  // 자진모리 풍 12박 장구, 5음 가락
  const JG = 'D.d kd. k.d kd.'.replace(/ /g, '');
  const M1 = ['D4 . E4 G4 . A4 G4 . E4 D4 . .', 'E4 . G4 A4 . B4 A4 . G4 E4 . .', 'A4 . B4 D5 . B4 A4 . G4 A4 . G4', 'E4 . D4 E4 . G4 D4 . . . . .',
    'D5 . B4 A4 . B4 D5 . E5 D5 . .', 'B4 . A4 G4 . A4 B4 . A4 G4 . E4', 'D4 . E4 G4 . E4 G4 . A4 B4 . A4', 'G4 . E4 D4 . E4 D4 . . . . .'];
  const M2 = ['E4 E4 . G4 . E4 D4 . E4 . . .', 'E4 E4 . G4 . A4 B4 . A4 G4 . .', 'E5 . D5 B4 . D5 B4 . A4 G4 . A4', 'B4 . A4 G4 . E4 D4 . E4 E4 . .'];
  const B1 = ['D3', 'E3', 'A2', 'D3', 'G3', 'E3', 'G3', 'D3'], B2 = ['E3', 'E3', 'G2', 'E3'];
  function sched() {
    if (!ac || !mode || ac.state !== 'running') { next = 0; return }
    if (!next || next < ac.currentTime - 0.3) next = ac.currentTime + 0.05;
    const boss = mode === 'boss', dt = boss ? 0.142 : 0.172, M = boss ? M2 : M1, B = boss ? B2 : B1;
    while (next < ac.currentTime + 0.25) {
      const bar = Math.floor(step / 12) % M.length, s = step % 12, c = JG[s], n = M[bar].split(' ')[s];
      const sw = s % 3 === 1 ? 0.012 : 0;
      if (c === 'D') { kung(next, boss ? 0.62 : 0.4); duk(next, 0.4) } else if (c === 'k') kung(next, boss ? 0.5 : 0.28); else if (c === 'd') duk(next, boss ? 0.42 : 0.24);
      if (n !== '.' && F[n]) play(F[n], next + sw, 0.62);
      if (s === 0 || (boss && s === 6)) play(F[B[bar]], next, 0.5);
      next += dt; step++;
    }
  }
  const S = {
    jump: () => osc('triangle', 330, 660, 0.13, 0.32), land: () => noise(500, 200, 0.8, 0.07, 0.22),
    fire: () => { noise(700, 2600, 0.8, 0.2, 0.42); osc('sawtooth', 240, 520, 0.12, 0.1) }, big: () => { noise(300, 2600, 0.7, 0.42, 0.75); osc('sawtooth', 110, 420, 0.3, 0.24) },
    ready: () => osc('sine', 880, 1320, 0.12, 0.2), net: () => { osc('triangle', 1250, 760, 0.16, 0.2); noise(5200, 2600, 3, 0.16, 0.26) },
    bind: () => [784, 988, 1175].forEach((f, i) => osc('triangle', f, f, 0.12, 0.2, ac.currentTime + i * 0.045)),
    hit: () => { osc('square', 330, 85, 0.13, 0.22); noise(1500, 380, 0.8, 0.15, 0.6) }, stomp: () => { osc('square', 210, 520, 0.12, 0.2); noise(800, 300, 0.8, 0.08, 0.4) },
    yelp: () => { osc('triangle', 900, 1500, 0.07, 0.24); osc('triangle', 1400, 620, 0.16, 0.24, ac.currentTime + 0.07) }, clang: () => { osc('square', 1500, 1420, 0.2, 0.11); osc('square', 2230, 2190, 0.14, 0.08) },
    eat: () => { osc('sine', 300, 720, 0.1, 0.3); osc('sine', 420, 900, 0.1, 0.3, ac.currentTime + 0.09) }, coin: () => { osc('square', 988, 988, 0.05, 0.1); osc('square', 1319, 1319, 0.16, 0.1, ac.currentTime + 0.05) },
    heal: () => [523, 659, 784, 1047].forEach((f, i) => osc('sine', f, f, 0.16, 0.24, ac.currentTime + i * 0.06)), hurt: () => { osc('sawtooth', 440, 120, 0.24, 0.26); noise(900, 300, 0.8, 0.14, 0.4) },
    empty: () => osc('sine', 200, 140, 0.16, 0.3), lamp: () => [587, 784, 988, 1175].forEach((f, i) => osc('triangle', f, f, 0.3, 0.18, ac.currentTime + i * 0.09)),
    jing: () => { [196, 293, 391, 523].forEach((f, i) => osc('sine', f, f * 0.985, 1.6 - i * 0.2, 0.26 / (i + 1))); noise(3000, 900, 0.6, 0.5, 0.22) }, warn: () => { osc('square', 620, 620, 0.07, 0.13); osc('square', 620, 620, 0.07, 0.13, ac.currentTime + 0.12) },
    thud: () => { osc('sine', 120, 42, 0.3, 0.9); noise(400, 120, 0.7, 0.2, 0.6) }, dash: () => noise(400, 2200, 0.7, 0.4, 0.55), tail: () => { S.hit(); osc('triangle', 700, 1500, 0.18, 0.2) },
    whack: (n = 0) => { const p = Math.min(9, n); noise(1500 + p * 120, 300, 0.7, 0.14, 0.8); osc('square', 200 + p * 34, 70, 0.12, 0.3); osc('sine', 150 + p * 10, 48, 0.16, 0.8) },
    seal: (n = 0) => { const f = [294, 392, 587][n] || 294; osc('triangle', f * 2, f * 2, 0.16, 0.34); osc('sine', 120, 60, 0.18, 0.7); noise(3000, 1800, 2, 0.05, 0.4) },
    puff: () => { noise(900, 260, 0.6, 0.24, 0.6); osc('sine', 520, 1200, 0.12, 0.2) }, fizz: () => { osc('sawtooth', 260, 140, 0.18, 0.12); noise(800, 300, 1, 0.1, 0.2) },
    tease: () => [0, 0.09, 0.18, 0.27].forEach((d, i) => osc('sawtooth', 300 + (i % 2) * 90, 210, 0.08, 0.13, ac.currentTime + d)),
    lift: () => osc('triangle', 240, 420, 0.1, 0.12), order: () => { osc('sawtooth', 190, 260, 0.12, 0.16); osc('sawtooth', 260, 170, 0.22, 0.16, ac.currentTime + 0.13) },
    laugh: () => { for (let i = 0; i < 9; i++) { const t = ac.currentTime + i * 0.075 + Math.random() * 0.04, f = 280 + Math.random() * 380; osc('triangle', f * 1.25, f, 0.07, 0.07, t) } noise(1100, 900, 0.8, 0.5, 0.06) },
    flutter: () => { for (let i = 0; i < 8; i++) osc('sine', 1100 + Math.random() * 900, 1500, 0.07, 0.07, ac.currentTime + i * 0.05) }, tear: () => { noise(2600, 700, 1.6, 0.3, 0.6); [784, 659, 523].forEach((f, i) => osc('square', f, f * 0.9, 0.12, 0.09, ac.currentTime + 0.1 + i * 0.1)) },
    heaven: () => { [196, 293.7, 392, 587, 784].forEach((f, i) => osc('sine', f, f, 2.6, 0.16, ac.currentTime + i * 0.07)); noise(6000, 2500, 0.7, 1.4, 0.12) },
    win: () => ['D4', 'G4', 'A4', 'B4', 'D5', 'E5', 'G5'].forEach((n, i) => osc('triangle', F[n], F[n], 0.4, 0.24, ac.currentTime + i * 0.11)), lose: () => ['A4', 'G4', 'E4', 'D4'].forEach((n, i) => osc('triangle', F[n], F[n] * 0.98, 0.36, 0.24, ac.currentTime + i * 0.2)),
    cheer: (n = 0) => { const b = [659, 784, 880, 988, 1175][Math.min(4, n)]; osc('triangle', b, b, 0.09, 0.22); osc('triangle', b * 1.5, b * 1.5, 0.18, 0.22, ac.currentTime + 0.08) }
  };
  return {
    init, sfx: (n, a) => { if (ac && on && ac.state === 'running') try { S[n](a) } catch (e) {} },
    music: m => { if (mode !== m) { mode = m; step = 0 } },
    toggle: () => { on = !on; if (master) master.gain.value = on ? 0.8 : 0; try { localStorage.setItem('jw_mad_snd', on ? '1' : '0') } catch (e) {} return on },
    slow: v => { if (mus) mus.gain.setTargetAtTime(v ? 0.1 : 0.34, ac.currentTime, 0.05) },
    get on() { return on }, suspend: () => { if (ac) ac.suspend().catch(() => {}) }
  };
})();
