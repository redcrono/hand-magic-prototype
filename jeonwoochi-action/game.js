// 전우치 도술 액션 · 서장 '여우의 구슬'
(() => {
'use strict';
const VERSION = '0.1';
const Q = new URLSearchParams(location.search), TEST = Q.has('test');
const $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d', {alpha: false});
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), sgn = v => v < 0 ? -1 : 1;
const INK = '#2b1d2a', T = 16, GY = 176;
const store = {get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} }};

// ───────── 그림
const AT = window.ATLAS, img = new Image(); let white, black;
function mask(c) { const m = document.createElement('canvas'); m.width = img.width; m.height = img.height; const g = m.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = c; g.fillRect(0, 0, m.width, m.height); return m }
let camG = 176, S = 3, VW = 320, VH = 180, camX = 0, camY = 0, shake = 0, sx = 0, sy = 0;
const snap = v => Math.round(v * S) / S;
// 이름, 기준점(원래 칸 기준 ax,ay)이 놓일 화면 자리, 옵션
function spr(n, x, y, ax, ay, o) {
  const a = AT[n]; if (!a) return; const [u, v, w, h, ox, oy] = a; const f = o && o.flip, kx = o && o.sx || 1, ky = o && o.sy || 1, src = o && o.white ? white : o && o.black ? black : img;
  const g = o && o.g || cx, rot = o && o.rot, al = o && o.alpha;
  if (al != null) g.globalAlpha = al;
  if (f || kx !== 1 || ky !== 1 || rot) { g.save(); g.translate(snap(x), snap(y)); if (rot) g.rotate(rot); g.scale(f ? -kx : kx, ky); g.drawImage(src, u, v, w, h, ox - ax, oy - ay, w, h); g.restore() }
  else g.drawImage(src, u, v, w, h, snap(x + ox - ax), snap(y + oy - ay), w, h);
  if (al != null) g.globalAlpha = 1;
}
function txt(s, x, y, c = '#fff8ec', o = {}) {
  const g = cx, z = o.size || 12; g.font = `${o.bold === false ? 400 : 700} ${z}px G11,sans-serif`; g.textAlign = o.align || 'center'; g.textBaseline = 'alphabetic'; x = Math.round(x); y = Math.round(y);
  if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.line !== false) { g.fillStyle = o.line || INK; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, 1], [0, 2]]) g.fillText(s, x + a, y + b) }
  g.fillStyle = c; g.fillText(s, x, y); g.globalAlpha = 1;
}

// ───────── 판 만들기
const LW = 200, LH = 15, ARL = 166 * T, ARR = 192 * T; // 보스 마당
let map, decoB, decoF, spawnList, signs, lanterns, chunks;
const themeAt = tx => tx < 47 ? 'g' : tx < 112 ? 'b' : 's';
const nightAt = x => clamp((x / T - 40) / 90, 0, 1);
const tile = (tx, ty) => tx < 0 ? 1 : tx >= LW || ty < 0 || ty >= LH ? (ty >= LH && tx < LW ? map[(LH - 1) * LW + tx] : tx >= LW ? 1 : 0) : map[ty * LW + tx];
function buildLevel() {
  map = new Uint8Array(LW * LH); decoB = []; decoF = []; spawnList = []; signs = []; lanterns = [];
  const ground = (a, b, r) => { for (let x = a; x <= b; x++) for (let y = r; y < LH; y++) map[y * LW + x] = 1 };
  const plat = (a, b, r, k = 2) => { for (let x = a; x <= b; x++) map[r * LW + x] = k };
  const B = (n, tx, r = 11, o) => decoB.push({n, x: tx * T, y: r * T, ...o}), Fr = (n, tx, r = 11) => decoF.push({n, x: tx * T, y: r * T});
  const E = (k, tx, r = 11, o) => spawnList.push({k, x: tx * T + 8, y: r * T, ...o});
  const coins = (tx, r, n, arc = 0) => { for (let i = 0; i < n; i++) E('coin', tx + i, r - (arc ? Math.sin((i + 0.5) / n * Math.PI) * arc : 0)) };
  const sign = (tx, r, t, tt) => signs.push({x: tx * T + 8, y: r * T, t, tt: tt || t});
  // 1. 산길
  ground(0, 23, 11); ground(24, 29, 10); ground(33, 47, 11);
  sign(5, 11, ['← → 로 달리고', '스페이스로 뛰어요'], ['◀ ▶ 로 달리고', '점프로 뛰어요']);
  sign(11, 11, ['Z 로 화부를 던져요', '꾹 누르면 큰 화부!'], ['화부를 눌러 던져요', '꾹 누르면 큰 화부!']);
  E('scare', 14); E('scare', 18); coins(20, 10, 3); coins(25, 9, 3); coins(30, 9, 3, 1.6);
  E('fox', 37); plat(38, 41, 8); coins(38, 7, 4); E('fox', 44);
  B('pine0', 2); B('pine1', 8); B('bush', 6); B('jang0', 16); B('jang1', 21.6); B('pine0', 26, 10); B('rock', 34); B('pine1', 36); B('bush', 42); B('pine0', 45); B('tower', 12.2);
  for (const x of [1, 4, 9.5, 13, 19, 22, 35, 40, 46]) Fr(x % 2 ? 'fl0' : 'fl1', x);
  // 2. 대숲
  ground(48, 60, 11); map[11 * LW + 47] = 1;
  sign(50, 11, ['파란 여우불은 불을 먹어요', 'X 로 금사망을 던져 묶어요'], ['파란 여우불은 불을 먹어요', '금사망을 던져 묶어요']);
  E('blue', 55, 9.4); sign(58, 11, ['묶인 여우불은', '밟고 오를 수 있어요']);
  plat(63, 66, 9, 3); plat(69, 71, 8, 3); coins(63, 8, 4); E('blue', 61.5, 8.2, {still: 1}); E('peach', 70, 7); 
  ground(65, 79, 11); E('fox', 70); E('fox', 75); E('thorn', 73); E('thorn', 72);
  ground(80, 82, 10); plat(84, 85, 9, 3); coins(83, 8, 4, 1.2); ground(87, 101, 11);
  lanterns.push({x: 90 * T, y: 11 * T, on: false});
  sign(93, 11, ['솥뚜껑은 불을 막아요', '금사망으로 묶고 태워요']); E('pot', 97);
  ground(102, 111, 9); map[10 * LW + 101] = 1; E('fox', 105, 9); E('thorn', 107, 9); E('blue', 109, 6.6); coins(103, 6.6, 5, 1); 
  for (let x = 47.5; x < 111; x += 2.7) { const tx = Math.floor(x + 1), r = [9, 10, 11].find(q => map[q * LW + tx] === 1 && map[(q - 1) * LW + tx] !== 1); if (r) B('bam' + (Math.floor(x) & 1), x, r) }
  for (const [x, r] of [[52, 11], [66, 11], [77, 11], [94, 11], [103, 9]]) B('bush', x, r); B('rock', 81, 10); B('tower', 88, 11);
  for (const x of [49, 56, 67, 78, 92, 99]) Fr('fl1', x);
  // 3. 오색구름 골짜기와 절 계단
  sign(110, 9, ['오색구름을 타고', '골짜기를 건너요']);
  E('cloud', 114, 9.2, {dx: 26, sp: 0.8}); E('cloud', 120, 8, {dy: 26, sp: 0.9}); ground(123, 126, 9); E('blue', 125, 6.4); E('peach', 126, 8.9);
  E('cloud', 129.5, 9, {dx: 30, sp: 0.9, ph: 1.5}); coins(113, 7.2, 4, 0.8); coins(119, 5.6, 3); coins(128, 7, 4, 0.8);
  ground(133, 137, 11); ground(138, 141, 10); ground(142, 145, 9); ground(146, 154, 8); E('fox', 136); E('pot', 143.5, 9); E('fox', 150, 8); E('pot', 152, 8); E('blue', 148, 5.2); coins(146, 7, 5);
  ground(155, 157, 10); ground(158, LW - 1, 11); lanterns.push({x: 161 * T, y: 11 * T, on: false}); E('peach', 163.4, 11);
  sign(158, 11, ['구미호의 꼬리 아홉을', '화부로 모두 태워요']);
  B('tower', 124, 9); B('pine1', 134, 11); B('lampPole', 139, 10); B('pine0', 147, 8); B('rock', 153, 8); B('gate', 163, 11); B('hall', 171.5, 11); B('pine0', 188, 11); B('pine0', 194, 11); B('bush', 187, 11);
  for (const x of [160, 170.2, 186, 191]) B('lampPole', x, 11);
  // 한 번에 미리 그려 둠
  chunks = [];
  for (let c = 0; c * 256 < LW * T; c++) {
    const k = document.createElement('canvas'); k.width = 256; k.height = 336; const g = k.getContext('2d'); g.imageSmoothingEnabled = false; g.translate(-c * 256, 60);
    for (const d of decoB) if (d.x > c * 256 - 260 && d.x < c * 256 + 520) drawDeco(g, d);
    for (let tx = c * 16; tx < c * 16 + 16 && tx < LW; tx++) for (let ty = 0; ty < LH + 2; ty++) {
      const v = tile(tx, ty); if (!v) continue; const x = tx * T, y = ty * T;
      if (v === 1) {
        const top = ty === 0 || tile(tx, ty - 1) !== 1, th = themeAt(tx), a = AT[th + (top ? 't' : 'f') + ((tx * 7 + ty * 3) % 3)]; g.drawImage(img, a[0], a[1], 16, 16, x, y, 16, 16);
        g.fillStyle = '#3a2a3c'; if (top) g.fillRect(x, y - 1, 16, 1);
        if (tx > 0 && tile(tx - 1, ty) !== 1) g.fillRect(x - 1, y, 1, 16); if (tx < LW - 1 && tile(tx + 1, ty) !== 1) g.fillRect(x + 16, y, 1, 16);
        if (ty >= 13) { g.fillStyle = `rgba(43,29,60,${0.14 * (ty - 12)})`; g.fillRect(x, y, 16, 16) }
      } else { const m = v === 2 ? 'w' : 'm', L = tile(tx - 1, ty) !== v, R = tile(tx + 1, ty) !== v, a = AT['p' + m + (L ? 'l' : R ? 'r' : 'm')]; g.drawImage(img, a[0], a[1], a[2], a[3], x + a[4], y + a[5], a[2], a[3]) }
    }
    // 밤이 깊어지는 만큼 물들임
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 0, 256, 0), n0 = nightAt(c * 256), n1 = nightAt(c * 256 + 256);
    gr.addColorStop(0, `rgba(52,44,110,${0.36 * n0})`); gr.addColorStop(1, `rgba(52,44,110,${0.36 * n1})`); g.fillStyle = gr; g.fillRect(0, 0, 256, 336); g.globalCompositeOperation = 'source-over'; g.translate(-c * 256, 60);
    for (const d of decoB) if (d.n === 'lampPole' && Math.abs(d.x - c * 256 - 128) < 200) drawDeco(g, d);
    chunks.push(k);
  }
}
function drawDeco(g, d) {
  if (d.n === 'lampPole') { g.fillStyle = INK; g.fillRect(d.x - 2, d.y - 54, 5, 54); g.fillRect(d.x - 2, d.y - 54, 20, 4); g.fillStyle = '#9c6640'; g.fillRect(d.x - 1, d.y - 53, 3, 53); g.fillRect(d.x - 1, d.y - 53, 18, 2); const n = ['lamp', 'lampB', 'lampY'][(d.x / T | 0) % 3], a = AT[n]; g.drawImage(img, a[0], a[1], a[2], a[3], d.x + 5, d.y - 50, a[2], a[3]); return }
  const a = AT[d.n]; g.drawImage(img, a[0], a[1], a[2], a[3], d.x, d.y - a[3] + 1, a[2], a[3]);
}

// ───────── 입력
const K = {l: 0, r: 0, u: 0, d: 0, jump: 0, fire: 0, net: 0}, P = {jump: 0, fire: 0, net: 0, fireUp: 0}; // P: 방금 눌림
const KEY = {ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyC: 'jump', KeyZ: 'fire', KeyJ: 'fire', KeyX: 'net', KeyK: 'net'};
function press(k, v) { if (v && !K[k]) { if (k in P) P[k] = 1 } if (!v && K[k] && k === 'fire') P.fireUp = 1; K[k] = v ? 1 : 0 }
function clearInput() { for (const k in K) K[k] = 0; for (const k in P) P[k] = 0; for (const e of document.querySelectorAll('.on')) e.classList.remove('on') }
let touchUI = false;
function setTouch(v) { if (touchUI === v) return; touchUI = v; document.documentElement.classList.toggle('touch', v); keysHelp(); resize() }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = KEY[e.code], ui = state !== 'play';
  if (k) { if (!e.repeat) setTouch(false); if (!ui) { e.preventDefault(); if (!e.repeat) press(k, 1) } }
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') pause(); else if (state === 'pause') resume() }
  else if (e.code === 'KeyM') sndBtn();
  else if (ui && (e.code === 'Enter' || e.code === 'KeyZ' || e.code === 'Space') && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); const b = {title: 'bStart', pause: 'bResume', lose: 'bRetry', win: 'bAgain'}[state]; if (b && uiT > 0.5) $(b).click() }
});
addEventListener('keyup', e => { const k = KEY[e.code]; if (k) press(k, 0) });
for (const [id, k] of [['bJump', 'jump'], ['bFire', 'fire'], ['bNet', 'net']]) {
  const b = $(id); let pid = null;
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId) } catch (x) {} pid = e.pointerId; b.classList.add('on'); press(k, 1) });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, e => { if (e.pointerId !== pid) return; pid = null; b.classList.remove('on'); press(k, 0) });
}
{ const d = $('dpad'); let pid = null;
  const at = e => { const r = d.getBoundingClientRect(), l = e.clientX < r.left + r.width / 2; press('l', l); press('r', !l); $('pL').classList.toggle('on', l); $('pR').classList.toggle('on', !l) };
  d.addEventListener('pointerdown', e => { e.preventDefault(); try { d.setPointerCapture(e.pointerId) } catch (x) {} pid = e.pointerId; at(e) });
  d.addEventListener('pointermove', e => { if (e.pointerId === pid) at(e) });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) d.addEventListener(t, e => { if (e.pointerId !== pid) return; pid = null; press('l', 0); press('r', 0); $('pL').classList.remove('on'); $('pR').classList.remove('on') });
}
addEventListener('touchstart', () => setTouch(true), {passive: true});
document.addEventListener('touchmove', e => { if (!e.target.closest('.ov')) e.preventDefault() }, {passive: false});
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault());

// ───────── 상태
let state = 'load', uiT = 0, time = 0, hs = 0, slow = 0, slowT = 0;
let H, en, shots, parts, pops, boss, stat, cp = -1, lock = false, bannerT = 0, bannerS = '', flash = 0, winT = 0, loseT = 0, scrollIt = null, runT = 0, hint = null, saved = null;
const FIRE_COST = 10, NET_COST = 18, MAXHP = 5;
function reset(from) {
  cp = from; en = []; shots = []; parts = []; pops = []; boss = null; lock = false; scrollIt = null; winT = loseT = 0; slowT = 0; hs = 0; shake = 0; flash = 0;
  if (from < 0) { stat = {score: 0, coin: 0, hits: 0, best: 1, time: 0, retry: 0}; for (const l of lanterns) l.on = false }
  const L = from >= 0 ? lanterns[from] : null;
  for (const s of spawnList) if (!L || s.x > L.x - 40 || s.k === 'cloud') spawn(s);
  H = {x: L ? L.x + 20 : 40, y: L ? L.y : GY, vx: 0, vy: 0, dir: 1, w: 6, h: 25, g: true, coy: 0, buf: 0, hp: MAXHP, mp: 100, mpT: 0, inv: 0, hurt: 0, cast: 0, castK: '', cd: 0, ncd: 0, chg: -1, run: 0, sqx: 1, sqy: 1, safe: null, air: 0, idle: 0, on: null, mult: 1, comboT: 0, last: '', dead: false, empty: 0};
  H.safe = {x: H.x, y: H.y}; camSnap(); clearInput();
}
function spawn(s) {
  const e = {k: s.k, x: s.x, y: s.y, x0: s.x, y0: s.y, vx: 0, vy: 0, dir: -1, t: rnd(0, 6), st: 0, s2: 0, bound: 0, inv: 0, dead: 0, hw: 9, h: 20, ...s};
  if (s.k === 'scare') Object.assign(e, {hw: 8, h: 28, hp: 1}); if (s.k === 'blue') Object.assign(e, {hw: 6, h: 13, fat: 0}); if (s.k === 'coin') Object.assign(e, {hw: 6, h: 12}); if (s.k === 'peach') Object.assign(e, {hw: 8, h: 14}); if (s.k === 'thorn') Object.assign(e, {hw: 6, h: 7});
  if (s.k === 'cloud') Object.assign(e, {hw: 25, h: 8, px: s.x, py: s.y, t: s.ph || 0, sink: 0}); if (s.k === 'pot') e.pot = true;
  en.push(e); return e;
}
const pop = (x, y, s, c = '#fff8ec', big) => { pops.push({x, y, s, c, t: 0, big}); if (pops.length > 14) pops.shift() };
function part(x, y, n, o) { for (let i = 0; i < n && parts.length < 260; i++) { const a = o.a != null ? o.a + rnd(-o.sp || -0.5, o.sp || 0.5) : rnd(0, 6.28), v = rnd(o.v0 || 20, o.v1 || 90); parts.push({x: x + rnd(-2, 2), y: y + rnd(-2, 2), vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v + (o.vy || 0), t: 0, life: rnd(o.l0 || 0.25, o.l1 || 0.6), g: o.g || 0, s: o.s || 2, c: o.c[i % o.c.length], k: o.k}) } }
const FC = ['#ff7452', '#ffbd55', '#fff3a8', '#ff9a5a'], BC = ['#4f8dff', '#7fd0ff', '#e6fbff'], NC = ['#ffd24a', '#fff2a8', '#d9962a'], DC = ['#e8dcd0', '#c9b8b4', '#fff8ec'];
function ring(x, y, r, c) { parts.push({x, y, vx: 0, vy: 0, t: 0, life: 0.28, k: 'ring', r, c}) }
function dust(x, y, n = 5) { part(x, y, n, {a: -1.57, sp: 1.3, v0: 10, v1: 40, c: DC, l0: 0.2, l1: 0.45, s: 2.5, g: -20}) }

const CHEER = ['', '얼씨구!', '좋다!', '지화자!', '잘한다!'];
function prank(kind, x, y, base) { // 골탕 점수: 3초 안에 다른 도술을 이으면 배수가 올라요
  if (H.comboT > 0 && H.last && H.last !== kind) { H.mult = Math.min(5, H.mult + 1); const c = CHEER[H.mult - 1]; pop(H.x, H.y - 46, c, '#ffe07a', true); Snd.sfx('cheer', H.mult - 2) } else if (H.comboT <= 0) H.mult = 1;
  H.last = kind; H.comboT = 3; stat.best = Math.max(stat.best, H.mult); const p = base * H.mult; stat.score += p; pop(x, y, '+' + p + (H.mult > 1 ? ' ×' + H.mult : ''), '#fff8ec');
}
function toss(x, y, n) { for (let i = 0; i < n; i++) { const c = spawn({k: 'coin', x, y}); c.vx = rnd(-60, 60); c.vy = rnd(-210, -140); c.fall = true; c.lock = 0.3 } }

// ───────── 부딪힘
const solidAt = (x, y) => tile(Math.floor(x / T), Math.floor(y / T)) === 1;
function moveX(o, dx) {
  o.x += dx; const top = o.y - o.h + 1, bot = o.y - 1; let hit = 0;
  for (const s of [-1, 1]) { const ex = o.x + s * o.w; for (let y = top; ; y += 8) { const yy = Math.min(y, bot); if (solidAt(ex, yy)) { o.x = s > 0 ? Math.floor(ex / T) * T - o.w - 0.01 : (Math.floor(ex / T) + 1) * T + o.w + 0.01; hit = s; break } if (yy === bot) break } }
  return hit;
}
function moveY(o, dy, drop) { // 1: 바닥, -1: 천장
  const y0 = o.y; o.y += dy;
  if (dy >= 0) { const r = Math.floor(o.y / T), r0 = Math.floor((y0 - 0.01) / T); for (let q = r0; q <= r; q++) for (const ex of [o.x - o.w + 0.5, o.x + o.w - 0.5]) { const v = tile(Math.floor(ex / T), q), ty = q * T; if ((v === 1 || (v > 1 && !drop)) && ty >= y0 - 0.02 && ty <= o.y) { o.y = ty; return 1 } } }
  else for (const ex of [o.x - o.w + 0.5, o.x + o.w - 0.5]) if (solidAt(ex, o.y - o.h)) { o.y = (Math.floor((o.y - o.h) / T) + 1) * T + o.h + 0.01; return -1 }
  return 0;
}
const near = (e, x, y, rx, ry) => Math.abs(e.x - x) < e.hw + rx && y > e.y - e.h - ry && y < e.y + ry;

// ───────── 전우치
function castFire(big) {
  const c = big ? 22 : FIRE_COST; if (H.mp < c) { H.empty = 0.35; Snd.sfx('empty'); if (!pops.some(p => p.s === '도력이 모자라요')) pop(H.x, H.y - 42, '도력이 모자라요', '#bfe2ff'); return }
  H.mp -= c; H.mpT = 0.45; H.cast = 0.24; H.castK = 'fire'; H.cd = 0.17; const x = H.x + H.dir * 15, y = H.y - 17;
  shots.push({k: big ? 'big' : 'fire', x, y, vx: H.dir * (big ? 270 : 250), vy: 0, t: 0, life: 1.05, r: big ? 11 : 6, hit: new Set()});
  part(x, y, big ? 14 : 6, {a: H.dir > 0 ? 0 : 3.14, sp: 0.8, v0: 30, v1: big ? 150 : 100, c: FC}); ring(x, y, big ? 16 : 9, '#ffe58a'); H.vx -= H.dir * (big ? 70 : 16); if (big) shake = Math.max(shake, 2.5); Snd.sfx(big ? 'big' : 'fire');
}
function castNet() {
  if (H.mp < NET_COST) { H.empty = 0.35; Snd.sfx('empty'); if (!pops.some(p => p.s === '도력이 모자라요')) pop(H.x, H.y - 42, '도력이 모자라요', '#bfe2ff'); return }
  H.mp -= NET_COST; H.mpT = 0.45; H.cast = 0.3; H.castK = 'net'; H.ncd = 0.38; const x = H.x + H.dir * 13, y = H.y - 17;
  shots.push({k: 'net', x, y, vx: H.dir * 235, vy: 0, t: 0, life: 0.5, r: 12, hit: new Set()}); part(x, y, 5, {a: H.dir > 0 ? 0 : 3.14, sp: 0.6, c: NC}); Snd.sfx('net');
}
function hurt(dir, fall) {
  if (H.inv > 0 || H.dead || winT) return; H.hp--; stat.hits++; H.inv = 1.5; H.hurt = fall ? 0 : 0.32; H.chg = -1; if (!fall) { H.vx = dir * 130; H.vy = -170; H.g = false; H.on = null }
  hs = 0.09; shake = 4; flash = 0.12; Snd.sfx('hurt'); part(H.x, H.y - 14, 8, {c: ['#ff5f7d', '#ffc2cd', '#fff8ec'], g: 200}); H.mult = 1; H.comboT = 0;
  if (H.hp <= 0) { H.dead = true; H.hurt = 0; loseT = 0.01; Snd.music(null); Snd.sfx('lose'); slowT = 0.5 }
}
function stepHero(dt) {
  const h = H; h.inv = Math.max(0, h.inv - dt); h.cast -= dt; h.cd -= dt; h.ncd -= dt; h.empty -= dt; h.hurt -= dt; h.comboT -= dt; h.mpT -= dt; h.idle += dt; if (h.comboT <= 0) h.mult = 1;
  if (h.mpT <= 0) h.mp = Math.min(100, h.mp + 34 * dt);
  h.sqx = lerp(h.sqx, 1, 1 - Math.exp(-14 * dt)); h.sqy = lerp(h.sqy, 1, 1 - Math.exp(-14 * dt));
  const ctl = !h.dead && h.hurt <= 0 && !winT; let ax = ctl ? K.r - K.l : 0; const MAX = 118;
  if (ax) { h.dir = ax; h.idle = 0; const turn = h.vx * ax < 0; h.vx += ax * (h.g ? (turn ? 1700 : 950) : (turn ? 1200 : 720)) * dt; if (Math.abs(h.vx) > MAX) h.vx = sgn(h.vx) * Math.max(MAX, Math.abs(h.vx) - 600 * dt) }
  else { const d = (h.g ? 1100 : h.hurt > 0 ? 160 : 420) * dt; h.vx = Math.abs(h.vx) <= d ? 0 : h.vx - sgn(h.vx) * d }
  // 점프: 살짝 늦거나 일러도 뛰어져요
  h.coy = h.g ? 0.1 : h.coy - dt; h.buf = P.jump && ctl ? 0.13 : h.buf - dt; P.jump = 0;
  const drop = h.g && K.d && h.buf > 0 && !h.on && tile(Math.floor(h.x / T), Math.floor((h.y + 2) / T)) > 1;
  if (drop) { h.buf = 0; h.y += 3; h.g = false; h.coy = 0 }
  else if (h.buf > 0 && h.coy > 0) { h.vy = -302; h.g = false; h.on = null; h.coy = h.buf = 0; h.cut = false; h.sqx = 0.84; h.sqy = 1.18; dust(h.x, h.y, 4); Snd.sfx('jump') }
  if (!h.g && h.vy < -90 && !K.jump && !h.cut && h.hurt <= 0) { h.vy *= 0.5; h.cut = true }
  h.vy = Math.min(340, h.vy + (h.vy < 0 ? 800 : 1020) * dt * (Math.abs(h.vy) < 45 && K.jump ? 0.6 : 1));
  // 도술
  if (ctl) {
    if (P.fire && h.cd <= 0) { castFire(false); h.chg = 0; P.fire = 0 } else if (K.fire && h.chg >= 0) { const o = h.chg; h.chg += dt; if (o < 0.75 && h.chg >= 0.75) { Snd.sfx('ready'); ring(h.x, h.y - 14, 18, '#ffe58a') } if (h.chg > 0.3 && Math.random() < dt * 40) { const a = rnd(0, 6.28); parts.push({x: h.x + Math.cos(a) * 20, y: h.y - 14 + Math.sin(a) * 20, vx: -Math.cos(a) * 70, vy: -Math.sin(a) * 70, t: 0, life: 0.26, g: 0, s: 2, c: FC[Math.random() * 4 | 0]}) } }
    if (P.fireUp || !K.fire) { if (h.chg >= 0.75) castFire(true); h.chg = -1 }
    if (P.net && h.ncd <= 0) castNet();
    P.net = P.fireUp = 0; // 화부를 너무 빨리 누르면 P.fire가 남아 다음 틈에 나가요
  } else { P.fire = P.net = P.fireUp = 0; h.chg = -1 }
  // 탈것 (구름, 묶인 여우불)
  if (h.on) { const c = h.on; if (c.dead || (c.k === 'blue' && c.bound <= 0) || Math.abs(c.x - h.x) > c.hw + h.w || h.vy < 0) h.on = null; else { h.x += c.dx_ || 0 } }
  moveX(h, h.vx * dt) && (h.vx = 0);
  if (lock) h.x = clamp(h.x, ARL + 10, ARR - 10); h.x = clamp(h.x, 10, LW * T - 10);
  const wasG = h.g, vy0 = h.vy, y0 = h.y; const c = moveY(h, h.vy * dt, false); h.g = false;
  if (c === 1) { h.g = true; h.vy = 0; h.on = null } else if (c === -1) h.vy = 0;
  if (!h.g && h.vy >= 0) for (const e of en) if ((e.k === 'cloud' || (e.k === 'blue' && e.bound > 0)) && !e.dead) { const top = e.y - (e.k === 'cloud' ? 6 : 15); if (Math.abs(e.x - h.x) < e.hw + h.w - 1 && y0 <= top + 5 && h.y >= top - (h.on === e ? 4 : 0)) { h.y = top; h.vy = 0; h.g = true; if (h.on !== e) { h.on = e; e.sink = 3 } break } }
  if (h.g) { if (!wasG && vy0 > 120) { h.sqx = 1.18; h.sqy = 0.82; dust(h.x, h.y, vy0 > 260 ? 7 : 3); Snd.sfx('land') } h.air = 0; if (!h.on && solidAt(h.x - 14, h.y + 4) && solidAt(h.x + 14, h.y + 4) && !en.some(e => e.k === 'thorn' && Math.abs(e.x - h.x) < 22)) { h.safe.x = h.x; h.safe.y = h.y } } else h.air += dt;
  h.run += Math.abs(h.vx) * dt / 9.5; if (h.g && Math.abs(h.vx) > 90 && Math.floor(h.run) !== h.step) { h.step = Math.floor(h.run); if (h.step % 3 === 0) dust(h.x - h.dir * 4, h.y, 1) }
  if (h.y > LH * T + 30) { if (h.inv > 0) h.inv = 0; hurt(0, true); pop(h.safe.x, h.safe.y - 40, '아이쿠!', '#ffc2cd'); if (!h.dead) { h.x = h.safe.x; h.y = h.safe.y; h.vx = h.vy = 0; h.g = true; dust(h.x, h.y, 10) } }
}

// ───────── 여우들과 물건
function beaten(e, kind, dir, base) {
  e.dead = 0.001; e.vy = -210; e.vx = dir * 90; e.sp_ = dir * rnd(7, 11); hs = Math.max(hs, 0.055); shake = Math.max(shake, 2.2); Snd.sfx('hit'); Snd.sfx('yelp'); ring(e.x, e.y - 10, 20, '#fff3a8');
  part(e.x, e.y - 10, 14, {c: kind === 'stomp' ? DC : FC, v1: 130, g: 160}); prank(kind, e.x, e.y - 26, base); toss(e.x, e.y - 10, e.bound > 0 ? 3 : 1);
}
function bind(e, s) {
  e.bound = e.k === 'blue' ? 6 : 4; e.vx = 0; Snd.sfx('bind'); ring(e.x, e.y - e.h / 2, 18, '#fff2a8'); part(e.x, e.y - e.h / 2, 10, {c: NC, v1: 100}); hs = Math.max(hs, 0.03); prank('net', e.x, e.y - e.h - 8, 50);
  if (e.k === 'blue') { e.fat = 0; e.y0 = e.y; }
}
function stepEn(e, dt) {
  e.t += dt; const dx = H.x - e.x, far = Math.abs(dx) > 420;
  if (e.k === 'cloud') { const ox = e.x, a = e.t * e.sp; e.x = e.px + Math.sin(a) * (e.dx || 0); e.y = e.py + Math.sin(a) * (e.dy || 0) + e.sink; e.sink = lerp(e.sink, H.on === e ? 2 : 0, 1 - Math.exp(-8 * dt)); e.dx_ = e.x - ox; return }
  if (e.dead) { e.dead += dt; e.vy += 700 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot = (e.rot || 0) + (e.sp_ || 0) * dt; if (e.dead > 0.1 && Math.random() < dt * 24) part(e.x, e.y - 10, 1, {c: ['#6a5560', '#b9a6ab'], v0: 4, v1: 14, s: 3, l1: 0.5}); return }
  if (e.k === 'coin') {
    if (e.fall) { e.vy += 620 * dt; e.x += e.vx * dt; if (solidAt(e.x, e.y)) { e.x -= e.vx * dt; e.vx *= -0.5 } e.y += e.vy * dt; const q = tile(Math.floor(e.x / T), Math.floor(e.y / T)); if (e.vy > 0 && q) { e.y = Math.floor(e.y / T) * T; e.vy *= -0.45; e.vx *= 0.7; if (e.vy > -30) { e.fall = false; e.y0 = e.y } } if (e.y > 300) e.gone = 1 }
    if (e.lock) e.lock = Math.max(0, e.lock - dt); const d = Math.hypot(dx, H.y - 12 - e.y + 6);
    if (!e.lock && !H.dead && d < 34) { e.fall = false; e.x += dx / d * 230 * dt; e.y += (H.y - 6 - e.y) / d * 230 * dt }
    if (!e.lock && !H.dead && d < 15) { e.gone = 1; stat.coin++; stat.score += 10; Snd.sfx('coin'); part(e.x, e.y - 6, 5, {c: NC, v1: 60}) } return
  }
  if (e.k === 'peach') { if (!H.dead && near(e, H.x, H.y - 12, 8, 12)) { e.gone = 1; H.hp = Math.min(MAXHP, H.hp + 2); H.mp = 100; Snd.sfx('heal'); pop(e.x, e.y - 24, '복숭아! 기운이 나요', '#ffc2cd'); part(e.x, e.y - 8, 12, {c: ['#ffb3ab', '#8ccf7a', '#fff8ec'], v1: 90}) } return }
  if (e.k === 'thorn') { if (near(e, H.x, H.y - 4, 4, 3)) hurt(sgn(dx)); return }
  if (e.bound > 0) { e.bound -= dt; if (e.bound <= 0) { part(e.x, e.y - 8, 8, {c: NC, v1: 80}); e.t = 0; e.st = 0 } }
  if (e.k === 'scare') { if (e.wob > 0) e.wob -= dt; return }
  if (far) return;
  if (e.k === 'blue') {
    if (e.bound > 0) { e.y = e.y0 + Math.sin(e.t * 2) * 1.2 + (H.on === e ? 2 : 0); e.dx_ = 0; return }
    if (e.rush > 0) { e.rush -= dt; const d = Math.hypot(dx, H.y - 8 - e.y) || 1; e.x += dx / d * 74 * dt; e.y += (H.y - 6 - e.y) / d * 74 * dt; e.x0 = e.x; e.y0 = e.y; if (e.rush <= 0) e.fat = 0 }
    else { if (!e.still && Math.abs(dx) < 130) { e.x0 += sgn(dx) * 20 * dt; e.y0 += clamp(H.y - 8 - e.y0, -1, 1) * 14 * dt } e.x = e.x0 + Math.sin(e.t * 1.3) * (e.still ? 3 : 14); e.y = e.y0 + Math.sin(e.t * 2.1) * (e.still ? 3 : 9) }
  } else { // fox, pot
    e.inv -= dt; const g = moveFoot(e, dt);
    if (e.bound > 0) { e.vx = 0; return }
    if (e.k === 'pot' && e.pot) { e.dir = Math.abs(dx) > 6 ? sgn(dx) : e.dir; const go = Math.abs(dx) < 170 && Math.abs(dx) > 14 && e.st <= 0; e.st -= dt; e.vx = g && go && !edge(e, e.dir) ? e.dir * 30 : 0 }
    else if (e.st === 0) { e.vx = e.dir * (e.k === 'pot' ? 52 : 34); if (g && edge(e, e.dir)) { e.dir *= -1; e.vx = 0 } if (g && Math.abs(dx) < 105 && Math.abs(H.y - e.y) < 50 && !H.dead && e.t > 0.9) { e.st = 1; e.s2 = 0.36; e.vx = 0; e.dir = sgn(dx); pop(e.x, e.y - 30, '!', '#ff9aa8') } }
    else if (e.st === 1) { e.vx = 0; e.s2 -= dt; if (e.s2 <= 0) { e.st = 2; e.vy = -215; e.vx = e.dir * 108; e.s2 = 0.1 } }
    else if (e.st === 2) { e.s2 -= dt; if (g && e.s2 <= 0) { e.st = 0; e.t = 0; e.vx = 0; dust(e.x, e.y, 3) } }
    if (e.y > 300) e.gone = 1;
  }
  // 전우치와 닿음
  if (H.dead || winT || e.bound > 0) return;
  if (near(e, H.x, H.y - 11, 4, 11)) {
    if (H.vy > 40 && H.y < e.y - e.h * 0.45 && e.k !== 'blue') { H.vy = K.jump ? -300 : -215; H.cut = !K.jump; H.sqx = 0.86; H.sqy = 1.16; Snd.sfx('stomp'); if (e.pot) { e.st = 0.7; Snd.sfx('clang'); part(e.x, e.y - 22, 6, {c: ['#fff8ec', '#8b8ca8']}) } else beaten(e, 'stomp', sgn(-dx), 80) }
    else hurt(sgn(dx) || 1);
  }
}
const edge = (e, d) => { const x = e.x + d * (e.hw + 3); return !tile(Math.floor(x / T), Math.floor((e.y + 4) / T)) || solidAt(x, e.y - 6) || en.some(o => o.k === 'thorn' && Math.abs(o.x - x) < 6 && Math.abs(o.y - e.y) < 8) };
function moveFoot(e, dt) { e.w = 7; e.vy = Math.min(320, e.vy + 800 * dt); if (e.vx && moveX(e, e.vx * dt)) { if (e.st === 0) e.dir *= -1; e.vx = 0 } const c = moveY(e, e.vy * dt); if (c) e.vy = 0; return c === 1 }

function stepShot(s, dt) {
  s.t += dt; s.life -= dt; const d = sgn(s.vx);
  if (s.k === 'bfire') { s.vy += (s.g || 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (Math.random() < dt * 30) part(s.x, s.y, 1, {c: BC, v0: 2, v1: 14}); if (solidAt(s.x, s.y + 4)) { s.life = 0; part(s.x, s.y, 8, {c: BC, v1: 80, a: -1.57, sp: 1.4}) } if (!H.dead && Math.abs(s.x - H.x) < 11 && s.y > H.y - 28 && s.y < H.y + 3) { hurt(sgn(H.x - s.x)); s.life = 0 } return }
  if (s.k !== 'net') { // 가까운 상대 쪽으로 살짝 휘어요
    let b = null, bd = 90; for (const e of en) if (!e.dead && ['fox', 'pot', 'scare'].includes(e.k)) { const q = (e.x - s.x) * d, dy = e.y - e.h / 2 - s.y; if (q > 0 && q < bd && Math.abs(dy) < 30) { b = dy; bd = q } }
    if (boss && boss.on && (boss.x - s.x) * d > 0 && Math.abs(boss.y - 20 - s.y) < 40) b = boss.y - 20 - s.y;
    s.vy = lerp(s.vy, b == null ? 0 : clamp(b * 5, -90, 90), 1 - Math.exp(-9 * dt)); if (Math.random() < dt * (s.k === 'big' ? 70 : 38)) part(s.x - d * 5, s.y, 1, {c: FC, v0: 3, v1: 22, s: s.k === 'big' ? 3 : 2});
  } else { s.vx *= Math.exp(-2.2 * dt); s.r = 9 + s.t * 16 }
  s.x += s.vx * dt; s.y += s.vy * dt;
  if (solidAt(s.x + d * 4, s.y)) { s.life = 0; if (s.k !== 'net') { part(s.x, s.y, 8, {c: FC, v1: 80}); Snd.sfx('land') } return }
  for (const e of en) {
    if (e.dead || e.gone || s.hit.has(e) || s.life <= 0 || !['fox', 'pot', 'scare', 'blue'].includes(e.k) || !near(e, s.x, s.y, s.r, s.r)) continue; s.hit.add(e);
    if (s.k === 'net') { if (e.bound > 0) continue; if (e.k === 'scare') { e.wob = 0.4; e.bound = 3; Snd.sfx('bind'); continue } bind(e, s); s.life = Math.min(s.life, 0.05); break }
    if (e.k === 'blue') {
      if (e.bound > 0) { beaten(e, 'fire', d, 150); s.life = s.k === 'big' ? s.life : 0; if (H.on === e) H.on = null; continue }
      e.fat = 1; e.rush = 1.5; s.life = 0; Snd.sfx('eat'); pop(e.x, e.y - 20, '냠!', '#7fd0ff'); part(e.x, e.y - 6, 8, {c: BC, v1: 70}); break;
    }
    if (e.k === 'pot' && e.pot && e.bound <= 0) {
      if (s.k === 'big') { e.pot = false; e.st = 0; e.t = 0; Snd.sfx('clang'); pop(e.x, e.y - 30, '솥뚜껑이 날아갔다!', '#dfe8ff'); parts.push({x: e.x, y: e.y - 14, vx: d * 80, vy: -200, t: 0, life: 1, g: 600, k: 'lid'}); hs = 0.06; shake = 3; s.life = 0; break }
      if (e.dir === -d) { s.life = 0; Snd.sfx('clang'); e.st = 0.25; e.x += d * 2; part(s.x, s.y, 6, {c: ['#fff8ec', '#8b8ca8', '#ffbd55'], v1: 110}); pop(e.x, e.y - 28, '텅!', '#dfe8ff'); break }
    }
    const c = e.bound > 0; beaten(e, 'fire', d, e.k === 'scare' ? 50 : c ? 200 : 100); if (s.k !== 'big') { s.life = 0; break }
  }
  if (s.k === 'net') for (const f of shots) if (f.k === 'bfire' && f.life > 0 && Math.hypot(f.x - s.x, f.y - s.y) < s.r + 8) { f.life = 0; Snd.sfx('bind'); H.mp = Math.min(100, H.mp + 12); prank('net', f.x, f.y - 8, 40); part(f.x, f.y, 8, {c: NC}); toss(f.x, f.y, 1) }
  if (boss && boss.on && !s.hit.has(boss) && s.life > 0 && Math.abs(boss.x - s.x) < 20 + s.r && s.y > boss.y - 44 - s.r && s.y < boss.y + 4) { s.hit.add(boss); bossHit(s) }
}

// ───────── 구미호
function startBoss() {
  lock = true; boss = {x: ARR - 70, y: -60, vx: 0, vy: 0, dir: -1, tails: 9, st: 'enter', t: 0, inv: 0, on: false, bound: 0, resist: 0, last: '', w: 14, h: 34, burn: [], fl: 0, mode: 'leap', n: 0};
  Snd.music('boss'); banner('구미호', '하늘 문서를 품은 여우');
}
const fast = () => boss.tails > 6 ? 0 : boss.tails > 3 ? 1 : 2;
function bossGo(st) { boss.st = st; boss.t = 0; boss.n = 0 }
function bossPick() {
  const p = fast(), o = p === 0 ? ['hop', 'hop', 'spit'] : p === 1 ? ['hop', 'spit', 'dash'] : ['hop', 'spit', 'dash', 'rain']; let c; do c = o[Math.random() * o.length | 0]; while (c === boss.last && (c !== 'hop' || p > 0)); boss.last = c; boss.dir = sgn(H.x - boss.x); bossGo(c + '0'); if (c === 'dash') Snd.sfx('warn');
}
function bossHit(s) {
  const b = boss, d = sgn(s.vx);
  if (s.k === 'net') {
    s.life = 0; if (b.tails <= 0) { winBoss(); return }
    if (b.resist > 0 || b.st.startsWith('dash1')) { pop(b.x, b.y - 58, '아직 안 묶여요', '#fff2a8'); Snd.sfx('clang'); return }
    b.bound = 1.8; b.resist = 6; b.vx = 0; Snd.sfx('bind'); part(b.x, b.y - 20, 16, {c: NC, v1: 120}); prank('net', b.x, b.y - 58, 80); hs = 0.05; return;
  }
  if (b.tails <= 0) { part(s.x, s.y, 6, {c: FC}); s.life = 0; if (b.inv <= 0) { b.inv = 1; pop(b.x, b.y - 46, '금사망으로 묶어요!', '#fff2a8') } return }
  if (s.k !== 'big') s.life = 0; if (b.inv > 0) { part(s.x, s.y, 4, {c: FC}); return }
  let n = s.k === 'big' ? 2 : 1; if (b.bound > 0) { n++; b.bound = 0.12 } n = Math.min(n, b.tails);
  for (let i = 0; i < n; i++) { b.tails--; b.burn.push({i: b.tails, t: 0}) }
  b.inv = 0.55; b.fl = 0.1; hs = 0.075; shake = 4; Snd.sfx('tail'); Snd.sfx('yelp'); ring(b.x, b.y - 22, 34, '#fff3a8'); part(b.x - b.dir * 14, b.y - 30, 22, {c: FC, v1: 160, g: 120}); prank('fire', b.x, b.y - 60, 150 * n); if (b.tails % 3 === 0) toss(b.x, b.y - 24, 3);
  if (b.tails === 6 || b.tails === 3) { spawn({k: 'peach', x: clamp(b.x - d * 90, ARL + 40, ARR - 40), y: GY}); }
  if (b.tails <= 0) { b.bound = 0; bossGo('tired'); b.vy = -200; shots = shots.filter(q => q.k !== 'bfire'); pop(b.x, b.y - 70, '꼬리가 다 탔다!', '#ffe07a', true); shake = 6 }
}
function spit(vx, vy, g = 300, x = boss.x + boss.dir * 18, y = boss.y - 26) { shots.push({k: 'bfire', x, y, vx, vy, g, t: 0, life: 4, r: 5, hit: new Set()}) }
function stepBoss(dt) {
  const b = boss, p = fast(), wait = [0.75, 0.55, 0.4][p]; b.t += dt; b.inv -= dt; b.fl -= dt; b.resist -= dt; for (const q of b.burn) q.t += dt; b.burn = b.burn.filter(q => q.t < 0.7);
  if (b.st === 'won') { b.mode = 'tired'; b.vy = Math.min(320, b.vy + 800 * dt); if (moveY(b, b.vy * dt) === 1) b.vy = 0; return }
  if (b.bound > 0) { b.bound -= dt; b.mode = 'dizzy'; b.vy = Math.min(320, b.vy + 800 * dt); if (moveY(b, b.vy * dt) === 1) b.vy = 0; if (b.bound <= 0) { if (b.inv <= 0) pop(b.x, b.y - 58, '그물을 찢었다!', '#ffc2cd'); part(b.x, b.y - 20, 16, {c: NC, v1: 140}); bossGo('rest') } return }
  const air = b.st === 'rain1' || b.st === 'rain2'; if (!air) b.vy = Math.min(420, b.vy + 820 * dt);
  const wx = b.vx * dt; b.x = clamp(b.x + wx, ARL + 24, ARR - 24); const wall = b.x <= ARL + 24.01 || b.x >= ARR - 24.01, g = moveY(b, b.vy * dt) === 1; const vy0 = b.vy; if (g) b.vy = 0;
  const land = () => { shake = Math.max(shake, 4); Snd.sfx('thud'); dust(b.x - 16, b.y, 7); dust(b.x + 16, b.y, 7) };
  switch (b.st) {
    case 'enter': b.mode = 'leap'; if (g) { land(); bossGo('roar') } break;
    case 'roar': b.mode = 'cast'; b.vx = 0; if (b.t > 1.1) { b.on = true; bossPick() } break;
    case 'rest': b.vx = 0; b.mode = 'idle'; b.dir = sgn(H.x - b.x); if (b.t > wait) bossPick(); break;
    case 'hop0': b.mode = 'crouch'; b.vx = 0; if (b.t > [0.5, 0.42, 0.34][p]) { b.vy = -330; const at = 0.81; b.vx = clamp((H.x - b.x) / at, -170, 170); bossGo('hop1'); Snd.sfx('jump') } break;
    case 'hop1': b.mode = 'leap'; if (g && b.t > 0.1) { b.vx = 0; land(); if (p >= 1) { for (const s of [-1, 1]) spit(s * 95, -110, 420, b.x + s * 20, b.y - 8) } if (p === 2 && b.n++ < 0) {} bossGo('rest') } break;
    case 'spit0': b.mode = 'crouch'; b.vx = 0; if (b.t > 0.5) { bossGo('spit1') } break;
    case 'spit1': b.mode = 'cast'; { const N = [3, 4, 5][p]; if (b.n < N && b.t > b.n * 0.16) { const f = b.n / (N - 1); spit(b.dir * lerp(60, Math.max(120, Math.abs(H.x - b.x) * 0.95), f), lerp(-215, -170, f), 300); b.n++; Snd.sfx('fire') } if (b.t > N * 0.16 + 0.35) bossGo('rest') } break;
    case 'dash0': b.mode = 'crouch'; b.vx = 0; b.jit = 1; if (Math.random() < dt * 30) dust(b.x - b.dir * 18, b.y, 1); if (b.t > [0.7, 0.7, 0.55][p]) { bossGo('dash1'); b.vx = b.dir * 265; b.jit = 0; Snd.sfx('dash') } break;
    case 'dash1': b.mode = 'dash'; if (Math.random() < dt * 40) dust(b.x - b.dir * 16, b.y, 1); if (wall) { b.vx = -b.dir * 60; b.vy = -170; land(); shake = 6; bossGo('dizzy'); pop(b.x, b.y - 58, '쿵!', '#ffe07a', true) } break;
    case 'dizzy': b.mode = 'dizzy'; if (g) b.vx = 0; if (b.t > 1.5) bossGo('rest'); break;
    case 'rain0': b.mode = 'crouch'; b.vx = 0; if (b.t > 0.45) { bossGo('rain1'); b.vy = 0; Snd.sfx('jump') } break;
    case 'rain1': b.mode = 'leap'; b.vy = (GY - Math.min(92, VH * 0.45) - b.y) * 5; b.vx = clamp(((ARL + ARR) / 2 - b.x) * 3, -190, 190); if (b.t > 0.8) { b.vy = 0; b.vx = 0; bossGo('rain2'); b.cols = []; const n = 6, gap = (ARR - ARL - 60) / n, safe = Math.random() * n | 0; for (let i = 0; i < n; i++) if (i !== safe) b.cols.push({x: ARL + 30 + gap * (i + 0.5) + rnd(-8, 8), t: 0.65 + rnd(0, 0.5)}); Snd.sfx('warn') } break;
    case 'rain2': b.mode = 'cast'; b.vy = Math.cos(b.t * 4) * 14; for (const c of b.cols) if (!c.done && b.t > c.t) { c.done = 1; spit(0, 60, 420, c.x, camY - 6); Snd.sfx('fire') } if (b.t > 1.9) { b.cols = null; b.vy = 60; bossGo('hop1') } break;
    case 'tired': b.mode = 'tired'; b.dir = -sgn(H.x - b.x); if (g && b.t > 0.4) { b.vx = b.dir * 46; if (wall) { b.vx = -b.dir * 100; b.vy = -235; } } if (b.t > 12) { b.tails = 2; pop(b.x, b.y - 60, '꼬리가 다시 돋았다!', '#ffc2cd'); Snd.sfx('warn'); bossGo('rest') } break;
  }
  if (b.on && !H.dead && !winT && Math.abs(b.x - H.x) < 20 && H.y > b.y - 34 && H.y - 24 < b.y) {
    if (H.vy > 60 && H.y < b.y - 18) { H.vy = K.jump ? -310 : -240; H.cut = !K.jump; Snd.sfx('stomp'); part(H.x, H.y, 6, {c: DC}) } else if (b.st !== 'tired' && b.st !== 'dizzy') hurt(sgn(H.x - b.x) || 1);
  }
}
function winBoss() {
  const b = boss; b.st = 'won'; b.on = false; b.vx = 0; winT = 0.01; slowT = 0.9; hs = 0.12; shake = 7; flash = 0.2; shots = []; Snd.music(null); Snd.sfx('jing'); prank('net', b.x, b.y - 50, 500);
  part(b.x, b.y - 20, 40, {c: NC, v1: 190, g: 60, l1: 1}); ring(b.x, b.y - 20, 60, '#fff2a8'); stat.time = runT; scrollIt = {x: b.x, y: b.y - 40, t: 0};
}
function banner(a, b) { bannerS = [a, b]; bannerT = 2.2 }

// ───────── 한 걸음
function step(dt) {
  time += dt; if (state === 'play' && !winT && !H.dead) runT += dt;
  shake = Math.max(0, shake - 14 * dt); flash -= dt; bannerT -= dt;
  if (hs > 0) { hs -= dt; return }
  stepHero(dt); for (const e of en) stepEn(e, dt); en = en.filter(e => !e.gone && !(e.dead > 1.4));
  for (const s of shots) stepShot(s, dt); shots = shots.filter(s => s.life > 0 && s.y < 320);
  for (const q of parts) { q.t += dt; q.vy += (q.g || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt } parts = parts.filter(q => q.t < q.life);
  for (const q of pops) q.t += dt; pops = pops.filter(q => q.t < (q.big ? 1.1 : 0.9));
  if (boss) stepBoss(dt); else if (H.x > ARL + 40 && !H.dead) startBoss();
  for (let i = 0; i < lanterns.length; i++) { const l = lanterns[i]; if (!l.on && H.x > l.x - 14 && H.x < l.x + 110 && !H.dead) { l.on = true; cp = Math.max(cp, i); saved = {score: stat.score, coin: stat.coin}; H.hp = Math.min(MAXHP, H.hp + 1); H.mp = 100; Snd.sfx('lamp'); pop(l.x, l.y - 52, '등불을 켰어요', '#ffe07a', true); part(l.x, l.y - 28, 18, {c: FC, v1: 80}) } }
  hint = null; if (state === 'play' && !lock && bannerT < 0.3) for (const s of signs) if (Math.abs(H.x - s.x) < 62) { hint = s; break }
  if (winT) { winT += dt; if (scrollIt) { const s = scrollIt; s.t += dt; const k = clamp((s.t - 0.7) / 1.1, 0, 1), e = k * k * (3 - 2 * k); s.y = lerp(boss.y - 54 - Math.min(1, s.t) * 14, H.y - 58, e); s.x = lerp(boss.x, H.x, e); if (k >= 1 && !s.got) { s.got = 1; Snd.sfx('win'); part(s.x, s.y, 26, {c: NC, v1: 130, l1: 0.9}) } } if (winT > 3.4 && state === 'play') showWin() }
  if (loseT) { loseT += dt; if (loseT > 1.5 && state === 'play') showLose() }
  camera(dt);
}
function camTarget() {
  const mY = LH * T - VH; if (H.g || H.y > camG) camG = H.y; let x = H.x + H.dir * VW * 0.07 - VW / 2, y = Math.min(mY, camG - VH * 0.66); if (H.y > GY + 2) y = mY; if (H.y - 44 < y + VH * 0.1) y = H.y - 44 - VH * 0.1;
  if (lock) { const w = ARR - ARL; x = VW >= w ? (ARL + ARR) / 2 - VW / 2 : clamp(H.x + (boss && !winT ? clamp((boss.x - H.x) * 0.5, -VW * 0.32, VW * 0.32) : 0) - VW / 2, ARL, ARR - VW); y = mY }
  return [clamp(x, 0, LW * T - VW), Math.max(Math.min(-50, mY), y)];
}
function camSnap() { camG = H.y; [camX, camY] = camTarget() }
function camera(dt) { const [x, y] = camTarget(); camX = lerp(camX, x, 1 - Math.exp(-(lock ? 5 : 6.5) * dt)); camY = lerp(camY, y, 1 - Math.exp(-5 * dt)); const d = H.x - camX; if (!lock) { if (d < 50) camX = Math.max(0, H.x - 50); if (d > VW - 50) camX = H.x - VW + 50 } }

// ───────── 그리기
const hexL = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join()})` };
const SKY = [['#a9c3f2', '#1f2150'], ['#c3cdf4', '#2c2b63'], ['#dcd2ee', '#3f3879'], ['#f2d3de', '#5a478c'], ['#fddccb', '#7a5a9c'], ['#ffe9cc', '#a274ac']];
const HL = {};
function hill(nm, n) { // 낮과 밤 산을 섞은 그림을 미리 만들어 둠
  const q = Math.round(n * 16), id = nm + q; if (HL[id]) return HL[id]; const a = AT[nm + '_d'], b = AT[nm + '_n'], k = HL[id] = document.createElement('canvas'); k.width = a[2]; k.height = a[3]; const g = k.getContext('2d');
  if (q < 16) g.drawImage(img, a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]); g.globalAlpha = q / 16; if (q) g.drawImage(img, b[0], b[1], b[2], b[3], 0, 0, b[2], b[3]); return k;
}
function drawBack() {
  const n = nightAt(camX + VW / 2), bh = VH * 0.72 / SKY.length; for (let i = 0; i < SKY.length; i++) { cx.fillStyle = hexL(SKY[i][0], SKY[i][1], n); cx.fillRect(0, snap(i * bh), VW, i === SKY.length - 1 ? VH : bh + 1) }
  if (n > 0.3) { cx.fillStyle = '#fff6d8'; for (let i = 0; i < 46; i++) { const x = (i * 97.3 + 31) % 520, y = (i * 53.7) % (VH * 0.5); if (x > VW) continue; cx.globalAlpha = (n - 0.3) * (0.5 + 0.5 * Math.sin(time * 1.6 + i * 2)); cx.fillRect(Math.round(x), Math.round(y), i % 5 ? 1 : 2, i % 5 ? 1 : 2) } cx.globalAlpha = 1 }
  spr('moon', VW * 0.7 - camX * 0.012 + 20, 48 + (1 - n) * 14, 26, 26, {alpha: 0.35 + 0.65 * n});
  const off = (LH * T - VH) - camY, L = (nm, par, yy) => { const a = AT[nm + '_d'], w = a[2], h = a[3], x0 = -((camX * par) % w), y = snap(yy + off * (0.25 + par * 0.6)), k = hill(nm, n); for (let x = x0 - w; x < VW; x += w) { if (x + w < 0) continue; cx.drawImage(k, snap(x), y) } return y + h };
  L('far', 0.08, VH - 196); L('mid', 0.18, VH - 158); const b = L('near', 0.34, VH - 116); cx.fillStyle = hexL('#6d8fa6', '#33335e', n); cx.fillRect(0, b - 0.5, VW, VH);
}
const GL = {};
function glow(x, y, r, c, a) { let k = GL[c]; if (!k) { k = GL[c] = document.createElement('canvas'); k.width = k.height = 48; const g = k.getContext('2d'), q = g.createRadialGradient(24, 24, 0, 24, 24, 24); q.addColorStop(0, c); q.addColorStop(1, c.replace(/,1\)$/, ',0)')); g.fillStyle = q; g.fillRect(0, 0, 48, 48) } cx.globalAlpha = a; cx.drawImage(k, x - r, y - r, r * 2, r * 2); cx.globalAlpha = 1 }
function drawHero(X, Y) {
  const h = H; if (h.inv > 0 && h.hurt <= 0 && !h.dead && Math.floor(time * 16) % 2) return; let f; const run = Math.floor(h.run) % 6;
  if (h.dead) f = h.g ? 'sad' : 'hurt'; else if (h.hurt > 0) f = 'hurt'; else if (winT > 1.2 && h.g) f = Math.floor(time * 5) % 2 ? 'happy1' : 'happy0';
  else if (h.cast > 0 && h.castK === 'net') f = 'net'; else if (h.cast > 0) f = !h.g ? 'air' : Math.abs(h.vx) > 30 ? 'runc' + run : h.cast > 0.17 ? 'cast0' : 'cast1';
  else if (!h.g) f = h.vy < 20 ? 'jump' : 'fall' + (Math.floor(time * 10) % 2); else if (Math.abs(h.vx) > 14) f = 'run' + run; else if (h.sqy < 0.93) f = 'duck'; else f = h.idle % 3.1 > 2.95 ? 'blink' : Math.floor(h.idle * 2.2) % 2 ? 'idle1' : 'idle0';
  const cg = h.chg > 0.3, full = h.chg >= 0.75; if (cg) glow(X + h.dir * 8, Y - 14, full ? 30 : 18, 'rgba(255,170,70,1)', full ? 0.55 + 0.2 * Math.sin(time * 26) : 0.35);
  spr(f, X, Y, 21.5, 41, {flip: h.dir < 0, sx: h.sqx, sy: h.sqy, white: full && Math.floor(time * 14) % 4 === 0});
}
function drawEn(e) {
  const X = e.x - camX, Y = e.y - camY; if (X < -70 || X > VW + 70) return;
  const fl = e.dir < 0;
  switch (e.k) {
    case 'coin': spr('coin' + Math.floor((time * 7 + e.x0 * 0.05) % 4), X, Y - 6 + (e.fall ? 0 : Math.sin(time * 3 + e.x0 * 0.06) * 1.5), 8, 8); break;
    case 'peach': spr('peach', X, Y + Math.sin(time * 2.5) * 1.5 - 1, 10, 18); break;
    case 'thorn': spr('thorn', X, Y, 8, 12); break;
    case 'cloud': spr('cloud', X, Y, 28, 9); break;
    case 'scare': if (e.dead) spr('scareX', X, Y - 14, 15, 17, {rot: e.rot}); else { spr('scare', X, Y, 15, 31, {rot: e.wob > 0 ? Math.sin(e.wob * 40) * 0.12 : 0}); if (e.bound > 0) spr('wrap', X, Y - 15, 17, 15) } break;
    case 'blue': { if (e.dead) { spr('blue0', X, Y - 6, 7, 7, {rot: e.rot}); break } const k = (e.fat ? 1.5 : 1.12) + Math.sin(time * 9) * 0.04; if (e.bound > 0) { spr('blue' + (Math.floor(time * 5) % 2), X, Y - 6, 7, 7); const a = e.bound < 1.2 && Math.floor(time * 12) % 2; if (!a) spr('wrapS', X, Y - 6, 12, 12) } else { glow(X, Y - 6, 20, 'rgba(120,190,255,1)', 0.4); spr('blue' + (Math.floor(time * 8) % 2), X, Y - 6, 7, 7, {sx: k, sy: k, flip: H.x < e.x}) } break }
    default: {
      if (e.dead) { spr('foxsoot', X, Y - 12, 16, 18, {rot: e.rot, flip: fl}); break }
      const g = Math.abs(e.vx) > 4 ? Math.floor(e.t * 9) % 4 : 0, f = e.bound > 0 ? 'foxhit' : e.st === 2 && e.k !== 'pot' || (e.k === 'pot' && !e.pot && e.st === 2) ? 'foxjump' : (e.pot ? 'pot' : 'fox') + g; const cr = !e.pot && e.st === 1;
      spr(f, X + (e.bound > 0 && e.bound < 0.8 ? Math.sin(time * 60) : 0), Y, 16, 31, {flip: fl, sx: cr ? 1.12 : 1, sy: cr ? 0.84 : 1}); if (e.bound > 0) spr('wrap', X + (fl ? 1 : -1), Y - 13, 17, 15);
    }
  }
}
function drawBoss() {
  const b = boss, X = b.x - camX + (b.jit && b.st === 'dash0' ? Math.sin(time * 70) * 1.2 : 0), Y = b.y - camY, f = b.dir < 0, w = b.fl > 0, sw = [0, 1, 2, 1], an = i => sw[Math.floor(time * (b.mode === 'dizzy' ? 9 : 4.5) + i * 1.7) % 4];
  const by = b.mode === 'crouch' || b.mode === 'tired' ? 3 : b.mode === 'idle' ? Math.sin(time * 5) * 0.8 : 0;
  // 몸 기준점(30,51), 꼬리 밑동은 몸의 (16,37)
  const tx = X + (f ? 1 : -1) * 13, ty = Y - 15 + by * 0.6;
  for (const i of [8, 0, 7, 1, 6, 2, 5, 3, 4]) { const q = b.burn.find(z => z.i === i); if (i < b.tails) spr(`t${i}_${an(i)}`, tx, ty, 60, 62, {flip: f, white: w}); else if (q) { spr(`t${i}_1`, tx, ty, 60, 62, {flip: f, white: q.t < 0.08, black: q.t >= 0.08, alpha: 1 - q.t / 0.7}); if (Math.random() < 0.4) { const a = (186 - i * 16.5) * Math.PI / 180, r = rnd(10, 40); part(b.x + (f ? 1 : -1) * (-13 + Math.cos(a) * r) * 1, b.y - 15 - Math.sin(a) * r, 1, {c: FC, v0: 4, v1: 20, vy: -20}) } } }
  spr('b_' + b.mode, X, Y, 30, 51, {flip: f, white: w, sy: b.mode === 'idle' ? 1 + Math.sin(time * 5) * 0.015 : 1}); if (b.bound > 0 || b.st === 'won') spr('wrapB', X, Y - 24, 34, 29);
  if (b.cols) for (const c of b.cols) if (!c.done) { const x = c.x - camX; cx.fillStyle = '#7fd0ff'; cx.globalAlpha = 0.25 + 0.2 * Math.sin(time * 24); cx.fillRect(x - 6, 0, 12, GY - camY); cx.globalAlpha = 1; txt('!', x, GY - camY - 6, '#e6fbff') }
}
function drawHint() {
  const g = cx; if (hint) { const l = touchUI ? hint.tt : hint.t; g.font = '400 12px G11,sans-serif'; const w = Math.ceil(Math.max(...l.map(s => g.measureText(s).width))) + 16, hh = l.length * 16 + 8; let x = clamp(hint.x - camX - w / 2, 4, VW - w - 4), y = Math.max(34, hint.y - camY - 44 - hh); x = Math.round(x); y = Math.round(y); g.fillStyle = INK; g.fillRect(x + 1, y, w - 2, hh); g.fillRect(x, y + 1, w, hh - 2); g.fillStyle = '#fff6e4'; g.fillRect(x + 2, y + 2, w - 4, hh - 4); l.forEach((s, i) => txt(s, x + w / 2, y + 16 + i * 16, '#33233a', {line: false, bold: false})) }
}
function render() {
  const g = cx; g.setTransform(S, 0, 0, S, 0, 0); g.imageSmoothingEnabled = false; const cx0 = camX, cy0 = camY; if (shake > 0) { camX += rnd(-1, 1) * shake * 0.6; camY += rnd(-1, 1) * shake * 0.6 } camX = snap(camX); camY = snap(camY);
  drawBack();
  for (let c = Math.max(0, Math.floor(camX / 256)); c * 256 < camX + VW && c < chunks.length; c++) g.drawImage(chunks[c], snap(c * 256 - camX), snap(-60 - camY));
  if (camX + VW > LW * T) { g.fillStyle = '#33335e'; g.fillRect(LW * T - camX, GY - camY, VW, VH) }
  for (const s of signs) spr('sign', s.x - camX, s.y - camY, 14, 28);
  for (const l of lanterns) { if (l.on) glow(l.x - camX, l.y - camY - 27, 46, 'rgba(255,205,110,1)', 0.5 + 0.06 * Math.sin(time * 7)); spr(l.on ? 'lan1' : 'lan0', l.x - camX, l.y - camY, 15, 43) }
  if (lock && !winT) for (const x of [ARL - 2, ARR + 2]) for (let y = 0; y < 7; y++) spr('blue' + (Math.floor(time * 8 + y) % 2), x - camX + Math.sin(time * 4 + y) * 2, GY - camY - 8 - y * 17, 7, 7, {alpha: 0.75});
  for (const e of en) if (e.k === 'cloud' || e.k === 'thorn') drawEn(e); for (const e of en) if (e.k !== 'cloud' && e.k !== 'thorn' && !e.dead) drawEn(e);
  drawHint();
  if (boss) drawBoss(); drawHero(H.x - camX, H.y - camY); for (const e of en) if (e.dead) drawEn(e);
  for (const s of shots) { const X = s.x - camX, Y = s.y - camY, f = s.vx < 0; if (s.k === 'fire') { glow(X, Y, 16, 'rgba(255,170,80,1)', 0.4); spr('fire' + (Math.floor(s.t * 14) % 2), X, Y, 7, 7.5, {flip: f, rot: (f ? -1 : 1) * 1.2, sx: 1.05, sy: 1.15}) } else if (s.k === 'big') { glow(X, Y, 34, 'rgba(255,160,70,1)', 0.5); spr('big' + (Math.floor(s.t * 14) % 2), X, Y, 25, 14, {flip: f}) } else if (s.k === 'net') { const k = 0.7 + s.t * 1.2; spr('netf' + (Math.floor(s.t * 12) % 2), X, Y, 13, 15, {flip: f, sx: k, sy: k, alpha: clamp(s.life * 6, 0, 1)}) } else { glow(X, Y, 16, 'rgba(120,190,255,1)', 0.4); spr('blue' + (Math.floor(s.t * 10) % 2), X, Y, 7, 7) } }
  for (const d of decoF) { const X = d.x - camX; if (X > -20 && X < VW + 20) spr(d.n, X, d.y - camY + 2, 6, 12) }
  for (const q of parts) { const X = q.x - camX, Y = q.y - camY, k = q.t / q.life; if (q.k === 'ring') { g.strokeStyle = q.c; g.globalAlpha = 1 - k; g.lineWidth = 2.5 * (1 - k) + 0.5; g.beginPath(); g.arc(X, Y, q.r * (0.35 + 0.65 * Math.sqrt(k)), 0, 6.283); g.stroke(); g.globalAlpha = 1 } else if (q.k === 'lid') { g.save(); g.translate(X, Y); g.rotate(q.t * 12); g.fillStyle = INK; g.fillRect(-9, -3, 18, 6); g.fillStyle = '#5a5a72'; g.fillRect(-8, -2, 16, 4); g.fillStyle = '#8b8ca8'; g.fillRect(-8, -2, 16, 1); g.restore() } else { const z = Math.max(1, Math.round(q.s * (1 - k * 0.6))); g.fillStyle = q.c; g.fillRect(snap(X - z / 2), snap(Y - z / 2), z, z) } }
  if (scrollIt) { glow(scrollIt.x - camX, scrollIt.y - camY, 40, 'rgba(255,235,150,1)', 0.6); spr('scroll', scrollIt.x - camX, scrollIt.y - camY + Math.sin(time * 4), 15, 12) }
  for (const q of pops) { const y = q.y - camY - 16 * Math.min(1, q.t * 3) - q.t * 4; const hw = q.s.length * 6; txt(q.s, clamp(q.x - camX, hw + 2, VW - hw - 2), Math.max(14, y), q.c, {size: q.big ? 24 : 12, alpha: clamp((q.big ? 1.1 : 0.9) * 4 - q.t * 4, 0, 1)}) }
  camX = cx0; camY = cy0;
  if (flash > 0) { g.fillStyle = '#fff8ec'; g.globalAlpha = clamp(flash * 3, 0, 0.45); g.fillRect(0, 0, VW, VH); g.globalAlpha = 1 }
  if (state !== 'title' && state !== 'load') hud();
}
let safeL = 0, safeR = 0, safeT = 0;
function hud() {
  const g = cx, x0 = 7 + safeL, y0 = 6 + safeT, h = H; for (let i = 0; i < MAXHP; i++) spr(i < h.hp ? 'heart' : 'heart0', x0 + i * 13, y0 + (h.hp === 1 && i === 0 ? Math.sin(time * 10) : 0), 0, 0);
  const jx = h.empty > 0 ? Math.sin(time * 60) * 1.5 : 0, bx = snap(x0 + jx), by = y0 + 15; g.fillStyle = INK; g.fillRect(bx, by, 66, 8); g.fillStyle = '#4a4a80'; g.fillRect(bx + 1, by + 1, 64, 6); const w = Math.round(64 * h.mp / 100); g.fillStyle = h.empty > 0 ? '#ff7f8e' : '#6fc8ff'; g.fillRect(bx + 1, by + 1, w, 6); g.fillStyle = '#d6f3ff'; g.fillRect(bx + 1, by + 2, w, 1); txt('도력', x0 + 70, by + 9, '#d6f3ff', {align: 'left'});
  spr('coin0', x0 + 6, y0 + 34, 8, 8); txt(String(stat.coin), x0 + 15, y0 + 38, '#ffe58a', {align: 'left'}); txt(String(stat.score), x0 + 44, y0 + 38, '#fff8ec', {align: 'left'});
  if (h.mult > 1 && h.comboT > 0) { txt('×' + h.mult, x0 + 8, y0 + 62, '#ffe07a', {size: 24, align: 'left'}); g.fillStyle = INK; g.fillRect(x0, y0 + 67, 34, 4); g.fillStyle = '#ffd24a'; g.fillRect(x0 + 1, y0 + 68, 32 * h.comboT / 3, 2) }
  if (boss && !winT) { const n = 9, W = n * 11, X = Math.round(VW / 2 - W / 2 + (VW < 300 ? 12 : 0)), Y = safeT + (VW < 300 ? 50 : 20); txt('구미호', X + W / 2, Y - 4, '#ffd0de'); for (let i = 0; i < n; i++) { g.fillStyle = INK; g.fillRect(X + i * 11, Y, 10, 9); g.fillStyle = i < boss.tails ? '#ffb4c8' : '#4b3a46'; g.fillRect(X + i * 11 + 1, Y + 1, 8, 7); if (i < boss.tails) { g.fillStyle = '#fff6f0'; g.fillRect(X + i * 11 + 1, Y + 1, 8, 2) } } if (boss.st === 'tired' && Math.floor(time * 4) % 2) txt('지금! 금사망으로 묶어요', VW / 2, Y + 26, '#fff2a8') }
  if (boss && !winT) { const X = boss.x - camX; if (X < -14 || X > VW + 14) txt(X < 0 ? '◀' : '▶', X < 0 ? 10 : VW - 10, clamp(boss.y - camY - 20, 60, VH - 20), '#ffb4c8') }
  if (bannerT > 0) { const a = clamp(Math.min(bannerT * 2, (2.2 - bannerT) * 4), 0, 1), y = Math.round(VH * 0.38); g.globalAlpha = a * 0.72; g.fillStyle = INK; g.fillRect(0, y - 26, VW, 50); g.globalAlpha = 1; txt(bannerS[0], VW / 2, y + 1, '#ffe07a', {size: 24, alpha: a}); txt(bannerS[1], VW / 2, y + 18, '#fff8ec', {alpha: a, bold: false}) }
}

// ───────── 화면 크기
let qual = 1, slowF = 0, slowT0 = 0, slowN = 0; // 기기가 느리면 qual을 낮춰 더 작은 판에 그려요
function resize() {
  const port = innerHeight > innerWidth; document.documentElement.classList.toggle('port', port); const st = $('stage'), w = st.clientWidth, h = st.clientHeight, d = Math.min(3, devicePixelRatio || 1, Math.max(1, Math.sqrt(2.6e6 / (w * h || 1)))); if (!w || !h) return;
  let W = Math.round(w * d), Hh = Math.round(h * d), s = port ? Math.max(1, Math.round(W / 288)) : Math.max(1, Math.floor(Hh / 178)); if (!port && W / s > 540) s = Math.ceil(W / 540);
  while (s > 1 && Hh / s < 150) s--;
  VW = W / s; VH = Hh / s; S = Math.max(1, Math.round(s * qual)); cv.width = Math.round(VW * S); cv.height = Math.round(VH * S);
  const cs = getComputedStyle($('dpad')), l = parseFloat(cs.left) || 0; safeL = touchUI && !port ? Math.max(0, l - 14) * d / s : 0; safeT = port ? Math.max(0, (parseFloat(getComputedStyle($('top')).top) || 8) - 8) * d / s : 0;
  if (H) { camSnap(); if (state !== 'load') render() }
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));

// ───────── 창
function show(id) { for (const o of document.querySelectorAll('.ov')) o.hidden = o.id !== id; uiT = 0; $('bPause').hidden = !!id }
function keysHelp() {
  const a = touchUI ? [['◀ ▶', '달리기'], ['점프', '길게 누르면 높이'], ['화부', '불덩이, 꾹 누르면 큰 화부'], ['금사망', '묶기']] : [['← →', '달리기'], ['스페이스', '점프, 길게 누르면 높이'], ['Z', '화부, 꾹 누르면 큰 화부'], ['X', '금사망으로 묶기']];
  $('keys').innerHTML = $('keys2').innerHTML = a.map(([k, v]) => `<b>${k}</b><span>${v}</span>`).join('');
}
function start(from) { Snd.init(); reset(from); if (from < 0) { runT = 0 } state = 'play'; show(null); last = 0; Snd.music('stage'); if (from < 0) banner('서장 · 여우의 구슬', '산속 절로 가요'); if (document.activeElement) document.activeElement.blur() }
function pause() { if (state !== 'play' || winT || loseT) return; state = 'pause'; clearInput(); show('ovPause'); Snd.suspend() }
function resume() { if (state !== 'pause') return; state = 'play'; show(null); last = 0; Snd.init(); if (document.activeElement) document.activeElement.blur() }
const mmss = t => `${Math.floor(t / 60)}분 ${String(Math.floor(t % 60)).padStart(2, '0')}초`;
const STAR = 6000;
function showLose() { state = 'lose'; show('ovLose'); $('bRetry').textContent = cp >= 0 ? '마지막 등불에서 다시' : '다시 하기'; $('bRestart2').hidden = cp < 0; $('loseTip').textContent = boss ? (boss.tails > 6 ? '구미호가 웅크리면 곧 뛰어올라요. 옆으로 비켜서 화부를 던져요.' : '땅을 박차면 뛰어넘어요. 벽에 부딪혀 어질어질할 때가 기회예요.') : '돌등에 불을 켜 두면 거기서 다시 시작해요.' }
function showWin() {
  state = 'win'; show('ovWin'); const s = 1 + (stat.hits <= 3 && !stat.retry ? 1 : 0) + (stat.score >= STAR ? 1 : 0); $('stars').innerHTML = [1, 2, 3].map(i => i <= s ? '<b>★</b>' : '★').join('');
  const best = +(store.get('jw_act_best') || 0); if (stat.score > best) store.set('jw_act_best', stat.score);
  $('res').innerHTML = [['골탕 점수', stat.score + (stat.score > best && best ? ' 새 기록!' : '')], ['엽전', stat.coin + '닢'], ['걸린 시간', mmss(stat.time)], ['맞은 횟수', stat.hits + '번'], ['최고 연달아 쓰기', '×' + stat.best]].map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('');
  $('starTip').textContent = s === 3 ? '별 셋! 천상 도사의 솜씨예요.' : (stat.score < STAR ? `화부와 금사망을 번갈아 쓰면 점수 배수가 올라요. ${STAR}점이면 별 하나 더!` : '세 번 이하로 맞고 한 번에 깨면 별 하나 더!');
}
function sndBtn() { const on = Snd.toggle(); drawSnd(on) }
function drawSnd(on) { $('bSnd').innerHTML = `<svg width="20" height="18" fill="#2b1d2a"><path d="M1 6h4l5-4v14l-5-4H1z"/>${on ? '<path d="M13 5h2v8h-2zM17 2h2v14h-2z"/>' : '<path d="M12 6l2-2 6 7-2 2zM18 4l2 2-6 7-2-2z"/>'}</svg>`; $('bSnd').setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기') }
$('bSnd').onclick = () => { sndBtn(); $('bSnd').blur() }; $('bPause').onclick = pause; $('bResume').onclick = resume;
$('bStart').onclick = () => start(TEST && Q.has('cp') ? +Q.get('cp') : -1); $('bRestart1').onclick = $('bRestart2').onclick = $('bAgain').onclick = () => start(-1); $('bRetry').onclick = () => { stat.retry++; const s = stat; start(cp); if (cp >= 0) { stat = s; Object.assign(stat, saved) } };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() }); addEventListener('blur', () => { clearInput(); if (!TEST) pause() });

// ───────── 시작
let last = 0, manual = false;
function frame(t) {
  requestAnimationFrame(frame); if (manual) return; const raw = last ? (t - last) / 1000 : 0; let dt = Math.min(0.05, raw); last = t; uiT += dt;
  if (state === 'play' && S > 1) { slowT0 += raw; slowF++; if (slowT0 > 1.6) { if (slowF / slowT0 < 25 && ++slowN > 1) { slowN = 0; qual = qual > 0.5 && S > 2 ? 0.5 : 0.01; resize() } else if (slowF / slowT0 >= 25) slowN = 0; slowT0 = slowF = 0 } } else slowT0 = slowF = 0;
  if (state === 'play' || state === 'title') { if (slowT > 0) { slowT -= dt; dt *= 0.3 } const n = Math.max(1, Math.ceil(dt / 0.0085)); for (let i = 0; i < n; i++) step(dt / n) } else time += dt;
  if (state !== 'load') render();
}
function boot() {
  white = mask('#fffaf0'); black = mask('#3a2a34'); buildLevel(); reset(-1); state = 'title'; touchUI = matchMedia('(pointer:coarse)').matches; document.documentElement.classList.toggle('touch', touchUI); keysHelp(); resize(); $('bPause').hidden = true; drawSnd(Snd.on);
  const b = store.get('jw_act_best'); $('best').textContent = b ? `최고 골탕 점수 ${b}점` : ''; $('bStart').disabled = false; $('bStart').textContent = '시작하기'; requestAnimationFrame(frame);
}
img.onload = () => { const f = document.fonts ? Promise.race([Promise.all([document.fonts.load('12px G11'), document.fonts.load('700 12px G11')]), new Promise(r => setTimeout(r, 4000))]) : Promise.resolve(); f.then(boot, boot) }; img.src = window.ATLAS_SRC;
if (TEST) window.__g = {VERSION, K, P, press, step, render, start, reset, tile, T, ARL, ARR, get H() { return H }, get en() { return en }, get shots() { return shots }, get boss() { return boss }, get state() { return state }, get stat() { return stat }, get runT() { return runT }, get winT() { return winT }, get view() { return {S, qual, VW, VH, camX, camY} }, get lanterns() { return lanterns }, set manual(v) { manual = v }, setCam: camSnap, startBoss};
})();
