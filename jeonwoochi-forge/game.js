// 전우치 · 네가 맞아라 (마당 한 판 시제품, 새 그림판). 규칙은 jeonwoochi-madang 과 같고 그림과 움직임만 달라요
// 규칙 하나: 전우치는 때리지 않는다. 모든 매는 적의 손에서 나와 적이 맞는다.
(() => {
'use strict';
const VERSION = '0.3-새그림', Q = new URLSearchParams(location.search), TEST = Q.has('test');
const $ = i => document.getElementById(i), cv = $('cv'), cx = cv.getContext('2d', {alpha: false});
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], hyp = Math.hypot;
const INK = '#2b1d2a', AW = 380, Y0 = 112, Y1 = 176; // 마당 폭, 발이 닿는 깊이
const AT = window.ATLAS, img = new Image(); let white, S = 3, VW = 360, VH = 200, camX = 0, camY = 0, zoom = 1, shake = 0;

// ───────── 그리기 도구
const snap = v => Math.round(v * S) / S;
function mask(c) { const m = document.createElement('canvas'); m.width = img.width; m.height = img.height; const g = m.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = c; g.fillRect(0, 0, m.width, m.height); return m }
function spr(n, x, y, ax, ay, o = {}) {
  const a = AT[n]; if (!a) return; const [u, v, w, h, ox, oy] = a, g = o.g || cx, kx = o.sx || 1, ky = o.sy || 1; if (o.alpha != null) g.globalAlpha = o.alpha;
  const im = o.white ? white : img;
  if (o.flip || kx !== 1 || ky !== 1 || o.rot) { g.save(); g.translate(snap(x), snap(y)); if (o.rot) g.rotate(o.rot); g.scale(o.flip ? -kx : kx, ky); g.drawImage(im, u, v, w, h, ox - ax, oy - ay, w, h); g.restore() } else g.drawImage(im, u, v, w, h, snap(x + ox - ax), snap(y + oy - ay), w, h);
  if (o.alpha != null) g.globalAlpha = 1;
}
function txt(s, x, y, c = '#fff8ec', o = {}) {
  const g = cx, z = o.size || 12; g.font = `${o.thin ? 400 : 700} ${z}px G11,sans-serif`; g.textAlign = o.align || 'center'; x = Math.round(x); y = Math.round(y); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.line !== false) { g.fillStyle = o.ink || INK; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, 1], [0, 2]]) g.fillText(s, x + a, y + b) } g.fillStyle = c; g.fillText(s, x, y); g.globalAlpha = 1;
}
const GL = {};
function glow(x, y, r, c, a) { let k = GL[c]; if (!k) { k = GL[c] = document.createElement('canvas'); k.width = k.height = 48; const g = k.getContext('2d'), q = g.createRadialGradient(24, 24, 0, 24, 24, 24); q.addColorStop(0, c); q.addColorStop(1, c.replace(/,1\)$/, ',0)')); g.fillStyle = q; g.fillRect(0, 0, 48, 48) } cx.globalAlpha = a; cx.drawImage(k, x - r, y - r, r * 2, r * 2); cx.globalAlpha = 1 }

// ───────── 새 그림: 발끝 자리와 장면 고르기
const AN = {h: [36, 62], g: [44, 68], G: [54, 88], s: [44, 66]}, UP = 15; // UP: 키가 커진 만큼 글자를 위로
const fr = (t, n) => ((Math.floor(t) % n) + n) % n;
const fxs = (k, x, y, n, life, ax, ay, flip) => parts.push({k: 'spr', n: k, x, y, ax, ay, cnt: n, t: 0, life, vx: 0, vy: 0, g: 0, flip});

// ───────── 도술
const SEAL = {in: ['寅', '인', '#ff9d3a'], sa: ['巳', '사', '#5fbf78'], o: ['午', '오', '#8a9af0']};
const SP = {swap: {n: '바꿔치기', q: ['in', 'sa']}, face: {n: '얼굴 바꾸기', q: ['sa', 'o']}, bf: {n: '밥알 나비', q: ['o', 'in']}, big: {n: '천상 선관', q: ['o', 'sa', 'in']}};
const FULL = 14;

// ───────── 입력
const K = {l: 0, r: 0, u: 0, d: 0}, joy = {x: 0, y: 0}; let tapQ = [], dirQ = [];
const KEY = {ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyZ: 'in', KeyJ: 'in', KeyX: 'sa', KeyK: 'sa', KeyC: 'o', KeyL: 'o', Space: 'taunt', ShiftLeft: 'taunt'};
function press(k, v) { if (k in K) { if (v && !K[k]) dirQ.push(k); K[k] = v ? 1 : 0 } else if (v) tapQ.push(k) }
function clearInput() { for (const k in K) K[k] = 0; tapQ = []; dirQ = []; joy.x = joy.y = 0; $('jk').style.transform = ''; for (const e of document.querySelectorAll('.on')) e.classList.remove('on') }
let touchUI = false;
function setTouch(v) { if (v === touchUI) return; touchUI = v; document.documentElement.classList.toggle('touch', v); book(); resize() }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = KEY[e.code]; if (k && !e.repeat) setTouch(false);
  if (state === 'play' && k) { e.preventDefault(); if (!e.repeat) press(k, 1) } if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { state === 'play' ? pause() : state === 'pause' && resume() } else if (e.code === 'KeyM') sndBtn();
  else if (state !== 'play' && (e.code === 'Enter' || e.code === 'Space') && document.activeElement.tagName !== 'BUTTON' && uiT > 0.5) { e.preventDefault(); const b = {title: 'bStart', pause: 'bResume', lose: 'bRetry', win: 'bAgain'}[state]; b && $(b).click() }
});
addEventListener('keyup', e => { const k = KEY[e.code]; if (k in K) press(k, 0) });
for (const [id, k] of [['s_in', 'in'], ['s_sa', 'sa'], ['s_o', 'o'], ['bT', 'taunt']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); if (state === 'play') press(k, 1) }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => b.classList.remove('on')) }
{ const j = $('joy'); let id = null, ox = 0, oy = 0, was = '';
  const mv = e => { let x = e.clientX - ox, y = e.clientY - oy; const d = hyp(x, y) || 1, m = Math.min(1, d / 34); x = x / d * m; y = y / d * m; $('jk').style.transform = `translate(${x * 34}px,${y * 34}px)`; if (m < 0.3) { joy.x = joy.y = 0; was = ''; return } joy.x = x; joy.y = y; const q = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'l' : 'r') : y < 0 ? 'u' : 'd'; if (q !== was) { was = q; dirQ.push(q) } };
  j.addEventListener('pointerdown', e => { e.preventDefault(); try { j.setPointerCapture(e.pointerId) } catch (x) {} id = e.pointerId; const r = $('jb').getBoundingClientRect(), inn = hyp(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.7; ox = inn ? r.left + r.width / 2 : e.clientX; oy = inn ? r.top + r.height / 2 : e.clientY; was = ''; mv(e) });
  j.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e) }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) j.addEventListener(t, e => { if (e.pointerId === id) { id = null; joy.x = joy.y = 0; was = ''; $('jk').style.transform = '' } });
}
addEventListener('touchstart', () => setTouch(true), {passive: true}); document.addEventListener('touchmove', e => { if (!e.target.closest('.ov')) e.preventDefault() }, {passive: false});
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault());

// ───────── 상태
let state = 'load', uiT = 0, time = 0, hs = 0, flash = 0, H, foes, parts, pops, says, props, seq = [], seqT = 0, seqAge = 0, mark = null, spirit = 0, cine = null, phase = 0, phT = 0, hits = 0, stat, lol = 0, grade = null, combo = null, freeze = null, hint = null, hintT = 0, seen = {}, banT = 0, ban = null, endT = 0, ts = 1, spawnT = 0, ghost = [], sato = null, checkpoint = 0;
const FNAME = ['포졸', '장사'];
function reset(ph) {
  H = {x: 150, y: 146, dir: 1, hp: 5, inv: 0, hurt: 0, t: 0, run: 0, mv: 0, disg: 0, taunt: 0, tcd: 0, stun: 0, pose: 0, dead: false, z: 0};
  foes = []; parts = []; pops = []; says = []; props = []; ghost = []; seq = []; mark = null; cine = null; grade = combo = freeze = null; hint = null; hintT = 0; sato = null; endT = 0; hs = 0; flash = 0; phase = ph; phT = 0; hits = 0; spirit = 0; spawnT = 0; lol = 0; shake = 0; seen = ph >= 2 ? {swap: 1, taunt: 1} : {};
  if (ph === 0) { stat = {time: 0, max: 0, close: 0, tricks: 0, hurt: 0}; mk('g', 300, 140); mk('g', AW + 30, 158) } if (ph >= 2) enterSato();
  clearInput(); camSnap(); book();
}
let uid = 0;
function mk(k, x, y) { const e = {k, id: uid++, x, y, dir: x > H.x ? -1 : 1, hp: k === 'G' ? 7 : 3, st: 'roam', t: 0, cd: rnd(0.3, 1.1), vx: 0, vy: 0, z: 0, vz: 0, ang: 0, face: 0, wind: null, run: rnd(0, 4), fl: 0, sp: k === 'G' ? 36 : 50}; foes.push(e); return e }
function enterSato() { sato = mk('s', AW + 26, 134); Object.assign(sato, {hp: 10, layer: 0, wary: null, st: 'lord', cd: 3.4, sp: 40}); ban = ['탐관오리 사또', '백성의 쌀을 빼앗은 놈이에요. 제 포졸 손에 망신시켜요!']; banT = 3.4; Snd.music('boss'); say(sato, '저놈을 매우 쳐라!', 2.4); Snd.sfx('order') }
const active = e => !['flee', 'brawl', 'gone'].includes(e.st), body = e => active(e) && e.z < 14;
const say = (e, s, t = 1.3) => { says = says.filter(q => q.e !== e); says.push({e, s, t}) };
const pop = (x, y, s, c = '#fff8ec', size = 12, life = 0.9) => pops.push({x, y, s, c, size, t: 0, life});
function part(x, y, n, o) { for (let i = 0; i < n && parts.length < 240; i++) { const a = o.a != null ? o.a + rnd(-1, 1) * (o.sp || 0.5) : rnd(0, 6.28), v = rnd(o.v0 || 20, o.v1 || 80); parts.push({x: x + rnd(-3, 3), y: y + rnd(-3, 3), vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.flat || 1), g: o.g || 0, t: 0, life: rnd(o.l0 || 0.25, o.l1 || 0.6), s: o.s || 2, c: o.c[i % o.c.length], k: o.k}) } }
const DUST = ['#fff8ec', '#e8dcc4', '#d6c29c'], STAR = ['#ffe58a', '#ffffff', '#ffb84a'];
const puff = (x, y) => fxs('puf', x, y, 6, 0.42, 42, 56), ring = (x, y, r, c) => parts.push({k: 'ring', x, y, r, c, t: 0, life: 0.3, vx: 0, vy: 0, g: 0});

// 적들이 전우치라고 믿는 사람
const decoy = () => foes.find(e => e.face > 0 && active(e));
const believed = () => decoy() || H;

// ───────── 몽둥이 들기와 내려치기
function lift(e, T, tgt, quick) { e.st = 'wind'; e.wind = {x: tgt.x, y: tgt.y, r: e.k === 'G' ? 30 : 17, T, T0: T, on: tgt}; e.dir = tgt.x < e.x ? -1 : 1; e.t = 0; if (!quick) Snd.sfx('lift') }
const inSpot = (w, o, k = 1) => { const a = (o.x - w.x) / (w.r * k), b = (o.y - w.y) / (w.r * 0.62 * k); return a * a + b * b < 1 };
function strike(e) {
  const w = e.wind, pow = e.k === 'G' ? 3 : 1; e.st = 'hit'; e.t = 0; e.wind = null; e.cd = rnd(1.1, 2.2); fxs('dust', w.x, w.y + 2, 4, 0.3, 28, 24); part(w.x, w.y, e.k === 'G' ? 14 : 5, {c: DUST, a: -1.57, sp: 1.4, v1: 60, g: 160, s: 3}); if (e.k === 'G') { shake = 5; Snd.sfx('thud') }
  let any = false; for (const o of foes) if (o !== e && body(o) && o.st !== 'bow' && inSpot(w, o)) { any = true; whack(o, e, pow) }
  if (!H.dead && H.disg <= 0 && H.inv <= 0 && !cine && inSpot(w, H, 0.92)) { any = true; hurtHero(e) }
  e.miss = !any && e.k !== 'G'; if (e.miss) { Snd.sfx('land'); e.t = -0.15; if (Math.random() < 0.3) say(e, '어디 갔지?', 0.8) }
}
function hurtHero(e) {
  if (H.inv > 0) return; H.hp = Math.max(phase < 2 ? 1 : 0, H.hp - 1); stat.hurt++; H.inv = 1.5; H.hurt = 0.42; H.vx = (H.x < e.x ? -1 : 1) * 120; seq = []; mark = null; hs = 0.1; shake = 6; flash = 0.15; Snd.sfx('hurt'); part(H.x, H.y - 14, 10, {c: ['#ff5f7d', '#ffc2cd', '#fff'], g: 200}); pop(H.x, H.y - 44, '아얏!', '#ffc2cd', 24);
  if (H.hp <= 0) { H.dead = true; endT = 0.01; Snd.music(null); Snd.sfx('lose') }
}
let how = null; // 지금 터지는 매가 어떤 도술 덕인지
function whack(o, by, pow) {
  const g = grade && time - grade.t < 0.9 ? grade.m : 1, n = pow * g; if (!combo || combo.o !== o || time - combo.t > 0.6) combo = {o, n: 0, t: time}; combo.n += pow; combo.t = time; stat.max = Math.max(stat.max, combo.n); hits += pow;
  const full = spirit >= FULL; spirit = Math.min(FULL, spirit + pow); if (!full && spirit >= FULL) { Snd.sfx('ready'); pop(H.x, H.y - 60, '기세가 찼다!', '#ffe07a', 12, 1.3); book() }
  hs = Math.max(hs, 0.045 + Math.min(0.05, combo.n * 0.008)); shake = Math.max(shake, 2.5 + combo.n * 0.7); Snd.sfx('whack', combo.n); lol = 1.2; o.fl = 0.09; parts.filter(q => q.n === 'star').length < 2 && fxs('star', o.x, o.y - 24, 3, 0.17, 36, 36, Math.random() < 0.5); part(o.x, o.y - 24, 7 + combo.n, {c: STAR, v0: 40, v1: 150 + combo.n * 10, g: 200, s: 3, k: 'star'});
  pop(o.x + rnd(-10, 10), o.y - 30 - rnd(0, 10), '퍽!', '#fff8ec', combo.n > 3 ? 24 : 12, 0.5); o.dir = by.x < o.x ? -1 : 1; if (o.wind) o.wind = null; const d = by.x < o.x ? 1 : -1;
  if (o.k === 's') { satoHit(o, n, by); return }
  o.hp -= n; o.st = 'hurt'; o.t = 0; o.vz = 110 + Math.min(120, combo.n * 24); o.vx = d * (30 + combo.n * 8); o.by = by; o.rot = 0;
  if (o.hp <= 0) { o.vz = 210; o.vx = d * 120; o.st = 'ko'; say(o, pick(['아이고!', '엄마야!', '나 살려!']), 0.9); toss(o, 2) }
  if (by.st === 'hit' && Math.random() < 0.6) say(by, pick(['어? 너였어?', '헉, 미안!', '전우치 아니야?']), 0.9);
}
function toss(o, n) { for (let i = 0; i < n; i++) props.push({k: 'coin', x: o.x, y: o.y, z: 16, vx: rnd(-60, 60), vy: rnd(-16, 16), vz: rnd(120, 200), t: 0}) }
function satoHit(o, n, by) {
  o.hp -= n; o.st = 'hurt'; o.t = 0; o.vz = 90; o.vx = (by.x < o.x ? 1 : -1) * 40; if (how) { o.wary = how; book() }
  if (o.hp <= 0) strip(o); else if (!o.sayT || time - o.sayT > 0.8) { o.sayT = time; say(o, pick(['이놈아, 나다!', '아야! 눈이 삐었느냐!', '나라니까!']), 1.1) }
}
function strip(o) { // 체면 한 겹이 벗겨짐
  o.layer++; hs = 0.2; shake = 9; flash = 0.18; Snd.sfx('tear'); Snd.sfx('laugh'); lol = 3; o.face = 0; H.disg = Math.min(H.disg, 0.4); o.vz = 190; part(o.x, o.y - 20, 26, {c: STAR, v1: 200, g: 180, s: 3, k: 'star'});
  if (o.layer === 1) { props.push({k: 'samo', x: o.x, y: o.y, z: 34, vx: rnd(-50, 50), vy: 0, vz: 230, t: 0, spin: 9}); pop(o.x, o.y - 62, '사모가 날아갔다!', '#ffe07a', 24, 1.5) } else if (o.layer === 2) { props.push({k: 'robe', x: o.x, y: o.y, z: 20, vx: 40, vy: 0, vz: 230, t: 0, spin: 5}); pop(o.x, o.y - 62, '관복이 벗겨졌다!', '#ffe07a', 24, 1.5) }
  if (o.layer >= 3) { win(); return } o.hp = 10; o.guard = 1.6; for (const e of foes) if (e !== o && active(e) && ['wind', 'roam', 'rush', 'hit'].includes(e.st)) { e.st = 'sorry'; e.t = 0; e.wind = null } say(o, ['', '내, 내 모자!', '어허, 보지 마라!'][o.layer], 1.8); if (phase === 2 && o.layer === 1) { phase = 3; phT = 0 } else if (o.layer === 2) { phase = 4; phT = 0 }
}
function win() { endT = 0.01; H.win = 1; Snd.music(null); Snd.sfx('jing'); Snd.sfx('laugh'); pop(sato.x, sato.y - 62, '망신이로다!', '#ffe07a', 24, 2); sato.st = 'run'; sato.layer = 2; sato.t = 0; let i = 0; for (const e of foes) if (e !== sato && e.st !== 'flee' && e.st !== 'ko') { e.st = 'chase'; e.t = -0.4 - 0.12 * i++; e.wind = null; e.z = 0 } say(foes.find(e => e.st === 'chase') || sato, '저놈이 전우치다!', 2.2); setTimeout(() => Snd.sfx('win'), 500) }

// ───────── 인 맺기
function targets(sp) { return foes.filter(e => active(e) && !['ko', 'hurt', 'enter'].includes(e.st) && e.face <= 0 && e.x > 4 && e.x < AW - 4 && !(e.k === 's' && (e.wary === sp || e.guard > 0))) }
function autoMark(sp) {
  let b = null, bs = -1e9; for (const e of targets(sp)) { const w = e.wind && inSpot(e.wind, H, 1.6); const v = (e.k === 's' ? 100 : e.k === 'G' ? (w ? 8 : 50) : w ? 0 : 40) - hyp(e.x - H.x, e.y - H.y) * 0.05; if (v > bs) { bs = v; b = e } } return b;
}
function moveMark(d) { const o = mark || H, v = {l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1]}[d]; let b = null, bs = 1e9; for (const e of targets(seq[0] === 'in' ? 'swap' : 'face')) { if (e === mark) continue; const x = e.x - o.x, y = (e.y - o.y) * 1.6, f = x * v[0] + y * v[1]; if (f < 6) continue; const s = f + Math.abs(x * v[1] + y * v[0]) * 1.8; if (s < bs) { bs = s; b = e } } if (b) { mark = b; Snd.sfx('land') } }
function tap(k) {
  if (H.dead || endT || cine || H.hurt > 0 || H.stun > 0) return;
  if (freeze) { if (k !== freeze.want[freeze.i]) { H.shk = 0.25; Snd.sfx('fizz'); return } freeze.i++ }
  if (k === 'taunt') { if (H.tcd <= 0 && !seq.length && H.disg <= 0) taunt(); return }
  if (H.disg > 0 && !seq.length && k !== 'o' && k !== 'in' && k !== 'sa') return;
  seq.push(k); seqT = 2.2; seqAge = 0; H.taunt = 0; Snd.sfx('seal', seq.length - 1); ghost.push({k, t: 0, i: seq.length}); ring(H.x, H.y - 14, 22, SEAL[k][2]); if (seq.length === 1) { Snd.slow(true); mark = k === 'in' ? autoMark('swap') : k === 'sa' ? autoMark('face') : null }
  const s = seq.join(), hit = Object.keys(SP).find(n => SP[n].q.join() === s);
  if (hit) cast(hit); else if (seq.length > 1 && !(s === 'o,sa' && spirit >= FULL)) fizz(s === 'o,sa' ? '아직 기세가 모자라요' : '손이 꼬였다!'); book();
}
function fizz(m) { seq = []; mark = null; H.stun = 0.22; Snd.slow(false); Snd.sfx('fizz'); pop(H.x, H.y - 44, m, '#dfe8ff'); part(H.x, H.y - 16, 6, {c: ['#8a86a8', '#c8c4dc'], s: 4, k: 'puff'}) }
function judge(list) { const T = list.length ? Math.min(...list.map(e => e.wind.T)) : 9; grade = T < 0.16 ? {m: 2, n: '간발의 차!', c: '#ff9d6a'} : T < 0.42 ? {m: 1.5, n: '절묘하다!', c: '#ffe07a'} : {m: 1, n: '', c: ''}; grade.t = time + (list.length ? T : 0); if (list.length && grade.n) { pop(H.x, H.y - 62, grade.n, grade.c, 24, 1.1); if (grade.m === 2) { stat.close++; hs = 0.14; Snd.sfx('cheer', 3) } } return T }
function cast(n) {
  const m = mark; seq = []; mark = null; Snd.slow(false); freeze = null; stat.tricks++; seen[n] = 1; H.pose = 0.34; if (hint && hint.id === n) hintT = Math.min(hintT, 0.4);
  if (n === 'big') { spirit = 0; cine = {t: 0, b: 0}; Snd.sfx('heaven'); H.inv = 4; for (const e of foes) { if (e.wind) { e.wind = null; e.st = 'roam' } } book(); return }
  if (n === 'bf') { how = 'bf'; Snd.sfx('puff'); Snd.sfx('flutter'); puff(H.x, H.y); H.inv = Math.max(H.inv, 0.5); let c = 0; grade = null; for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), r = rnd(20, 86); props.push({k: 'bf', x: H.x, y: H.y, tx: H.x + Math.cos(a) * r, ty: H.y + Math.sin(a) * r * 0.6, z: 14, t: rnd(0, 1), life: rnd(1.8, 3.1)}) } for (const e of foes) if (active(e) && e.k !== 's' && !['ko', 'hurt'].includes(e.st) && hyp(e.x - H.x, (e.y - H.y) * 1.6) < 88) { e.st = 'blind'; e.bl = 3; e.t = rnd(0, 0.3); e.wind = null; c++ } pop(H.x, H.y - 50, c ? '앞이 안 보인다!' : '너무 멀어요', '#e4e8ff', 12, 1.1); return }
  if (!m || !active(m)) { puff(H.x, H.y); return }
  how = n; Snd.sfx('puff');
  if (n === 'swap') { const L = foes.filter(e => e.wind && e !== m && inSpot(e.wind, H, 1.5)); judge(L); puff(H.x, H.y); puff(m.x, m.y); const x = H.x, y = H.y; H.x = m.x; H.y = m.y; m.x = x; m.y = y; if (m.wind) m.wind = null; m.st = 'swapped'; m.t = 0; say(m, m.k === 's' ? '엥? 여기가 어디냐?' : '어라?', 0.8); H.inv = Math.max(H.inv, 0.45); L.sort((a, b) => a.wind.T - b.wind.T).forEach((e, i) => { e.wind.x = x; e.wind.y = y; e.wind.T = Math.min(e.wind.T, 0.17) + i * 0.075; e.wind.r = Math.max(e.wind.r, 20) }); if (!L.length) pop(H.x, H.y - 46, '몽둥이가 없네', '#dfe8ff'); if (L.length > 2) zoomTo(x, y, 1.22, 0.7) }
  if (n === 'face') { const L = foes.filter(e => e.wind && e !== m); judge(L.filter(e => inSpot(e.wind, H, 1.5))); puff(H.x, H.y); puff(m.x, m.y); m.face = 4.4; m.wind = null; if (m.st !== 'lord') m.st = 'panic'; m.t = 0; H.disg = 4.4; say(m, m.k === 's' ? '이놈들아, 나다!' : '나 전우치 아니야!', 1.6); L.forEach((e, i) => { const near = hyp(e.x - m.x, e.y - m.y) < 60; if (near) { e.wind.x = m.x; e.wind.y = m.y; e.wind.T = 0.3 + i * 0.08; e.dir = m.x < e.x ? -1 : 1 } else { e.wind = null; e.st = 'roam'; e.cd = 0 } }); for (const e of foes) if (e.st === 'roam') { e.cd = rnd(0, 0.15); if (Math.random() < 0.4) say(e, '저기 있다!', 0.8) } }
}
function taunt() { H.taunt = 0.55; H.tcd = 2.2; seen.taunt = 1; Snd.sfx('tease'); say(H, pick(['메롱!', '나 잡아 봐라!', '그것도 매라고?', '간지럽다!']), 1.1); lol = Math.max(lol, 0.8); group(1.75); if (hint && hint.id === 'taunt') hintT = Math.min(hintT, 0.5) }
function group(T) { let i = 0; for (const e of foes) if (e.k !== 's' && ['roam', 'rush'].includes(e.st) && hyp(e.x - believed().x, e.y - believed().y) < 230) { e.st = 'rush'; e.t = 0; e.sync = time + T + i++ * 0.05; if (Math.random() < 0.35) say(e, pick(['이놈이!', '거기 서라!', '잡아라!']), 0.8) } }

// ───────── 적의 움직임
function go(e, x, y, sp, dt) { const dx = x - e.x, dy = y - e.y, d = hyp(dx, dy); if (d < 2) { e.mv = 0; return true } const s = Math.min(d, sp * dt); e.x += dx / d * s; e.y += dy / d * s * 0.9; e.run += sp * dt / 8; e.mv = 1; return d < 6 }
function slot(e, t) { const L = foes.filter(q => q.k !== 's' && active(q)), n = Math.max(3, L.length), i = L.indexOf(e); let a = i / n * 6.283 + 0.35; const R = e.k === 'G' ? 38 : 31; return [clamp(t.x + Math.cos(a) * R, 8, AW - 8), clamp(t.y + Math.sin(a) * R * 0.55, Y0 - 2, Y1 + 4)] }
function phys(e, dt) { e.vz -= 520 * dt; e.z += e.vz * dt; e.x += e.vx * dt; if (e.z <= 0) { e.z = 0; e.vz = 0; e.vx *= 0.2; return true } return false }
function stepFoe(e, dt) {
  e.t += dt; e.fl -= dt; e.cd -= dt; e.face -= dt; if (e.guard > 0) e.guard -= dt; e.mv = 0; const T = believed(), all = !!decoy();
  switch (e.st) {
    case 'roam': { const [x, y] = slot(e, T); const c = go(e, x, y, e.sp * (all ? 1.9 : 1), dt); e.dir = T.x < e.x ? -1 : 1; const w = foes.filter(q => q.wind).length, max = all ? 9 : phase === 0 ? 1 : phase === 1 ? 2 : 4; if (T !== e && !H.dead && !endT && e.cd <= 0 && w < max && (c || hyp(T.x - e.x, (T.y - e.y) * 1.7) < 42)) lift(e, all ? 0.55 : e.k === 'G' ? 1.7 : [1.4, 1.3, 1.25, 1.12, 1][phase], T); break }
    case 'rush': { const [x, y] = slot(e, T), left = e.sync - time; const c = go(e, x, y, 165, dt); e.dir = T.x < e.x ? -1 : 1; if (left < 1.15 && (c || hyp(T.x - e.x, (T.y - e.y) * 1.7) < 46)) lift(e, Math.max(0.35, left), T); else if (left < 0.3) { e.st = 'roam'; e.cd = 0.4 } break }
    case 'wind': e.wind.T -= dt; if (e.wind.T <= 0) strike(e); break;
    case 'hit': if (e.t > 0.42) { e.st = 'roam'; if (sato && combo && combo.o === sato && time - combo.t < 0.9 && !e.bl) { e.st = 'sorry'; e.t = 0 } if (e.bl > 0) e.st = 'blind' } break;
    case 'sorry': if (e.t < 0.05) say(e, pick(['나리! 죽을죄를!', '나리인 줄 몰랐습니다!', '아이고, 나리!']), 1.1); if (e.t > 1.25) { e.st = 'roam'; e.cd = rnd(0.2, 1) } break;
    case 'swapped': if (e.t > 0.9) { e.st = e.k === 's' ? 'lord' : 'roam'; e.cd = Math.max(e.cd, 0.4) } break;
    case 'panic': e.x += Math.sin(e.t * 14) * 26 * dt; if (e.face <= 0) { e.st = 'roam'; e.cd = 0.5 } break;
    case 'hurt': if (phys(e, dt) && e.t > 0.35) { e.vx = 0; if (e.k === 's') { e.st = 'lord'; e.cd = Math.max(e.cd, 1) } else if (e.face > 0) e.st = 'panic'; else if (e.bl > 0) e.st = 'blind'; else { const b = e.by; if (b && active(b) && b.k !== 's' && !b.wind && ['roam', 'hit', 'rush'].includes(b.st) && hyp(b.x - e.x, b.y - e.y) < 70) { const x = (e.x + b.x) / 2, y = (e.y + b.y) / 2; say(e, '너 왜 때려!', 0.9); for (const q of [e, b]) { q.st = 'brawl'; q.t = 0; q.x = x; q.y = y; q.wind = null } e.lead = 1; b.lead = 0 } else { e.st = 'dizzy'; e.t = 0 } } } break;
    case 'dizzy': if (e.t > 0.8) { e.st = 'roam'; e.cd = 0.4 } break;
    case 'brawl': if (e.lead && Math.random() < dt * 9) { Snd.sfx('land'); part(e.x + rnd(-10, 10), e.y - 14, 2, {c: STAR, v1: 90, k: 'star', s: 3}); } if (e.t > 1.7) { e.hp--; e.x += e.lead ? -14 : 14; e.lead = 0; if (e.hp <= 0) { e.st = 'ko'; e.vz = 150; e.vx = e.x < AW / 2 ? -80 : 80 } else { e.st = 'dizzy'; e.t = 0 } } break;
    case 'blind': e.bl -= dt; e.x = clamp(e.x + Math.sin(e.t * 3 + e.id) * 26 * dt, 8, AW - 8); e.y = clamp(e.y + Math.cos(e.t * 2.3 + e.id * 2) * 14 * dt, Y0, Y1); e.mv = 1; e.run += dt * 5; if (e.bl <= 0) { e.st = 'dizzy'; e.t = 0; break } if (e.t > 0.55) { e.t = rnd(-0.2, 0.1); let b = null, bd = 58; for (const o of foes) if (o !== e && body(o) && o.st !== 'ko') { const d = hyp(o.x - e.x, (o.y - e.y) * 1.5); if (d < bd) { bd = d; b = o } } if (b) lift(e, 0.24, b, true) } break;
    case 'ko': if (phys(e, dt)) { e.st = 'flee'; e.t = 0; e.dir = e.x < AW / 2 ? -1 : 1 } break;
    case 'flee': e.x += e.dir * 120 * dt; e.run += 14 * dt; e.mv = 1; if (e.x < -30 || e.x > AW + 30) e.st = 'gone'; break;
    case 'lord': lord(e, dt); break;
    case 'shout': if (e.t > 0.9) { e.st = 'lord'; e.cd = 5.2 - e.layer * 0.7 } break;
    case 'run': { const s = 130; e.dir = 1; if (e.t > 0.9) { phys(e, dt); e.z = Math.abs(Math.sin(e.t * 14)) * 3; e.x += s * dt; e.run += s * dt / 7; e.mv = 1 } else phys(e, dt); break }
    case 'chase': if (e.t > 0.9) { e.x += 138 * dt; e.y = lerp(e.y, sato.y + Math.sin(e.id) * 10, dt * 2); e.dir = 1; e.run += 18 * dt; e.mv = 1 } break;
  }
}
function lord(e, dt) {
  if (e.face > 0) { e.x = clamp(e.x + Math.sin(e.t * 2.2) * 34 * dt, 20, AW - 20); e.mv = 1; e.run += dt * 6; return }
  const T = H, d = hyp(T.x - e.x, T.y - e.y), side = T.x < AW / 2 ? 1 : -1; let tx = side > 0 ? AW - 46 : 46; if (Math.abs(T.x - AW / 2) < 40) tx = e.x < AW / 2 ? 46 : AW - 46;
  e.dir = T.x < e.x ? -1 : 1; if (d < 46) { const a = e.x < T.x ? -1 : 1; e.x = clamp(e.x + a * 58 * dt, 18, AW - 18); e.y = clamp(e.y + (e.y < T.y ? -1 : 1) * 24 * dt, Y0, Y1); e.mv = 1; e.run += dt * 8 } else if (Math.abs(tx - e.x) > 8) go(e, tx, 134 + Math.sin(time * 0.5) * 16, 34, dt), e.dir = T.x < e.x ? -1 : 1;
  if (e.cd <= 0 && !endT && !H.dead) { e.st = 'shout'; e.t = 0; say(e, pick(['쳐라!', '매우 쳐라!', '당장 잡아라!']), 1.1); Snd.sfx('order'); group(1.95) }
}

// ───────── 판 흐름
function tell(id, a, b, t = 7) { if (hint && hint.id === id) return; hint = {id, a, b}; hintT = t; book() }
function flow(dt) {
  phT += dt; const alive = foes.filter(e => active(e) && e.k !== 's' && e.st !== 'ko'); if (endT || H.dead) return;
  if (phase === 0) { const e = foes.find(q => q.wind && inSpot(q.wind, H) && q.wind.T < 0.5); if (e && !seen.swap && !freeze && !seq.length) { freeze = {want: ['in', 'sa'], i: 0}; tell('swap', '몽둥이다! 인을 맺어요', ['in', 'sa'], 99) } if (hits > 0) { phase = 1; phT = 0; hint = null } }
  if (phase === 1) { if (phT > 1.2 && !seen.taunt) tell('taunt', '약 올려서 한꺼번에 몰리게 해요', touchUI ? '약 올리기' : '스페이스', 12); else if (phT > 3 && seen.taunt && hits < 7) tell('hold', '빨간 자리에 버티고 서 있다가', '몽둥이가 겹치면 바꿔치기!', 9); if (hits >= 7 && phT > 2) { phase = 2; phT = 0; checkpoint = 2; hint = null; enterSato() } }
  if (phase >= 2 && banT <= 0) { if (sato.wary === 'swap' && !seen.face) tell('face', '사또는 한번 속은 도술엔 또 안 속아요', ['sa', 'o'], 9); else if (spirit >= FULL && !seen.big) tell('big', '기세가 가득! 세 번 맺어요', ['o', 'sa', 'in'], 8); else if (seen.face && !seen.bf && alive.filter(e => hyp(e.x - H.x, e.y - H.y) < 70).length >= 3) tell('bf', '둘러싸이면 밥알 나비로 눈을 가려요', ['o', 'in'], 7) }
  const want = [2, 4, 5, 5, 6][phase]; spawnT -= dt; if (alive.length < want && spawnT <= 0) { spawnT = 0.8; const l = Math.random() < 0.5; if (phase >= 3 && !foes.some(e => e.k === 'G' && active(e))) { const g = mk('G', l ? -34 : AW + 34, rnd(130, 160)); say(g, '비켜라, 내가 친다!', 1.6) } else { const g = mk('g', l ? -24 : AW + 24, rnd(Y0 + 6, Y1 - 6)); if (Math.random() < 0.4) say(g, '나리를 지켜라!', 1) } }
}
function stepHero(dt) {
  const h = H; h.t += dt; h.inv -= dt; h.hurt -= dt; h.disg -= dt; h.taunt -= dt; h.tcd -= dt; h.stun -= dt; h.pose -= dt; h.mv = 0;
  if (h.hurt > 0) { h.x = clamp(h.x + h.vx * dt, 10, AW - 10); h.vx *= Math.exp(-6 * dt); return } if (h.dead || h.win || seq.length || h.taunt > 0 || h.stun > 0 || cine) return;
  let x = K.r - K.l + joy.x, y = K.d - K.u + joy.y; const d = hyp(x, y); if (d > 0.05) { const m = Math.min(1, d); x = x / d * m; y = y / d * m; h.x = clamp(h.x + x * 104 * dt, 10, AW - 10); h.y = clamp(h.y + y * 74 * dt, Y0, Y1); if (Math.abs(x) > 0.1) h.dir = x < 0 ? -1 : 1; h.run += 11 * dt * m; h.mv = 1 }
}
let zm = null; const zoomTo = (x, y, z, t) => { zm = {x, y, z, t} };
function stepCine(dt) { // 천상 선관: 절하다가 제 이마를 찧는다
  const c = cine; c.t += dt; if (c.t > 1.0 && !c.say) { c.say = 1; for (const e of foes) if (active(e)) { e.st = 'bow'; e.t = 0; e.z = 0; e.face = 0; e.bl = 0 } Snd.sfx('jing') }
  const B = [1.75, 2.3, 2.85]; if (c.b < 3 && c.t > B[c.b]) { c.b++; shake = 8 + c.b * 2; hs = 0.07; lol = 2; Snd.sfx('thud'); Snd.sfx('whack', c.b * 3); for (const e of foes) if (e.st === 'bow') { e.fl = 0.05; part(e.x + e.dir * 8, e.y, 6, {c: STAR, k: 'star', v1: 110, g: 200, a: -1.57, sp: 1.2, s: 3})} pop(camX + VW / 2, 176, ['', '쿵!', '쿵! 쿵!', '쿵! 쿵! 쿵!'][c.b], '#ffe07a', 24, 0.5) }
  if (c.t > 3.5) { cine = null; book(); H.pose = 0; H.inv = 1; puff(H.x, H.y); for (const e of [...foes]) if (e.st === 'bow') { if (e.k === 's') { how = null; e.hp = 0; e.st = 'hurt'; e.t = 0; strip(e) } else { e.hp -= 3; e.t = 0; if (e.hp <= 0) { e.st = 'ko'; e.vz = 150; e.vx = e.x < AW / 2 ? -90 : 90; say(e, '하늘이시여!', 1) } else e.st = 'dizzy' } } }
}
function step(real) { // real: 진짜 시간
  if (hs > 0) { hs -= real; return }
  for (const k of tapQ.splice(0)) tap(k); if (seq.length && (seq[0] === 'in' || seq[0] === 'sa')) for (const d of dirQ) moveMark(d); dirQ = [];
  if (seq.length && !freeze) { seqT -= real; if (seqT <= 0) fizz('손이 풀렸다') } if (seq.length) seqAge += real; if (H.shk > 0) H.shk -= real;
  const want = freeze ? 0 : seq.length ? 0.16 : 1; ts = lerp(ts, want, 1 - Math.exp(-(want < ts ? 34 : 20) * real)); if (freeze && ts < 0.02) ts = 0; const dt = real * ts;
  time += dt; shake = Math.max(0, shake - 22 * real); flash -= real; lol -= dt; banT -= real; hintT -= freeze ? 0 : real; if (hint && hintT <= 0) { hint = null; book() }
  if (!H.dead && !endT) stat.time += real; for (const g of ghost) g.t += real; ghost = ghost.filter(g => g.t < 0.7 || seq.length >= g.i);
  if (cine) stepCine(real); stepHero(dt); if (!cine) { for (const e of foes) stepFoe(e, dt); flow(dt) } foes = foes.filter(e => e.st !== 'gone');
  for (let i = 0; i < foes.length; i++) for (let j = i + 1; j < foes.length; j++) { const a = foes[i], b = foes[j]; if (a.st !== 'roam' || b.st !== 'roam') continue; const dx = b.x - a.x, dy = (b.y - a.y) * 1.6, d = hyp(dx, dy) || 1; if (d < 18) { const p = (18 - d) * 3 * dt; a.x -= dx / d * p; b.x += dx / d * p; a.y -= dy / d * p * 0.5; b.y += dy / d * p * 0.5 } }
  for (const e of foes) if (!['flee', 'ko', 'run', 'chase'].includes(e.st)) e.y = clamp(e.y, Y0 - 2, Y1 + 4);
  for (const q of parts) { q.t += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.k === 'puff') { q.vx *= Math.exp(-4 * dt); q.vy *= Math.exp(-4 * dt) } } parts = parts.filter(q => q.t < q.life);
  for (const q of pops) q.t += real; pops = pops.filter(q => q.t < q.life); for (const q of says) q.t -= dt; says = says.filter(q => q.t > 0);
  for (const q of props) { q.t += dt; if (q.k === 'bf') { const k = 1 - Math.exp(-5 * dt); q.x = lerp(q.x, q.tx, k) + Math.sin(q.t * 7 + q.life * 9) * 14 * dt; q.y = lerp(q.y, q.ty, k); q.z = 16 + Math.sin(q.t * 6 + q.life * 5) * 9; continue } q.vz -= 520 * dt; q.z += q.vz * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.z < 0) { q.z = 0; q.vz *= -0.4; q.vx *= 0.6; q.vy *= 0.5; if (Math.abs(q.vz) < 30) { q.vz = 0; q.vx = q.vy = 0; q.rest = 1 } } } props = props.filter(q => q.t < (q.life || (q.k === 'coin' ? 2.5 : 5)));
  if (combo && time - combo.t > 0.32 && !combo.done) { combo.done = 1; const n = combo.n; if (n >= 3) { pop(combo.o.x, combo.o.y - 58, `제 매 ×${n}!`, '#ffe07a', 24, 1.2); Snd.sfx('cheer', Math.min(4, n - 3)); Snd.sfx('laugh'); lol = 2 + n * 0.2 } }
  if (endT) { endT += real; if (H.dead && endT > 1.7 && state === 'play') { state = 'lose'; show('ovLose'); $('loseTip').textContent = checkpoint ? '빨간 자리에 섰다가 매가 떨어지기 직전에 인을 맺어요. 급하면 그냥 걸어서 비켜도 돼요.' : '몽둥이를 번쩍 들면 寅 → 巳로 바꿔치기해요.' } if (!H.dead && endT > 3.6 && state === 'play') showWin() }
  camera(real);
}
function camTarget() { const f = sato && !endT ? clamp((sato.x - H.x) * 0.3, -VW * 0.2, VW * 0.2) : 0; let x = H.x + f - VW / 2; x = VW >= AW + 60 ? AW / 2 - VW / 2 : clamp(x, -30, AW + 30 - VW); return [x, Y1 + (touchUI && !port ? 54 : port ? 58 : 34) - VH] }
const spotX = (s, ox) => { const x = s.x + ox; return x + s.r + 8 > VW - 30 - (zoom - 1) * VW * 0.5 ? x - s.r - 8 : x + s.r + 8 };
let port = false, zx = 0, zy = 0;
function camSnap() { [camX, camY] = camTarget(); zoom = 1 }
function camera(dt) { const [x, y] = camTarget(); camX = lerp(camX, x, 1 - Math.exp(-4 * dt)); camY = y; let z = 1; if (zm) { zm.t -= dt; z = zm.z; zx = zm.x; zy = zm.y; if (zm.t <= 0) zm = null } else if (seq.length || freeze) { z = 1.14; zx = H.x; zy = H.y } zoom = lerp(zoom, z, 1 - Math.exp(-(z > zoom ? 12 : 7) * dt)); if (Math.abs(zoom - 1) < 0.004 && z === 1) zoom = 1 }

// ───────── 배경
let bg; const BX = 240, BH = 330, BY = 220; // bg 안에서 세계 (0,0)의 자리
const CROWD = []; 
function buildBg() {
  bg = document.createElement('canvas'); bg.width = AW + BX * 2; bg.height = BH + 40; const g = bg.getContext('2d'); g.imageSmoothingEnabled = false; const W = bg.width, wy = BY + 98;
  ['#b9cdf4', '#c9d9f7', '#dbe5f8', '#ecebf2', '#f8ecdf'].forEach((c, i, a) => { g.fillStyle = c; g.fillRect(0, i * (wy / a.length), W, wy) });
  for (let x = -60; x < W; x += 480) spr('far_d', x, wy - 118, 0, 0, {g}); for (let x = -200; x < W; x += 560) spr('mid_d', x, wy - 96, 0, 0, {g});
  const pine = x => spr('pine0', x, wy + 2, 40, 103, {g}); [40, 150, 700, 800].forEach(pine);
  // 담
  const wall = (a, b) => { g.fillStyle = INK; g.fillRect(a, wy - 34, b - a, 36); g.fillStyle = '#f1e2c6'; g.fillRect(a, wy - 26, b - a, 26); g.fillStyle = '#d9c3a0'; g.fillRect(a, wy - 6, b - a, 6); for (let x = a + 4; x < b - 8; x += 18) for (let r = 0; r < 2; r++) { g.fillStyle = r ? '#c9b290' : '#cfc3d0'; g.fillRect(x + (r ? 9 : 0), wy - 20 + r * 9, 9, 5) } g.fillStyle = '#5b5a78'; g.fillRect(a, wy - 33, b - a, 7); g.fillStyle = '#8b8cae'; g.fillRect(a, wy - 33, b - a, 2); g.fillStyle = '#46455f'; for (let x = a; x < b; x += 7) g.fillRect(x, wy - 31, 2, 5) };
  CROWD.length = 0; const hx = BX + AW / 2 - 110;
  for (let x = 6, i = 0; x < W; x += 23, i++) if (x < hx - 12 || x > hx + 224) CROWD.push({x: x - BX, y: 98 - 33, v: (i * 5 + 2) % 6, p: i * 1.7});
  bg.walls = () => { wall(0, hx + 6); wall(hx + 214, W) }; bg.hx = hx;
  // 마당
  g.fillStyle = '#ecd3a2'; g.fillRect(0, wy, W, bg.height - wy); g.fillStyle = '#d8b983'; g.fillRect(0, wy, W, 4); g.fillStyle = '#e2c592'; g.fillRect(0, wy + 4, W, 5);
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 420; i++) { g.fillStyle = r() < 0.5 ? '#dfc08c' : '#f6e2b8'; g.fillRect(r() * W | 0, wy + 12 + r() * (bg.height - wy - 12) | 0, 1 + (r() * 4 | 0), 1) }
  // 멍석
  const ell = (a, b, c) => { g.fillStyle = c; for (let y = -b; y <= b; y++) { const w = Math.round(a * Math.sqrt(1 - y * y / b / b)); g.fillRect(BX + AW / 2 - w, BY + 146 + y, w * 2, 1) } }; ell(150, 40, '#c9a266'); ell(147, 38, '#e6c684'); ell(120, 30, '#d9b571'); ell(118, 29, '#e6c684'); for (let y = -34; y < 36; y += 5) { const w = Math.round(147 * Math.sqrt(1 - y * y / 1444)); g.fillStyle = 'rgba(160,116,60,.16)'; g.fillRect(BX + AW / 2 - w + 4, BY + 146 + y, w * 2 - 8, 1) }
  // 담은 구경꾼 앞에 와야 해서 따로
  const f = bg.front = document.createElement('canvas'); f.width = W; f.height = 160; const fg = f.getContext('2d'); fg.imageSmoothingEnabled = false; fg.translate(0, -(wy - 140)); const sv = g; { const G2 = fg; const w2 = (a, b) => { G2.fillStyle = INK; G2.fillRect(a, wy - 34, b - a, 36); G2.fillStyle = '#f1e2c6'; G2.fillRect(a, wy - 26, b - a, 27); G2.fillStyle = '#d9c3a0'; G2.fillRect(a, wy - 6, b - a, 7); for (let x = a + 4; x < b - 8; x += 18) for (let q = 0; q < 2; q++) { G2.fillStyle = q ? '#c9b290' : '#cfc3d0'; G2.fillRect(x + (q ? 9 : 0), wy - 20 + q * 9, 9, 5) } G2.fillStyle = '#5b5a78'; G2.fillRect(a, wy - 33, b - a, 7); G2.fillStyle = '#8b8cae'; G2.fillRect(a, wy - 33, b - a, 2); G2.fillStyle = '#46455f'; for (let x = a; x < b; x += 7) G2.fillRect(x, wy - 31, 2, 5) }; w2(0, hx + 6); w2(hx + 214, W); spr('hall', hx, wy + 6, 0, 139, {g: G2}); for (const x of [hx - 14, hx + 210]) for (let i = 0; i < 3; i++) spr('sack', x + i * 9 - (i === 2 ? 14 : 0), wy + 8 - (i === 2 ? 9 : 0), 0, 18, {g: G2}) }
}

// ───────── 화면
function render() {
  const g = cx, z = zoom; g.setTransform(S, 0, 0, S, 0, 0); g.imageSmoothingEnabled = false; const c0 = camX, c1 = camY; if (shake > 0) { camX += rnd(-1, 1) * shake * 0.5; camY += rnd(-1, 1) * shake * 0.5 }
  g.save(); if (z !== 1) { const px = clamp(zx - camX, VW * 0.3, VW * 0.7), py = clamp(zy - camY - 14, VH * 0.35, VH * 0.8); g.translate(px, py); g.scale(z, z); g.translate(-px, -py) }
  const ox = -camX, oy = -camY; g.fillStyle = '#b9cdf4'; g.fillRect(-20, -20, VW + 40, VH + 40); g.drawImage(bg, snap(ox - BX), snap(oy - BY)); if (oy + BH + 40 - BY < VH + 10) { g.fillStyle = '#ecd3a2'; g.fillRect(-20, oy + BH + 38 - BY, VW + 40, VH) }
  const lx = lol > 0; for (const p of CROWD) { const x = p.x + ox; if (x < -24 || x > VW + 24) continue; const b = lx ? Math.abs(Math.sin(time * 11 + p.p)) * 5 : Math.sin(time * 1.6 + p.p) > 0.5 ? 1 : 0; spr('v' + p.v + (lx ? 1 : 0), x, p.y + oy - b, 17, 36) } g.drawImage(bg.front, snap(ox - BX), snap(oy + 98 - 140));
  // 맞을 자리: 겹친 몽둥이 수
  const spots = []; for (const e of foes) if (e.wind && !e.bl) { const w = e.wind; let s = spots.find(q => hyp(q.x - w.x, q.y - w.y) < 12); if (!s) spots.push(s = {x: w.x, y: w.y, n: 0, T: 9, r: 0}); s.n += e.k === 'G' ? 3 : 1; s.T = Math.min(s.T, w.T); s.r = Math.max(s.r, w.r) }
  const el = (x, y, a, c, w, al) => { g.globalAlpha = al; g.beginPath(); g.ellipse(x + ox, y + oy, a, a * 0.62, 0, 0, 6.283); if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke() } else { g.fillStyle = c; g.fill() } g.globalAlpha = 1 };
  for (const s of spots) { const hot = s.T < 0.42; el(s.x, s.y, s.r, hot ? '#ff3f4f' : '#ff7a5a', 0, hot ? 0.55 : 0.34); el(s.x, s.y, s.r, '#c8283f', 1.6, 0.9); el(s.x, s.y, s.r * (1 + Math.min(1.3, s.T) * 1.5), s.T < 0.16 ? '#ffd23a' : hot ? '#ffffff' : '#ff5a5a', hot ? 2 : 1.2, 0.8) }
  if (seq[0] === 'o' && !freeze) el(H.x, H.y, 88, '#8a9af0', 1.6, 0.8);
  const all = [...foes, H, ...props]; all.sort((a, b) => a.y - b.y); for (const e of all) if (e === H || e.k in {g: 1, G: 1, s: 1}) { const zz = e.z || 0; el(e.x, e.y, (e.k === 'G' ? 18 : 13) * (1 - Math.min(0.5, zz / 90)), '#5a3a2a', 0, 0.28) }
  for (const e of all) e === H ? drawHero(ox, oy) : e.k in {g: 1, G: 1, s: 1} ? drawFoe(e, ox, oy) : drawProp(e, ox, oy);
  // 앞에 선 사람에게 가리면 전우치를 비쳐 보이게
  if (!cine && !seq.length && !freeze && H.disg <= 0 && !H.dead && foes.some(e => active(e) && e.y > H.y && e.y - H.y < 34 && Math.abs(e.x - H.x) < 22)) { g.globalAlpha = 0.5; drawHero(ox, oy); g.globalAlpha = 1 }
  for (const q of parts) { const X = q.x + ox, Y = q.y + oy, k = q.t / q.life; if (q.k === 'ring') { g.strokeStyle = q.c; g.globalAlpha = 1 - k; g.lineWidth = 3 * (1 - k) + 0.5; g.beginPath(); g.arc(X, Y, q.r * (0.3 + 0.7 * Math.sqrt(k)), 0, 6.283); g.stroke(); g.globalAlpha = 1 } else if (q.k === 'spr') spr(q.n + Math.min(q.cnt - 1, Math.floor(k * q.cnt)), X, Y, q.ax, q.ay, {flip: q.flip}); else if (q.k === 'puff') { g.fillStyle = q.c; g.globalAlpha = 1 - k * k; g.beginPath(); g.arc(X, Y, q.s * (0.7 + k * 0.7), 0, 6.283); g.fill(); g.globalAlpha = 1 } else if (q.k === 'star') { const z = q.s * (1 - k * 0.7); g.fillStyle = q.c; g.fillRect(X - z, Y - 0.6, z * 2, 1.2); g.fillRect(X - 0.6, Y - z, 1.2, z * 2); g.fillRect(X - z / 2, Y - z / 2, z, z) } else { const z = Math.max(1, Math.round(q.s * (1 - k * 0.6))); g.fillStyle = q.c; g.fillRect(snap(X - z / 2), snap(Y - z / 2), z, z) } }
  for (const s of spots) if (s.n > 1) txt('×' + s.n, spotX(s, ox), s.y + oy + 5, s.n >= 4 ? '#ffe07a' : '#fff8ec', {size: s.n >= 4 ? 24 : 12});
  if (cine) drawCine(ox, oy);
  if (seq.length || freeze) { const a = freeze ? 0.36 : clamp(seqAge * 5, 0, 0.42); g.fillStyle = '#20163a'; g.globalAlpha = a; g.fillRect(-40, -40, VW + 80, VH + 80); g.globalAlpha = 1; drawHero(ox, oy); for (const e of foes) if (e.wind || e === mark) drawFoe(e, ox, oy); for (const s of spots) { el(s.x, s.y, s.r * (1 + Math.min(1.3, s.T) * 1.5), s.T < 0.16 ? '#ffd23a' : '#ffffff', s.T < 0.16 ? 3 : 1.6, 1); if (s.n > 1) txt('×' + s.n, spotX(s, ox), s.y + oy + 5, '#ffe07a', {size: 24}) } if (mark) drawMark(ox, oy) }
  for (const q of ghost) { const [h, k, c] = SEAL[q.k], on = seq.length >= q.i, al = on ? 1 : clamp(1 - q.t / 0.7, 0, 1), s = q.t < 0.1 ? 1.4 - q.t * 4 : 1, X = clamp(H.x + ox + (q.i - 1.5) * 27, 16, VW - 16), Y = H.y + oy - 60 - UP; g.save(); g.globalAlpha = al; g.translate(X, Y); g.scale(s, s); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 13.5, 0, 6.283); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 12, 0, 6.283); g.fill(); g.restore(); spr(q.k, X, Y, 13, 13, {alpha: al}); txt(h, X, Y - 15, '#fff8ec', {size: 12, alpha: al}) }
  if (!seq.length && !freeze) for (const q of says.slice(-3)) bubble(q, ox, oy);
  for (const q of pops) { const k = q.t / q.life, s = q.t < 0.09 ? 1.7 - q.t * 7.7 : 1, w = q.s.length * q.size * 0.5; g.save(); g.translate(clamp(q.x + ox, w + 4, VW - w - 4), Math.max(20, q.y - (q.y > 170 ? 0 : UP) + oy - Math.min(1, q.t * 5) * 10 - q.t * 6)); g.scale(s, s); txt(q.s, 0, 0, q.c, {size: q.size, alpha: clamp((1 - k) * 4, 0, 1)}); g.restore() }
  g.restore(); camX = c0; camY = c1; if (flash > 0) { g.fillStyle = '#fff8ec'; g.globalAlpha = clamp(flash * 3, 0, 0.5); g.fillRect(0, 0, VW, VH); g.globalAlpha = 1 }
  if (state !== 'title' && !cine) hud();
}
function drawHero(ox, oy) {
  const h = H, X = h.x + ox + (h.shk > 0 ? Math.sin(h.shk * 80) * 2 : 0), Y = h.y + oy, f = h.dir < 0; if (cine && cine.t < 3.5) return; if (h.inv > 0 && h.hurt <= 0 && h.inv < 1.1 && !h.dead && h.disg <= 0 && Math.floor(time * 16) % 2) return;
  if (h.disg > 0 && !seq.length) { const n = h.mv ? 'g_run' + fr(h.run * 1.33, 8) : 'g_idle' + fr(time * 5, 4); if (h.disg < 0.8 && Math.floor(time * 14) % 2) spr('idle0', X, Y, ...AN.h, {flip: f}); else spr(n, X, Y, ...AN.g, {flip: f}); g_tag(X, Y - 46 - UP); return }
  const bl = h.t % 3.1; let n; if (h.dead) n = 'sad' + fr(time * 2.5, 2); else if (h.hurt > 0) n = h.hurt > 0.2 ? 'hurt0' : 'hurt1'; else if (h.win && endT > 0.8) n = 'happy' + fr(time * 9, 4); else if (seq.length) n = 'seal1' + (seqAge < 0.05 && seq.length < 2 ? 0 : 1 + fr(performance.now() / 110, 2)); else if (h.pose > 0) n = 'seal2' + (h.pose > 0.29 ? 0 : h.pose > 0.16 ? 1 : 2); else if (h.taunt > 0) n = 'taunt' + fr(h.t * 12, 4); else if (h.mv) n = 'run' + fr(h.run * 1.33, 8); else n = bl > 2.98 && bl < 3.06 ? 'blink' : bl > 2.94 ? 'half' : 'idle' + fr(h.t * 6, 6);
  if (seq.length) glow(X, Y - 22, 44, 'rgba(255,236,160,1)', 0.7); spr(n, X, Y, ...AN.h, {flip: f});
}
function g_tag(x, y) { txt('나', x, y + Math.sin(time * 6) * 1.5, '#7fd0ff') }
function drawFoe(e, ox, oy) {
  const X = e.x + ox + (e.st === 'wind' && e.wind && e.wind.T < 0.4 ? Math.sin(time * 90 + e.id) * 0.8 : 0), Y = e.y + oy - e.z, fl = e.dir < 0, G = e.k === 'G', [ax, ay] = AN[e.k]; if (X < -50 || X > VW + 50) return;
  if (e.st === 'brawl') { if (e.lead) { for (let i = 0; i < 7; i++) { const a = time * 9 + i * 0.9, r = 10 + 4 * Math.sin(time * 20 + i * 2); cx.fillStyle = i % 2 ? '#fff8ec' : '#e4d5b8'; cx.beginPath(); cx.arc(X + Math.cos(a) * r * 1.6, Y - 17 + Math.sin(a) * r, 11, 0, 6.283); cx.fill() } const n = Math.floor(time * 9) % 3; if (n) spr('g_hurt' + (n - 1), X + (n === 1 ? -11 : 11), Y - 5, ax, ay, {flip: n === 1, rot: n === 1 ? -0.4 : 0.4}) } return }
  if (e.face > 0 && e.st !== 'ko') { const n = e.st === 'hurt' ? (e.vz > 0 ? 'hurt0' : 'hurt1') : e.st === 'panic' || e.mv ? 'run' + fr(time * 16, 8) : 'idle' + fr(time * 6, 6); if (e.face < 0.8 && Math.floor(time * 14) % 2 === 0) { } else { spr(n, X, Y, ...AN.h, {flip: fl, white: e.fl > 0}); return } }
  const p = e.k === 's' ? 's' + Math.min(2, e.layer) : e.k; let n, rot = 0; const run = '_run' + fr(e.run * 2, 8), idle = '_idle' + fr(time * 5 + e.id * 1.7, 4), diz = '_dizzy' + fr(time * 6 + e.id, 4), hu = e.vz > 0 || e.st === 'run' && e.t < 0.5 ? '_hurt0' : '_hurt1';
  switch (e.st) {
    case 'wind': n = e.k === 's' ? idle : e.wind && e.wind.T < 0.26 ? '_wind3' : e.t < 0.1 ? '_wind0' : '_wind' + (1 + fr(time * 8, 2)); break;
    case 'hit': n = (e.t < 0 ? e.t < -0.08 : e.t < 0.07 && !e.miss) ? '_hit0' : e.t < 0.24 ? '_hit1' : '_hit2'; break;
    case 'hurt': n = hu; break; case 'ko': n = '_hurt0'; rot = e.t * 9 * (e.vx < 0 ? -1 : 1); break; case 'flee': n = run; break;
    case 'sorry': case 'bow': n = '_bow' + (cine ? (cine.t % 0.55 < 0.28 ? 1 : 0) : fr(e.t * 6, 2)); break;
    case 'dizzy': case 'blind': n = diz; break; case 'shout': n = '_shout' + (e.t < 0.1 ? 0 : 1 + fr(e.t * 9, 2)); break;
    case 'run': n = e.t < 0.9 ? hu : run; break; default: n = e.mv ? run : idle }
  const bw = e.st === 'bow' && cine ? Math.max(0, 0.22 - Math.abs(cine.t - [1.75, 2.3, 2.85, 9][cine.b < 3 ? cine.b : 3])) * 22 : e.st === 'sorry' ? Math.abs(Math.sin(e.t * 9)) * 2 : 0;
  if (rot) { cx.save(); cx.translate(X, Y - 20); cx.rotate(rot); spr(p + n, 0, 20, ax, ay, {flip: fl}); cx.restore() } else spr(p + n, X, Y - bw, ax, ay, {flip: fl, white: e.fl > 0});
  if (e.st === 'dizzy' || e.st === 'blind') for (let i = 0; i < 3; i++) { const a = time * 6 + i * 2.1, q = X + Math.cos(a) * 13, w = Y - (G ? 68 : 52) + Math.sin(a) * 3.5; e.st === 'blind' ? spr('bf' + (Math.floor(time * 10 + i) % 2), q, w + 12, 5, 5) : (cx.fillStyle = '#ffe07a', cx.fillRect(q - 1.5, w - 1.5, 3, 3)) }
  if (e.k === 's' && e.guard > 0 && Math.floor(time * 12) % 2) glow(X, Y - 16, 24, 'rgba(255,255,255,1)', 0.5);
}
function drawProp(q, ox, oy) { const X = q.x + ox, Y = q.y + oy - q.z; if (q.k === 'bf') spr('bf' + (Math.floor(q.t * 11 + q.life * 7) % 2), X, Y, 5, 5, {alpha: clamp((q.life - q.t) * 3, 0, 1)}); else if (q.k === 'coin') { cx.fillStyle = INK; cx.fillRect(X - 3, Y - 6, 6, 6); cx.fillStyle = '#ffd24a'; cx.fillRect(X - 2, Y - 5, 4, 4) } else spr(q.k, X, Y, q.k === 'samo' ? 20 : 23, q.k === 'samo' ? 24 : 30, {rot: q.rest ? 0 : q.t * q.spin}) }
function drawMark(ox, oy) { const m = mark, X = m.x + ox, Y = m.y + oy - (m.k === 'G' ? 76 : 61) + Math.sin(performance.now() / 110) * 2, g = cx; g.strokeStyle = '#ffe07a'; g.setLineDash([4, 4]); g.lineDashOffset = -performance.now() / 40; g.lineWidth = 1.6; g.beginPath(); g.moveTo(H.x + ox, H.y + oy - 14); g.quadraticCurveTo((H.x + m.x) / 2 + ox, Math.min(H.y, m.y) + oy - 60, X, m.y + oy - 20); g.stroke(); g.setLineDash([]); txt(m.k === 's' ? '사또, 네가 맞아라' : '네가 맞아라', clamp(X, 56, VW - 56), Y - 6, '#ffe07a'); g.fillStyle = INK; g.beginPath(); g.moveTo(X - 7, Y - 2); g.lineTo(X + 7, Y - 2); g.lineTo(X, Y + 8); g.fill(); g.fillStyle = '#ffe07a'; g.beginPath(); g.moveTo(X - 4.5, Y - 0.6); g.lineTo(X + 4.5, Y - 0.6); g.lineTo(X, Y + 5.6); g.fill() }
function bubble(q, ox, oy) { const e = q.e; if (e === H ? cine : !foes.includes(e)) return; const g = cx, big = e.k === 'G'; g.font = '400 12px G11,sans-serif'; const w = Math.ceil(g.measureText(q.s).width) + 10, X = Math.round(clamp(e.x + ox, w / 2 + 3, VW - w / 2 - 3)), Y = Math.round(Math.max(18, e.y + oy - (e.z || 0) - (big ? 76 : 60))); g.fillStyle = INK; g.fillRect(X - w / 2 - 1, Y - 13, w + 2, 18); g.fillRect(clamp(e.x + ox, X - w / 2 + 4, X + w / 2 - 4) - 3, Y + 4, 6, 4); g.fillStyle = '#fffdf6'; g.fillRect(X - w / 2, Y - 12, w, 16); g.fillRect(clamp(e.x + ox, X - w / 2 + 4, X + w / 2 - 4) - 2, Y + 3, 4, 4); txt(q.s, X, Y, '#33233a', {line: false, thin: true}) }
function drawCine(ox, oy) {
  const c = cine, g = cx, a = clamp(Math.min(c.t * 3, (3.5 - c.t) * 4), 0, 1), X = VW / 2, base = 98 + oy; g.fillStyle = '#20163a'; g.globalAlpha = 0.55 * a; g.fillRect(-40, -40, VW + 80, base + 40); g.globalAlpha = 1; const up = 1 - Math.pow(1 - clamp(c.t / 0.8, 0, 1), 3), Y = base + 40 - up * 40;
  g.globalAlpha = a * 0.5; for (let i = 0; i < 10; i++) { const q = i * 0.628 + c.t * 0.25; g.fillStyle = i % 2 ? '#ffe9a0' : '#ffd0de'; g.beginPath(); g.moveTo(X, Y - 60); g.lineTo(X + Math.cos(q) * 330, Y - 60 + Math.sin(q) * 330); g.lineTo(X + Math.cos(q + 0.17) * 330, Y - 60 + Math.sin(q + 0.17) * 330); g.fill() } g.globalAlpha = 1; glow(X, Y - 62, 92, 'rgba(255,240,180,1)', 0.8 * a);
  spr('seon' + fr(c.t * 6, 4), X, Y + 6, 68, 120, {alpha: a}); for (let i = 0; i < 5; i++) spr('cloud', X - 120 + i * 60, Y + 5 + Math.sin(c.t * 3 + i) * 3, 28, 12, {sx: 1.6, sy: 1.5, alpha: a});
  for (const e of foes) drawFoe(e, ox, oy); const L = c.t < 1 ? ['옥황상제의', '명이다!'] : ['모두', '엎드려라!']; if (port) txt(L.join(' '), X, 60 + safeT, '#ffe07a', {size: 24, alpha: a}); else L.forEach((s, i) => txt(s, X + (i ? 1 : -1) * 138, 44 + safeT, '#ffe07a', {size: 24, alpha: a}));
}
let safeT = 0, safeL = 0;
function hud() {
  const g = cx, x = 7 + safeL, y = 6 + safeT + (touchUI && !port ? 0 : 0); for (let i = 0; i < 5; i++) spr(i < H.hp ? 'heart' : 'heart0', x + i * 13, y, 0, 0);
  const full = spirit >= FULL; g.fillStyle = INK; g.fillRect(x, y + 15, 66, 8); g.fillStyle = '#6a5870'; g.fillRect(x + 1, y + 16, 64, 6); g.fillStyle = full ? (Math.floor(performance.now() / 120) % 2 ? '#fff3a8' : '#ffb84a') : '#ffb84a'; g.fillRect(x + 1, y + 16, Math.round(64 * spirit / FULL), 6); txt('기세', x + 70, y + 24, full ? '#ffe07a' : '#fff8ec', {align: 'left'});
  const by = safeT + (touchUI && !port ? 42 : 16);
  if (sato && !endT) { const X = Math.round(port ? 7 : VW / 2 - 60), Y = port ? y + 42 : by + 2; txt('사또 체면', port ? X : X + 60, Y - 3, '#ffd0de', port ? {align: 'left'} : {}); for (let l = 0; l < 3; l++) for (let i = 0; i < 7; i++) { const left = l < sato.layer ? 0 : l === sato.layer ? sato.hp : 7, q = X + l * 40 + i * 5; g.fillStyle = INK; g.fillRect(q, Y, 6, 9); g.fillStyle = i < left ? ['#5a5270', '#e2566a', '#fdf6ec'][l] : '#a8949c'; g.fillRect(q + 1, Y + 1, 4, 7) } }
  if (hint && !cine && banT <= 0 && (freeze || !seq.length)) { const h = hint, ic = Array.isArray(h.b) && freeze, X = VW / 2; g.font = '700 12px G11,sans-serif'; const land = touchUI && !port, keys = Array.isArray(h.b) ? h.b.map(k => touchUI ? {in: '호랑이', sa: '뱀', o: '말'}[k] : {in: 'Z', sa: 'X', o: 'C'}[k]).join(' → ') : h.b, w = (land && !ic ? g.measureText(h.a).width + g.measureText(keys).width + 12 : Math.max(g.measureText(h.a).width, ic ? 116 : g.measureText(keys).width)) + 22, one = !ic && touchUI && !port, hh = ic ? 58 : one ? 20 : 38, Y = ic ? safeT + (port ? 84 : 8) : port ? safeT + 84 : sato ? by + 17 : by - (touchUI ? 0 : 8); g.fillStyle = INK; g.fillRect(X - w / 2 - 2, Y - 2, w + 4, hh + 4); g.fillStyle = freeze ? '#ffe58a' : '#fff6e4'; g.fillRect(X - w / 2, Y, w, hh); if (one) { txt(h.a, X - w / 2 + 11, Y + 14, '#33233a', {line: false, align: 'left'}); txt(keys, X + w / 2 - 11, Y + 14, '#c8384f', {line: false, align: 'right'}) } else txt(h.a, X, Y + 15, '#33233a', {line: false}); if (ic) h.b.forEach((k, i) => { const q = X + (i - 0.5) * 58, nx = i === freeze.i; if (nx) glow(q, Y + 36, 22 + Math.sin(performance.now() / 90) * 3, 'rgba(255,130,60,1)', 0.8); spr(k, q - (touchUI ? 0 : 7), Y + 37, 13, 13, {alpha: i < freeze.i ? 0.35 : 1}); if (!touchUI) txt({in: 'Z', sa: 'X', o: 'C'}[k], q + 15, Y + 42, '#c8384f', {line: false}); if (i) txt('→', q - 29, Y + 42, '#33233a', {line: false}) }); else if (!one) txt(keys, X, Y + 31, '#c8384f', {line: false}) }
  if (banT > 0 && ban && !seq.length) { const a = clamp(Math.min(banT * 2, (3.4 - banT) * 4), 0, 1), y = Math.round(VH * 0.33), m = port ? ban[1].match(/.{1,18}(\s|$)/g) : [ban[1]]; g.globalAlpha = a * 0.78; g.fillStyle = INK; g.fillRect(0, y - 26, VW, 38 + m.length * 16); g.globalAlpha = 1; txt(ban[0], VW / 2, y + 1, '#ffe07a', {size: 24, alpha: a}); m.forEach((s, i) => txt(s.trim(), VW / 2, y + 20 + i * 16, '#fff8ec', {alpha: a, thin: true})) }
}
function icon(k, el) { const c = document.createElement('canvas'), a = AT[k]; c.width = c.height = 26; c.getContext('2d').drawImage(img, a[0], a[1], a[2], a[3], a[4], a[5], a[2], a[3]); el.appendChild(c) }
function book() { // 도술첩
  if (state === 'load') return; const b = $('book'); b.hidden = state !== 'play' || !!cine || (!!freeze && touchUI); b.textContent = ''; const s = seq.join(), list = phase === 0 ? ['swap'] : phase === 1 ? ['swap'] : ['swap', 'face', 'bf', ...(spirit >= FULL ? ['big'] : [])];
  for (const n of list) { const d = document.createElement('div'), q = SP[n].q, m = seq.length && q.slice(0, seq.length).join() === s; d.className = 'sp' + (m ? ' now' : '') + (sato && sato.wary === n || seq.length && !m ? ' off' : '') + (hint && hint.id === n || n === 'big' ? ' new' : ''); q.forEach((k, i) => { const u = document.createElement('u'); if (m && i === seq.length) u.className = 'hot'; icon(k, u); const e = document.createElement('em'); e.textContent = {in: 'Z', sa: 'X', o: 'C'}[k]; u.appendChild(e); d.appendChild(u) }); const t = document.createElement('span'); t.textContent = sato && sato.wary === n && !seq.length ? '사또가 눈치챔' : SP[n].n; if (!(touchUI && !port)) d.appendChild(t); else { t.style.fontSize = '11px'; d.appendChild(t) } b.appendChild(d) }
  for (const k of ['in', 'sa', 'o']) $('s_' + k).classList.toggle('nx', !!(freeze ? freeze.want[freeze.i] === k : seq.length && list.some(n => SP[n].q.slice(0, seq.length).join() === s && SP[n].q[seq.length] === k)));
}

// ───────── 크기, 창, 시작
let qual = 1, sF = 0, sT = 0, sN = 0;
function resize() {
  port = innerHeight > innerWidth; document.documentElement.classList.toggle('port', port); const st = $('stage'), w = st.clientWidth, h = st.clientHeight; if (!w || !h) return; const d = Math.min(3, devicePixelRatio || 1, Math.max(1, Math.sqrt(2.6e6 / (w * h)))), W = Math.round(w * d), Hh = Math.round(h * d);
  let s = port ? Math.max(1, Math.round(W / 280)) : Math.max(1, Math.floor(Hh / 188)); while (!port && W / s < 330 && s > 1) s--; while (!port && W / s > AW + 400) s++;
  VW = W / s; VH = Hh / s; S = Math.max(1, Math.round(s * qual)); cv.width = Math.round(VW * S); cv.height = Math.round(VH * S); const r = d / s; safeT = port ? Math.max(0, (parseFloat(getComputedStyle($('top')).top) || 8) - 8) * r : 0; safeL = Math.max(0, (parseFloat(getComputedStyle($('jb')).left) || 22) - 22) * r; if (H) { camSnap(); if (state !== 'load') { book(); render() } }
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));
function show(id) { for (const o of document.querySelectorAll('.ov')) o.hidden = o.id !== id; uiT = 0; $('bPause').hidden = !!id; $('book').hidden = !!id }
function start(ph) { Snd.init(); state = 'play'; reset(ph); if (ph === 0) checkpoint = 0; show(null); last = 0; Snd.slow(false); Snd.music(ph >= 2 ? 'boss' : 'stage'); book(); document.activeElement && document.activeElement.blur() }
function pause() { if (state !== 'play' || endT) return; state = 'pause'; clearInput(); show('ovPause'); Snd.suspend() } function resume() { if (state !== 'pause') return; state = 'play'; show(null); last = 0; Snd.init(); book(); document.activeElement.blur() }
function showWin() { state = 'win'; show('ovWin'); $('winLine').textContent = '사또는 속옷 바람으로 제 포졸들에게 쫓겨났고, 곳간의 쌀은 마을로 돌아갔어요.'; const t = stat.time; $('res').innerHTML = [['전우치가 때린 횟수', '0번'], ['한 번에 겹친 매', '×' + stat.max], ['간발의 차', stat.close + '번'], ['내가 맞은 횟수', stat.hurt + '번'], ['걸린 시간', `${Math.floor(t / 60)}분 ${String(Math.floor(t % 60)).padStart(2, '0')}초`]].map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('') }
function drawSnd(on) { $('bSnd').innerHTML = `<svg width="20" height="18" fill="#2b1d2a"><path d="M1 6h4l5-4v14l-5-4H1z"/>${on ? '<path d="M13 5h2v8h-2zM17 2h2v14h-2z"/>' : '<path d="M12 6l2-2 6 7-2 2zM18 4l2 2-6 7-2-2z"/>'}</svg>`; $('bSnd').setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기') } const sndBtn = () => drawSnd(Snd.toggle());
$('bSnd').onclick = () => { sndBtn(); $('bSnd').blur() }; $('bPause').onclick = pause; $('bResume').onclick = resume; $('bStart').onclick = $('bRe1').onclick = $('bRe2').onclick = $('bAgain').onclick = () => start(0); $('bRetry').onclick = () => { const s = stat; start(checkpoint); if (checkpoint) stat = s };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() }); addEventListener('blur', () => { if (!TEST) pause() });
let last = 0, manual = false;
function frame(t) {
  requestAnimationFrame(frame); if (manual) return; const raw = last ? (t - last) / 1000 : 0; let dt = Math.min(0.05, raw); last = t; uiT += dt;
  if (state === 'play' && S > 1) { sT += raw; sF++; if (sT > 1.6) { if (sF / sT < 25 && ++sN > 1) { sN = 0; qual = qual > 0.5 && S > 2 ? 0.5 : 0.01; resize() } else if (sF / sT >= 25) sN = 0; sT = sF = 0 } } else sT = sF = 0;
  if (state === 'play') { const n = Math.max(1, Math.ceil(dt / 0.0085)); for (let i = 0; i < n; i++) step(dt / n) } else if (state !== 'pause') { time += dt; H.t += dt } if (state !== 'load') render();
}
function boot() { white = mask('#fffaf0'); buildBg(); touchUI = matchMedia('(pointer:coarse)').matches; document.documentElement.classList.toggle('touch', touchUI); stat = {}; reset(0); foes.length = 0; foes.push(); mk('g', 250, 140); mk('g', 285, 160); foes.forEach(e => e.dir = -1); state = 'title'; for (const k of ['in', 'sa', 'o']) icon(k, $('s_' + k)); $('howto').textContent = touchUI ? '왼쪽 손잡이로 걷고, 동물 단추로 인을 맺어요. 맺는 동안엔 시간이 느려져요.' : '방향키로 걷고, Z X C로 인을 맺어요. 맺는 동안엔 시간이 느려져요.'; resize(); show('ovTitle'); drawSnd(Snd.on); $('bStart').disabled = false; $('bStart').textContent = '마당에 나가기'; requestAnimationFrame(frame) }
img.onload = () => { const f = document.fonts ? Promise.race([Promise.all([document.fonts.load('12px G11'), document.fonts.load('700 12px G11')]), new Promise(r => setTimeout(r, 4000))]) : Promise.resolve(); f.then(boot, boot) }; img.src = window.ATLAS_SRC;
if (TEST) window.__g = {VERSION, K, SP, FULL, press, step, render, start, targets, get H() { return H }, get foes() { return foes }, get sato() { return sato }, get state() { return state }, get stat() { return stat }, get seq() { return seq }, get mark() { return mark }, get freeze() { return freeze }, get spirit() { return spirit }, set spirit(v) { spirit = v; book() }, get phase() { return phase }, get cine() { return cine }, get endT() { return endT }, get hits() { return hits }, get view() { return {S, VW, VH, qual} }, inSpot, set manual(v) { manual = v }};
})();
