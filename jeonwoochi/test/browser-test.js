// 헤드리스 크롬으로 화부(인 맺기) 시제품을 시험해요 (Hand3D로 만든 두 손 좌표 주입 + 실제 카메라 경로)
// 쓰는 법: PW_DIR=<puppeteer-core 와 @sparticuz/chromium 이 깔린 폴더> node test/browser-test.js [--cam] [--shots 폴더]
// 같은 폴더(index.html 위치)를 로컬 서버로 띄운 뒤 http://localhost:PORT/ 를 엽니다.
const path = require('path');
const fs = require('fs');
const http = require('http');
const {createRequire} = require('module');
const req = createRequire(path.join(process.env.PW_DIR || '/tmp/pw', 'package.json'));
const puppeteer = req('puppeteer-core');
const chromium = req('@sparticuz/chromium').default;

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const CAM = args.includes('--cam');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };

function serve() {
  const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.task': 'application/octet-stream', '.png': 'image/png'};
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    // --cam 시험: MP_DIR 에 받아 둔 MediaPipe 파일을 /mp/ 로 내줌 (index.html?local=1)
    const MP = process.env.MP_DIR, base = MP && u.startsWith('/mp/') ? MP : ROOT, rel = MP && u.startsWith('/mp/') ? u.slice(3) : u;
    const f = path.join(base, rel.endsWith('/') ? rel + 'index.html' : rel);
    if (!f.startsWith(base) || !fs.existsSync(f)) { r.writeHead(404); return r.end() }
    r.writeHead(200, {'content-type': types[path.extname(f)] || 'application/octet-stream'});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(res => srv.listen(0, '127.0.0.1', () => res(srv)));
}

// 페이지 안에서 쓰는 가짜 두 손 도구: 인술 시제품의 Hand3D 손 모양을 카메라 좌표로 옮겨요
const HELPER = `
(() => {
  const J = window.__jw, H3 = J.Hand3D;
  let T = J.now();
  const g = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.8;
  // 손 좌표계(손바닥 길이 1) → MediaPipe 정규 좌표(거울 아님, 640×480)
  function toImg(pts, o) {
    const s = o.s || 0.13, cx = o.cx == null ? 0.5 : o.cx, cy = o.cy == null ? 0.62 : o.cy, yaw = o.yaw || 0, jit = o.jit == null ? 0.002 : o.jit, dx = o.dx || 0;
    const c = Math.cos(yaw), si = Math.sin(yaw);
    return pts.slice(0, 21).map(v => { const x = v[0] * c + v[2] * si, z = -v[0] * si + v[2] * c; return {x: cx - (x + dx) * s / (4 / 3) + g() * jit, y: cy - v[1] * s + g() * jit, z: -z * s} });
  }
  // 쉬는 손: 두 손을 벌려 편 모양
  const restHands = () => { const h = H3.handsFor('hae'); return {R: h.R.map(v => [v[0] + 0.9, v[1] - 0.2, v[2]]), L: h.L.map(v => [v[0] - 0.9, v[1] - 0.2, v[2]])} };
  const fistsApart = () => { const h = H3.handsFor('sa'); return {R: h.R.map(v => [v[0] + 1.2, v[1], v[2]]), L: h.L.map(v => [v[0] - 1.2, v[1], v[2]])} };
  // 巳·寅은 지금 고른 인 모양(나란히·손끝·원래)으로 바꿔 그려요
  const shape = k => k === 'rest' ? restHands() : k === 'fists' ? fistsApart() : H3.handsFor(J.poseKey(k));
  const mix = (a, b, k) => ({R: a.R.map((v, i) => v.map((x, j) => x + (b.R[i][j] - x) * k)), L: a.L.map((v, i) => v.map((x, j) => x + (b.L[i][j] - x) * k))});
  window.__sim = {
    get T() { return T },
    reset() { T = J.now() },
    // 한 프레임: {R, L} 3D 손, opt.only = 'R' 이면 한 손만 보임, null 이면 손 없음
    run(frames, o = {}) {
      for (const fr of frames) {
        T += o.dt || 33;
        if (!fr) J.onHands([], [], T);
        else {
          const oo = Object.assign({}, o, fr.o || {});
          const L = [], lb = [];
          if (fr.only !== 'L') { L.push(toImg(fr.h.R, oo)); lb.push('Right') }
          if (fr.only !== 'R') { L.push(toImg(fr.h.L, oo)); lb.push('Left') }
          // 겹침 흉내: dup 이면 한 손이 두 번 잡힘(두 손 추적이 한 손에 붙음), labels 로 왼·오 표시를 바꿈
          if (fr.dup) { L.length = 0; lb.length = 0; const h = fr.h[fr.dup]; L.push(toImg(h, oo), toImg(h, oo)); lb.push('Right', 'Right') }
          if (fr.labels) fr.labels.forEach((x, i) => { if (i < lb.length) lb[i] = x });
          if (fr.order === 'swap') { L.reverse(); lb.reverse() }
          J.onHands(L, lb, T);
        }
        J.frame(T);
      }
    },
    hold(k, n, extra = {}) { const h = shape(k); return Array.from({length: n}, () => Object.assign({h}, extra)) },
    // 왼손만 옆으로 dxL 만큼 옮긴 모양 (손바닥 길이 단위)
    shiftL(k, dxL) { const h = shape(k); return {R: h.R, L: h.L.map(v => [v[0] - dxL, v[1], v[2]])} },
    // 프레임 목록에 같은 옵션 덧붙이기
    tag(frames, extra) { return frames.map(f => Object.assign({}, f, extra)) },
    morph(a, b, n) { const A = shape(a), B = shape(b); return Array.from({length: n}, (_, i) => ({h: mix(A, B, (i + 1) / (n + 1))})) },
    // 자연스러운 화부 한 번: 쉼 → 巳 → 寅 → 쉼
    cast(o = {}) {
      const S = window.__sim;
      return [...S.hold('rest', 6), ...S.morph('rest', 'sa', 6), ...S.hold('sa', o.sa || 12), ...S.morph('sa', 'in', o.mid || 8), ...S.hold('in', o.inn || 12), ...S.morph('in', 'rest', 6), ...S.hold('rest', 10)];
    },
    idle(ms) { const n = Math.round(ms / 33); for (let i = 0; i < n; i++) { T += 33; J.frame(T) } }
  };
})();
`;

(async () => {
  const srv = await serve();
  const port = srv.address().port;
  const exe = await chromium.executablePath();
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await puppeteer.launch({
    executablePath: exe, headless: true,
    args: [...chromium.args, '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required',
      ...(proxy ? ['--proxy-server=' + proxy, '--proxy-bypass-list=127.0.0.1;localhost'] : [])]
  });
  const errors = [];
  async function open(w, h, mobile, qs = '') {
    const page = await browser.newPage();
    page.on('pageerror', e => errors.push('pageerror ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console ' + m.text()) });
    await page.setViewport({width: w, height: h, deviceScaleFactor: 2, isMobile: !!mobile, hasTouch: !!mobile});
    await page.goto(`http://127.0.0.1:${port}/index.html${qs}`, {waitUntil: 'load'});
    await page.waitForFunction(() => window.__jw);
    await page.evaluate(HELPER);
    return page;
  }
  const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await page.screenshot({path: path.join(SHOTS, name + '.png')}) } };

  // ── 1. 인 점수: Hand3D 여섯 인 모양을 여러 각도로 ──
  const page = await open(390, 844, true);
  await shot(page, '01-start');
  ok(await page.evaluate(() => { const c = document.getElementById('g0'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n > 2000 }), '첫 화면에 巳·寅 손 모양 그림이 그려짐');
  const sc = await page.evaluate(() => {
    const J = window.__jw, H3 = J.Hand3D, out = {};
    for (const k of ['in', 'o', 'mi', 'sa', 'hae', 'ja']) {
      const hs = H3.handsFor(k);
      const rows = [];
      for (const yaw of [-0.3, 0, 0.3]) for (const s of [0.09, 0.13, 0.17]) {
        const img = pts => pts.slice(0, 21).map(v => { const c = Math.cos(yaw), si = Math.sin(yaw), x = v[0] * c + v[2] * si, z = -v[0] * si + v[2] * c; return {x: 0.5 - x * s / (4 / 3), y: 0.62 - v[1] * s, z: -z * s} });
        const r = J.sealScores(J.handFeat(img(hs.R), 4 / 3), J.handFeat(img(hs.L), 4 / 3), false, 'orig').out;
        const best = Object.entries(r).sort((a, b) => b[1] - a[1])[0];
        rows.push({best: best[0], v: +best[1].toFixed(2), sa: +r.sa.toFixed(2), in: +r.in.toFixed(2)});
      }
      out[k] = rows;
    }
    return out;
  });
  for (const [k, rows] of Object.entries(sc)) console.log(`     ${k}: ` + rows.map(r => r.best + ' ' + r.v).join(', '));
  ok(sc.sa.every(r => r.best === 'sa' && r.v >= 0.56), '巳 모양은 어느 각도·크기에서나 巳로 잡힘');
  ok(sc.in.every(r => r.best === 'in' && r.v >= 0.56), '寅 모양은 어느 각도·크기에서나 寅으로 잡힘');
  ok(['o', 'mi', 'hae'].every(k => sc[k].every(r => !['sa', 'in'].includes(r.best))), '午·未·亥는 巳·寅으로 잘못 잡히지 않음');

  // ── 1b. v0.7 덜 겹치는 인 모양 (나란히 = 기본, 손끝 맞대기) ──
  ok(await page.evaluate(() => window.__jw.style === 'side' && document.querySelector('#styles button.on').dataset.st === 'side'), '처음 열면 추천 모양 "나란히"가 골라져 있음');
  const vs = await page.evaluate(() => {
    const J = window.__jw, H3 = J.Hand3D, out = {};
    const run = (k, st) => {
      const hs = H3.handsFor(k), rows = [];
      for (const yaw of [-0.3, 0, 0.3]) for (const s of [0.09, 0.13, 0.17]) {
        const img = pts => pts.slice(0, 21).map(v => { const c = Math.cos(yaw), si = Math.sin(yaw), x = v[0] * c + v[2] * si, z = -v[0] * si + v[2] * c; return {x: 0.5 - x * s / (4 / 3), y: 0.62 - v[1] * s, z: -z * s} });
        const A = img(hs.R), B = img(hs.L), ps = Math.hypot((A[0].x - A[9].x) * 4 / 3, A[0].y - A[9].y);
        let gap = 9; for (const a of A) for (const b of B) gap = Math.min(gap, Math.hypot((a.x - b.x) * 4 / 3, a.y - b.y) / ps);
        const r = J.sealScores(J.handFeat(A, 4 / 3), J.handFeat(B, 4 / 3), false, st).out;
        const best = Object.entries(r).sort((a, b) => b[1] - a[1])[0];
        rows.push({best: best[0], v: +best[1].toFixed(2), sa: +r.sa.toFixed(2), in: +r.in.toFixed(2), gap: +gap.toFixed(2)});
      }
      return rows;
    };
    for (const st of ['side', 'tip']) {
      const S = J.STYLES[st];
      out[st] = {sa: run(S.sa, st), in: run(S.in, st), origSa: run('sa', st), origIn: run('in', st), o: run('o', st), mi: run('mi', st), hae: run('hae', st)};
    }
    out.orig = {sa: run('sa', 'orig'), in: run('in', 'orig')};
    return out;
  });
  for (const st of ['side', 'tip']) console.log(`     ${st}: 巳 ` + vs[st].sa.map(r => r.best + ' ' + r.v).join(', ') + ' / 寅 ' + vs[st].in.map(r => r.best + ' ' + r.v).join(', '));
  const gapOf = rows => Math.min(...rows.map(r => r.gap));
  console.log(`     두 손 사이 가장 가까운 곳(손바닥 길이 단위): 나란히 巳 ${gapOf(vs.side.sa)} 寅 ${gapOf(vs.side.in)} / 손끝 巳 ${gapOf(vs.tip.sa)} 寅 ${gapOf(vs.tip.in)} / 원래 巳 ${gapOf(vs.orig.sa)} 寅 ${gapOf(vs.orig.in)}`);
  for (const [st, nm] of [['side', '나란히'], ['tip', '손끝 맞대기']]) {
    ok(vs[st].sa.every(r => r.best === 'sa' && r.v >= 0.56), nm + ': 巳 모양이 어느 각도·크기에서나 巳로 잡힘');
    ok(vs[st].in.every(r => r.best === 'in' && r.v >= 0.56), nm + ': 寅 모양이 어느 각도·크기에서나 寅으로 잡힘');
    ok(['o', 'mi', 'hae'].every(k => vs[st][k].every(r => !['sa', 'in'].includes(r.best) || r.v < 0.56)), nm + ': 午·未·亥는 巳·寅으로 잡히지 않음');
  }
  ok(vs.side.origSa.every(r => r.sa < 0.37) && vs.side.origIn.every(r => r.in < 0.37), '나란히: 원래처럼 두 손을 포개면 巳·寅으로 치지 않음 (겹침을 피하게)');
  ok(gapOf(vs.side.sa) >= 0.3 && gapOf(vs.side.in) >= 0.3, '나란히: 두 손이 어디서도 닿지 않음 (손바닥 0.3개 이상 떨어짐)');
  ok(gapOf(vs.tip.sa) > gapOf(vs.orig.sa) && gapOf(vs.tip.in) > gapOf(vs.orig.in), '손끝 맞대기: 원래 인보다 두 손이 덜 겹침');

  // ── 2. 가짜 두 손으로 플레이 ──
  const play = await page.evaluate(() => {
    const J = window.__jw, S = window.__sim;
    J.setManual(true); J.setCam(true); J.setStyle('orig'); J.startPlay(); S.reset();
    const out = {};
    const settle = () => S.idle(1500);
    const one = (frames, o) => { const b = {casts: J.game.casts, fails: J.game.fails, hits: J.game.hits}; S.run(frames, o); settle(); const j = J.seal.lastJ; return {cast: J.game.casts - b.casts, fail: J.game.fails - b.fails, hits: J.game.hits - b.hits, grade: j && j.grade, reason: j && j.reason, dur: j && Math.round(j.dur), q: j && +j.q.toFixed(2)} };
    out.rest = one(S.hold('rest', 60));
    out.basic = one(S.cast());
    out.again = one(S.cast());
    out.small = one(S.cast(), {s: 0.085, jit: 0.0025});
    out.turned = one(S.cast(), {yaw: 0.3});
    // 寅만 맺으면 안 나가고 "다시"
    out.inOnly = one([...S.hold('rest', 6), ...S.morph('rest', 'in', 6), ...S.hold('in', 20), ...S.morph('in', 'rest', 6), ...S.hold('rest', 8)]);
    // 거꾸로 寅 → 巳
    out.reverse = one([...S.hold('rest', 6), ...S.morph('rest', 'in', 6), ...S.hold('in', 14), ...S.morph('in', 'sa', 8), ...S.hold('sa', 14), ...S.morph('sa', 'rest', 6), ...S.hold('rest', 8)]);
    // 巳 뒤 3초를 넘기면 안 나감
    out.late = one([...S.hold('rest', 6), ...S.hold('sa', 14), ...S.hold('rest', 110), ...S.hold('in', 14), ...S.hold('rest', 8)]);
    // 다른 인(午·未·亥·子)은 확정하지 않음
    const seqBefore = J.seal.lastLock;
    out.others = ['o', 'mi', 'hae', 'ja'].map(k => one([...S.hold('rest', 6), ...S.morph('rest', k, 6), ...S.hold(k, 30), ...S.morph(k, 'rest', 6), ...S.hold('rest', 8)]).cast);
    out.othersLock = J.seal.lastLock !== seqBefore;
    // 寅을 오래 쥐고 있어도 한 번만
    out.holdIn = one([...S.hold('rest', 6), ...S.hold('sa', 12), ...S.morph('sa', 'in', 8), ...S.hold('in', 90), ...S.hold('rest', 8)]);
    // 寅에서 한 손을 잠깐(0.26초) 놓쳐도 이어 봄
    out.ghost = one([...S.hold('rest', 6), ...S.hold('sa', 12), ...S.morph('sa', 'in', 8), ...S.hold('in', 2), ...S.hold('in', 8, {only: 'R'}), ...S.hold('in', 10), ...S.hold('rest', 8)]);
    // 손이 아예 안 보이면 아무 일 없음
    out.none = one(Array.from({length: 60}, () => null));
    out.score = J.game.score; out.hits = J.game.hits;
    return out;
  });
  console.log('     ' + JSON.stringify(play));
  ok(play.rest.cast === 0 && play.rest.fail === 0, '두 손을 벌려 편 채로는 아무 일 없음');
  ok(play.basic.cast === 1, '巳 → 寅으로 화부 발동 (' + play.basic.grade + ', 巳→寅 ' + play.basic.dur + 'ms, 확신도 ' + play.basic.q + ')');
  ok(play.again.cast === 1, '손을 풀고 다시 巳 → 寅이면 또 발동');
  ok(play.small.cast === 1, '작게 잡힌 손(웹캠 거리)도 발동');
  ok(play.turned.cast === 1, '손을 조금 돌려도 발동');
  ok(play.inOnly.cast === 0 && play.inOnly.fail === 1, '寅만 맺으면 안 나가고 "다시" (' + play.inOnly.reason + ')');
  ok(play.reverse.cast === 0, '거꾸로 寅 → 巳는 안 나감');
  ok(play.late.cast === 0, '巳 뒤 3초가 지나면 안 나감');
  ok(play.others.every(c => c === 0) && !play.othersLock, '午·未·亥·子는 확정도 발동도 안 함');
  ok(play.holdIn.cast === 1, '寅을 오래 쥐고 있어도 한 번만 발동');
  ok(play.ghost.cast === 1, '한 손을 잠깐 놓쳐도 발동');
  ok(play.none.cast === 0 && play.none.fail === 0, '손이 없으면 아무 일 없음');
  ok(play.hits >= 4 && play.score > 0, '불덩이가 허수아비를 맞힘 (맞힘 ' + play.hits + ', 점수 ' + play.score + ')');
  ok(await page.evaluate(() => { const c = document.getElementById('guide'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return !document.getElementById('sealUI').hidden && n > 2000 }), '오른쪽 위 안내판에 다음 인 그림이 보임');

  // ── 2b. 두 손이 겹칠 때 (실제 카메라에서 흔한 일) ──
  const ov = await page.evaluate(() => {
    const J = window.__jw, S = window.__sim;
    const out = {};
    const settle = () => S.idle(1500);
    const one = (frames, o) => { const b = {casts: J.game.casts, fails: J.game.fails, lock: J.seal.lastLock}; S.run(frames, o); settle(); const j = J.seal.lastJ; return {cast: J.game.casts - b.casts, fail: J.game.fails - b.fails, locked: J.seal.lastLock !== b.lock, grade: j && j.grade, q: j && +j.q.toFixed(2)} };
    const start = [...S.hold('rest', 6), ...S.morph('rest', 'sa', 6)];
    const end = [...S.morph('in', 'rest', 6), ...S.hold('rest', 10)];
    // 巳에서 한 손이 다른 손에 가려 1.3초 동안 한 손만 보이고, 寅도 한 손만 보임
    out.hidden = one([...start, ...S.hold('sa', 3), ...S.hold('sa', 40, {only: 'R'}), ...S.tag(S.morph('sa', 'in', 8), {only: 'R'}), ...S.hold('in', 16, {only: 'R'}), ...end]);
    // 寅에서 두 추적이 한 손에 달라붙음 (같은 손이 두 번 잡힘)
    out.dupIn = one([...start, ...S.hold('sa', 12), ...S.morph('sa', 'in', 8), ...S.hold('in', 16, {dup: 'R'}), ...end]);
    // 巳·寅 내내 겹쳐서 같은 손 두 번 + 가끔 한 손만
    out.dupAll = one([...start, ...S.hold('sa', 2), ...S.hold('sa', 14, {dup: 'L'}), ...S.hold('sa', 6, {only: 'L'}), ...S.tag(S.morph('sa', 'in', 8), {dup: 'L'}), ...S.hold('in', 16, {dup: 'L'}), ...end]);
    // 왼·오 표시가 프레임마다 뒤바뀌고 한 손씩 번갈아 놓침
    out.flip = one([...start, ...S.hold('sa', 14).map((f, i) => Object.assign({}, f, i % 2 ? {labels: ['Left', 'Right']} : {}, i % 5 === 3 ? {only: 'L'} : {})), ...S.morph('sa', 'in', 8).map((f, i) => Object.assign({}, f, i % 2 ? {order: 'swap'} : {})), ...S.hold('in', 16).map((f, i) => Object.assign({}, f, {labels: ['Left', 'Left']}, i % 4 === 1 ? {only: 'R'} : {})), ...end]);
    // ── 잘못 나가면 안 되는 경우 ──
    // 한 손이 화면 밖으로 나간 뒤 남은 한 손으로 주먹 → 두 손가락
    const away = d => ({h: S.shiftL('rest', d)});
    out.leave = one([...S.hold('rest', 8), ...Array.from({length: 10}, (_, i) => away(0.4 * (i + 1))), ...S.hold('in', 1).map(() => ({h: S.shiftL('rest', 4.4), only: 'R'})), ...Array.from({length: 40}, () => ({h: S.shiftL('sa', 4.4), only: 'R'})), ...Array.from({length: 40}, () => ({h: S.shiftL('in', 4.4), only: 'R'})), ...S.hold('rest', 10)]);
    // 처음부터 한 손만: 주먹 → 두 손가락
    out.single = one([...S.hold('sa', 40, {only: 'R'}), ...S.hold('in', 40, {only: 'R'}), ...S.hold('rest', 10, {only: 'R'})]);
    // 처음부터 한 손이 두 번 잡힘(추적이 한 손에 붙음): 주먹 → 두 손가락
    out.dupSingle = one([...S.hold('sa', 40, {dup: 'R'}), ...S.hold('in', 40, {dup: 'R'}), ...S.hold('rest', 10, {only: 'R'})]);
    // 손바닥을 맞댄 亥에서 한 손이 가려져도 巳·寅이 아님
    out.haeHidden = one([...S.hold('rest', 6), ...S.morph('rest', 'hae', 6), ...S.hold('hae', 4), ...S.hold('hae', 40, {only: 'R'}), ...S.hold('rest', 10)]);
    // 巳를 실제 두 손으로 맞잡으면 두 손 모두 따로 잡혀 있음 (한 손으로 합쳐 버리지 않음)
    S.run([...S.hold('rest', 4), ...S.morph('rest', 'sa', 6), ...S.hold('sa', 6)]);
    out.saTwo = J.seal.pairN === 2 && !J.seal.merged;
    S.run(S.hold('rest', 10)); settle();
    return out;
  });
  console.log('     ' + JSON.stringify(ov));
  ok(ov.hidden.cast === 1, '겹침: 한 손이 가려진 채 巳 → 寅이어도 발동 (' + ov.hidden.grade + ')');
  ok(ov.dupIn.cast === 1, '겹침: 寅에서 같은 손이 두 번 잡혀도 발동 (' + ov.dupIn.grade + ')');
  ok(ov.dupAll.cast === 1, '겹침: 巳·寅 내내 같은 손이 두 번 잡혀도 발동 (' + ov.dupAll.grade + ')');
  ok(ov.flip.cast === 1, '겹침: 왼·오 표시가 뒤바뀌어도 발동 (' + ov.flip.grade + ')');
  ok(ov.leave.cast === 0 && !ov.leave.locked, '한 손이 화면 밖으로 나가면 남은 한 손으로는 안 나감');
  ok(ov.single.cast === 0 && !ov.single.locked, '한 손만으로는 巳·寅이 안 잡힘');
  ok(ov.dupSingle.cast === 0 && !ov.dupSingle.locked, '한 손이 두 번 잡혀도 두 손으로 치지 않음');
  ok(ov.haeHidden.cast === 0 && !ov.haeHidden.locked, '亥에서 한 손이 가려져도 巳·寅이 아님');
  ok(ov.saTwo, '진짜 두 주먹 巳는 두 손으로 따로 잡힘');

  // ── 2c. 손을 겹친 채 떼지 않고 巳 → 寅 → 巳 → 寅 이어 맺기 ──
  const ch = await page.evaluate(() => {
    const J = window.__jw, S = window.__sim, H3 = J.Hand3D;
    const out = {};
    const settle = () => S.idle(1500);
    const one = (frames, o) => { const b = {casts: J.game.casts, fails: J.game.fails}; S.run(frames, o); settle(); return {cast: J.game.casts - b.casts, fail: J.game.fails - b.fails, merged: J.seal.stat.merged} };
    const H = k => S.hold(k, 1)[0].h;
    // 한 바퀴: 巳 쥐고 → 寅 → (떼지 않고) 다시 巳 쪽으로
    const cycle = (fr) => [...S.hold('sa', 20).map(fr), ...S.morph('sa', 'in', 8).map(fr), ...S.hold('in', 16).map(fr), ...S.morph('in', 'sa', 8).map(fr)];
    const head = [...S.hold('rest', 6), ...S.morph('rest', 'sa', 6), ...S.hold('sa', 3)];
    const tail = [...S.morph('sa', 'rest', 6), ...S.hold('rest', 10)];
    const onlyR = f => Object.assign({}, f, {only: 'R'});
    // 1) 한 손이 내내 가려진 채 세 번 (5초 넘게 겹침)
    out.hidden3 = one([...head, ...cycle(onlyR), ...cycle(onlyR), ...cycle(onlyR), ...tail]);
    // 2) 같은데 손이 화면에서 조금씩 옆으로 움직임 (손바닥 두 배쯤)
    let k = 0;
    const drift = f => Object.assign({}, f, {only: 'R', o: {cx: 0.5 + Math.min(0.2, (k++) * 0.0015)}});
    const tailD = tail.map(f => Object.assign({}, f, {o: {cx: 0.7}}));
    out.drift3 = one([...head, ...cycle(drift), ...cycle(drift), ...cycle(drift), ...tailD]);
    // 3) 가려진 손이 가끔 엉뚱한 모양(편 손)으로 잠깐 다시 잡혔다 사라짐
    let n = 0;
    const flick = f => { n++; return n % 11 < 2 ? Object.assign({}, f, {h: {R: f.h.R, L: H('hae').L}}) : Object.assign({}, f, {only: 'R'}) };
    out.flicker3 = one([...head, ...cycle(flick), ...cycle(flick), ...cycle(flick), ...tail]);
    // 3b) 가려진 손이 더 자주·길게(0.2초) 엉뚱한 모양으로 잡힘
    n = 0;
    const flick2 = f => { n++; return n % 15 < 6 ? Object.assign({}, f, {h: {R: f.h.R, L: H('hae').L}}) : Object.assign({}, f, {only: 'R'}) };
    out.flickerLong = one([...head, ...cycle(flick2), ...cycle(flick2), ...cycle(flick2), ...tail]);
    // 5) 잘못 나가면 안 됨: 맞잡았다가 한 손을 내리고(옆에서 사라짐) 남은 손을 편 채 흔든 뒤 주먹 → 두 손가락
    const wave = Array.from({length: 45}, (_, i) => ({h: H('rest'), only: 'R', o: {cx: 0.5 + Math.sin(i / 6) * 0.05}}));
    out.lowered = one([...head, ...S.hold('sa', 10, {only: 'R'}), ...S.tag(S.morph('sa', 'rest', 6), {only: 'R'}), ...wave, ...S.hold('sa', 30, {only: 'R'}), ...S.hold('in', 30, {only: 'R'}), ...S.hold('rest', 10, {only: 'R'})]);
    out.loweredLock = J.seal.lastJ && J.seal.lastJ.seq;
    // 4) 두 손이 다 보인 채 겹쳐서 세 번
    out.both3 = one([...head, ...cycle(f => f), ...cycle(f => f), ...cycle(f => f), ...tail]);
    return out;
  });
  console.log('     ' + JSON.stringify(ch));
  ok(ch.hidden3.cast === 3, '겹친 채 이어 맺기: 한 손이 내내 가려져도 세 번 모두 발동 (' + ch.hidden3.cast + '/3)');
  ok(ch.drift3.cast === 3, '겹친 채 이어 맺기: 손이 옆으로 움직여도 세 번 모두 발동 (' + ch.drift3.cast + '/3)');
  ok(ch.flicker3.cast === 3, '겹친 채 이어 맺기: 가려진 손이 엉뚱한 모양으로 잠깐 잡혀도 세 번 모두 발동 (' + ch.flicker3.cast + '/3)');
  ok(ch.flickerLong.cast === 3, '겹친 채 이어 맺기: 가려진 손이 자주 엉뚱하게 잡혀도 세 번 모두 발동 (' + ch.flickerLong.cast + '/3)');
  ok(ch.lowered.cast === 0 && ch.lowered.fail === 0, '맞잡았다가 한 손을 내리고 남은 손으로 주먹 → 두 손가락은 안 나감');
  ok(ch.both3.cast === 3, '겹친 채 이어 맺기: 두 손이 다 보일 때 세 번 모두 발동 (' + ch.both3.cast + '/3)');

  // ── 2d. v0.7 변형 인으로 플레이 (나란히·손끝 맞대기) ──
  const va = await page.evaluate(() => {
    const J = window.__jw, S = window.__sim, out = {};
    const settle = () => S.idle(1500);
    const one = (frames, o) => { const b = {casts: J.game.casts, fails: J.game.fails, lock: J.seal.lastLock}; J.seal.stat = {n: 0, merged: 0, dup: 0}; let two = 0, n = 0; const fr = frames.map(f => f); S.run(fr, o); two = J.seal.pairN; settle(); const j = J.seal.lastJ; return {cast: J.game.casts - b.casts, fail: J.game.fails - b.fails, locked: J.seal.lastLock !== b.lock, grade: j && j.grade, merged: J.seal.stat.merged} };
    for (const st of ['side', 'tip']) {
      J.setStyle(st); S.idle(800);
      const r = out[st] = {};
      r.rest = one(S.hold('rest', 60));
      r.basic = one(S.cast());
      r.again = one(S.cast());
      r.small = one(S.cast(), {s: 0.085, jit: 0.0025});
      r.turned = one(S.cast(), {yaw: 0.3});
      r.inOnly = one([...S.hold('rest', 6), ...S.morph('rest', 'in', 6), ...S.hold('in', 20), ...S.morph('in', 'rest', 6), ...S.hold('rest', 8)]);
      r.reverse = one([...S.hold('rest', 6), ...S.morph('rest', 'in', 6), ...S.hold('in', 14), ...S.morph('in', 'sa', 8), ...S.hold('sa', 14), ...S.morph('sa', 'rest', 6), ...S.hold('rest', 8)]);
      r.others = ['o', 'mi', 'hae', 'ja'].map(k => one([...S.hold('rest', 6), ...S.morph('rest', k, 6), ...S.hold(k, 30), ...S.morph(k, 'rest', 6), ...S.hold('rest', 8)]).cast);
      // 원래처럼 포갠 두 손으로는 안 나감 (고른 모양으로만)
      r.origShape = one([...S.hold('rest', 6), ...Array.from({length: 20}, () => ({h: J.Hand3D.handsFor('sa')})), ...Array.from({length: 20}, () => ({h: J.Hand3D.handsFor('in')})), ...S.hold('rest', 8)]);
      // 손을 내리지 않고 巳 → 寅 → 巳 → 寅 세 번 (v0.6에서 겹친 손이 잘 끊기던 동작)
      const cycle = () => [...S.hold('sa', 20), ...S.morph('sa', 'in', 8), ...S.hold('in', 16), ...S.morph('in', 'sa', 8)];
      r.chain3 = one([...S.hold('rest', 6), ...S.morph('rest', 'sa', 6), ...cycle(), ...cycle(), ...cycle(), ...S.morph('sa', 'rest', 6), ...S.hold('rest', 10)]);
      // 巳·寅 내내 두 손이 따로 잡혀 있음 (가려진 손 이어 보기를 쓰지 않음)
      S.run([...S.hold('rest', 4), ...S.morph('rest', 'sa', 6), ...S.hold('sa', 8)]);
      r.twoSa = J.seal.pairN === 2 && !J.seal.merged && !J.seal.dup;
      S.run([...S.morph('sa', 'in', 8), ...S.hold('in', 4)]);
      r.twoIn = J.seal.pairN === 2 && !J.seal.merged && !J.seal.dup;
      S.run(S.hold('rest', 10)); settle();
    }
    J.setStyle('side');
    return out;
  });
  console.log('     ' + JSON.stringify(va));
  for (const [st, nm] of [['side', '나란히'], ['tip', '손끝 맞대기']]) {
    const r = va[st];
    ok(r.rest.cast === 0 && r.rest.fail === 0, nm + ': 두 손을 벌려 편 채로는 아무 일 없음');
    ok(r.basic.cast === 1 && r.again.cast === 1, nm + ': 巳 → 寅으로 화부 발동, 다시 해도 발동 (' + r.basic.grade + ')');
    ok(r.small.cast === 1 && r.turned.cast === 1, nm + ': 작게 잡힌 손, 조금 돌린 손도 발동');
    ok(r.inOnly.cast === 0 && r.reverse.cast === 0, nm + ': 寅만, 거꾸로 寅 → 巳는 안 나감');
    ok(r.others.every(c => c === 0), nm + ': 午·未·亥·子는 발동 안 함');
    ok(r.origShape.cast === 0, nm + ': 원래처럼 포갠 손으로는 안 나감');
    ok(r.chain3.cast === 3 && r.chain3.merged === 0, nm + ': 손을 내리지 않고 세 번 이어 맺어도 세 번 모두 발동 (' + r.chain3.cast + '/3, 가려진 손 이어 보기 ' + r.chain3.merged + '번)');
    ok(r.twoSa && r.twoIn, nm + ': 巳·寅 모두 두 손이 따로 잡힘');
  }

  // 巳가 찍힌 순간, 부적이 타는 순간, 맞힌 순간 화면 찍기
  await page.evaluate(() => { const S = window.__sim; S.run([...S.hold('rest', 4), ...S.morph('rest', 'sa', 6), ...S.hold('sa', 14)]) });
  await shot(page, '02-sa');
  await page.evaluate(() => { const S = window.__sim; S.run([...S.morph('sa', 'in', 8), ...S.hold('in', 6)]); S.idle(120) });
  await shot(page, '03-burn');
  await page.evaluate(() => { const S = window.__sim; S.run(S.hold('in', 8)); S.idle(300) });
  await shot(page, '04-hit');

  // ── 3. 측정 모드 한 바퀴 (가짜 두 손) ──
  const meas = await page.evaluate(() => {
    const J = window.__jw, S = window.__sim;
    S.run(S.hold('rest', 30)); S.idle(1500);
    J.startMeasure(S.T);
    let guard = 0;
    while (J.meas.on && guard++ < 8000) {
      if (J.meas.phase !== 'go') { S.run(S.hold('rest', 1)); continue }
      const T = J.TRIALS[J.meas.i];
      if (T.kind === 'cast') S.run([...S.cast({sa: 8 + Math.floor(Math.random() * 10), mid: 5 + Math.floor(Math.random() * 8), inn: 10 + Math.floor(Math.random() * 6)}), ...S.hold('rest', 40)], {yaw: (Math.random() - 0.5) * 0.5, s: 0.1 + Math.random() * 0.05});
      else if (T.text.startsWith('寅만')) S.run([...S.morph('rest', 'in', 6), ...S.hold('in', 30), ...S.morph('in', 'rest', 6), ...S.hold('rest', 150)]);
      else if (T.text.startsWith('거꾸로')) S.run([...S.morph('rest', 'in', 6), ...S.hold('in', 16), ...S.morph('in', 'sa', 8), ...S.hold('sa', 20), ...S.hold('rest', 150)]);
      else if (T.text.startsWith('亥')) S.run([...S.morph('rest', 'hae', 6), ...S.hold('hae', 150)]);
      else if (T.text.startsWith('손뼉')) for (let i = 0; i < 6; i++) S.run([...S.morph('rest', 'hae', 4), ...S.hold('hae', 3), ...S.morph('hae', 'rest', 4), ...S.hold('rest', 14)]);
      else if (T.text.startsWith('주먹')) for (let i = 0; i < 6; i++) S.run([...S.morph('rest', 'fists', 5), ...S.hold('fists', 12), ...S.morph('fists', 'rest', 5), ...S.hold('rest', 8)]);
      else S.run(Array.from({length: 160}, (_, i) => ({h: S.hold('rest', 1)[0].h, o: {cx: 0.5 + Math.sin(i / 9) * 0.15, cy: 0.62 + Math.cos(i / 13) * 0.1, yaw: Math.sin(i / 7) * 0.4}})));
    }
    S.idle(200);
    return {done: !J.meas.on, sum: J.summary(), text: J.resultText()};
  });
  console.log(meas.text.split('\n').slice(0, 24).map(l => '     ' + l).join('\n'));
  ok(meas.done, '측정 16번이 끝까지 진행됨');
  ok(meas.sum.castOK === 10, '측정: 화부 10/10 (' + meas.sum.castOK + ')');
  ok(meas.sum.falseN === 0, '측정: 엉뚱한 발동 0 (' + meas.sum.falseN + '/' + meas.sum.otherN + ')');
  ok(meas.sum.durMax > 0 && meas.sum.durMax <= 2000, '측정: 巳→발동 최대 ' + Math.round(meas.sum.durMax) + 'ms');
  await shot(page, '05-results');
  ok(await page.evaluate(() => !document.getElementById('resOv').hidden), '결과 화면이 뜸');

  // ── 4. 카메라 없이: 巳·寅 버튼 ──
  const pad = await open(1280, 720, false);
  // 인 모양 고르기: 누르면 그림·설명이 바뀌고 다시 열어도 남음
  await pad.click('#styles button[data-st="tip"]');
  const stA = await pad.evaluate(() => ({st: window.__jw.style, cap: document.getElementById('g1t').textContent, step: document.getElementById('st1').textContent}));
  await pad.reload({waitUntil: 'load'}); await pad.waitForFunction(() => window.__jw); await pad.evaluate(HELPER);
  const stB = await pad.evaluate(() => ({st: window.__jw.style, on: document.querySelector('#styles button.on').dataset.st}));
  await shot(pad, '00-style-tip');
  ok(stA.st === 'tip' && stA.cap === '손가락 끝 맞대기' && /손끝만/.test(stA.step), '"손끝 맞대기"를 누르면 그림 설명과 순서 글이 바뀜');
  ok(stB.st === 'tip' && stB.on === 'tip', '고른 인 모양이 다시 열어도 남아 있음');
  await pad.click('#styles button[data-st="side"]');
  await pad.click('#startTouch');
  ok(await pad.evaluate(() => window.__jw.game.mode === 'play' && !document.getElementById('pad').hidden), '카메라 없이 시작하면 巳·寅 버튼이 보임');
  await pad.click('#padSa'); await new Promise(x => setTimeout(x, 250)); await pad.click('#padIn'); await new Promise(x => setTimeout(x, 1400));
  const pr = await pad.evaluate(() => ({casts: window.__jw.game.casts, hits: window.__jw.game.hits}));
  ok(pr.casts === 1, '巳 → 寅 버튼으로 발동 (맞힘 ' + pr.hits + ')');
  await pad.click('#padIn'); await new Promise(x => setTimeout(x, 300));
  ok(await pad.evaluate(() => window.__jw.game.casts === 1 && window.__jw.game.fails === 1), '寅 버튼만 누르면 "다시"');
  await pad.click('#fireBtn'); await new Promise(x => setTimeout(x, 300));
  ok(await pad.evaluate(() => window.__jw.game.casts) === 2, '🔥 버튼 연습 발동');
  await new Promise(x => setTimeout(x, 200));
  await shot(pad, '06-pad');

  // ── 5. 실제 카메라 경로 (가짜 카메라 + 실제 MediaPipe 모델) ──
  if (CAM) {
    const cam = await open(1280, 720, false, process.env.MP_DIR ? '?local=1' : '');
    await cam.click('#startCam');
    try {
      await cam.waitForFunction(() => window.__jw.camOn, {timeout: 90000});
      await new Promise(x => setTimeout(x, 3000));
      const st = await cam.evaluate(() => ({cam: window.__jw.camOn, calib: window.__jw.calib.on, dbg: (document.getElementById('dbgBtn').click(), 1)}));
      await new Promise(x => setTimeout(x, 600));
      const d = await cam.evaluate(() => document.getElementById('dbgBox').textContent);
      console.log('     ' + d.split('\n')[0]);
      ok(st.cam && st.calib, '실제 카메라 켜짐 + 맞춤 단계 표시');
      ok(/fps/.test(d) && !/ 0\.0fps/.test(d), '손 인식 모델이 프레임을 돌림');
      await shot(cam, '07-camera');
    } catch (e) { ok(false, '카메라 경로: ' + e.message + ' / ' + (await cam.evaluate(() => document.getElementById('loadMsg').textContent))) }
  }

  ok(errors.length === 0, '페이지 오류 없음' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails}개 실패` : '\n모두 통과');
  process.exitCode = fails ? 1 : 0;
})().catch(e => { console.error(e); process.exit(2) });
