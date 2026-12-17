// 헤드리스 크롬으로 화부 시제품을 시험해요 (가짜 손 좌표 주입 + 실제 카메라 경로)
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

// 페이지 안에서 쓰는 가짜 손 도구
const HELPER = `
(() => {
  const J = window.__jw;
  let T = J.now();
  const hand = (spec, S) => {
    const pts = Array.from({length: 21}, () => ({x: 0.5, y: 0.5, z: 0}));
    const put = (i, x, y) => { pts[i] = {x: 0.5 + x * S, y: 0.75 + y * S * 640 / 480, z: 0} };
    put(0, 0, 0);
    const mcp = [[-0.55, -1.8], [-0.15, -1.95], [0.25, -1.85], [0.6, -1.65]];
    [5, 9, 13, 17].forEach((m, k) => {
      const [mx, my] = mcp[k];
      put(m, mx, my);
      if (spec.f[k]) { put(m + 1, mx * 1.05, my - 0.75); put(m + 2, mx * 1.08, my - 1.2); put(m + 3, mx * 1.1, my - 1.55) }
      else { put(m + 1, mx, my - 0.55); put(m + 2, mx * 0.95, my - 0.2); put(m + 3, mx * 0.9, my + 0.15) }
    });
    put(1, -0.5, -0.35);
    if (spec.t === 'out') { put(2, -0.95, -0.7); put(3, -1.3, -1.0); put(4, -1.6, -1.25) }
    else { put(2, -0.8, -0.75); put(3, -0.65, -1.2); put(4, -0.25, -1.1) }
    return pts;
  };
  const POSE = {point: {t: 'in', f: [1, 0, 0, 0]}, fist: {t: 'in', f: [0, 0, 0, 0]}, open: {t: 'out', f: [1, 1, 1, 1]}, v: {t: 'in', f: [1, 1, 0, 0]}};
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.8;
  // 화면 좌표의 검지 끝 위치로 손 전체를 옮김
  function place(pose, tip, S, jit) {
    const v = J.view(), W = 640, H = 480, s = Math.max(v.SW / W, v.SH / H), ox = (v.SW - W * s) / 2, oy = (v.SH - H * s) / 2;
    const ix = 1 - (tip.x - ox) / (W * s), iy = (tip.y - oy) / (H * s);
    const p = hand(POSE[pose], S);
    // 검지가 접힌 자세는 펴진 검지 끝 자리를 기준으로 둠
    const ref = hand(POSE.point, S)[8];
    const dx = ix - ref.x, dy = iy - ref.y;
    return p.map(q => ({x: q.x + dx + gauss() * jit, y: q.y + dy + gauss() * jit, z: 0}));
  }
  window.__sim = {
    get T() { return T },
    reset() { T = J.now() },
    // frames: [{pose, tip:{x,y}} | null]
    run(frames, opt = {}) {
      const S = opt.S || 0.07, jit = opt.jit == null ? 0.0018 : opt.jit, dt = opt.dt || 33;
      const log = [];
      for (const fr of frames) {
        T += dt;
        if (fr) J.onHands([place(fr.pose, fr.tip, S, jit)], [fr.label || 'Right'], T);
        else J.onHands([], [], T);
        J.frame(T);
        log.push(J.br.state);
      }
      return log;
    },
    idle(ms, opt) { const n = Math.round(ms / 33); for (let i = 0; i < n; i++) { T += 33; J.frame(T) } },
    // 모양 경로 (화면 좌표)
    shape(kind, c, r, o = {}) {
      const n = o.n || 26, out = [];
      const a0 = o.a0 == null ? Math.random() * Math.PI * 2 : o.a0, dir = o.dir || (Math.random() < 0.5 ? 1 : -1);
      const ell = o.ell || 1, rot = o.rot || 0, wob = o.wob || 0;
      const pt = (x, y) => ({x: c.x + x * Math.cos(rot) - y * Math.sin(rot), y: c.y + x * Math.sin(rot) + y * Math.cos(rot)});
      if (kind === 'circle') {
        const turns = o.turns || 1, ph = Math.random() * 6;
        for (let i = 0; i <= n; i++) {
          const k = i / n, a = a0 + dir * k * turns * Math.PI * 2;
          const rr = r * (1 + wob * Math.sin(3 * a + ph) + wob * 0.6 * Math.sin(5 * a + ph * 2));
          out.push(pt(rr * Math.cos(a), rr * Math.sin(a) * ell));
        }
      } else if (kind === 'spiral') {
        for (let i = 0; i <= n * 2; i++) { const k = i / (n * 2), a = a0 + dir * k * 4 * Math.PI, rr = r * (0.25 + 0.75 * k); out.push(pt(rr * Math.cos(a), rr * Math.sin(a))) }
      } else if (kind === 'line') {
        for (let i = 0; i <= n; i++) { const k = i / n; out.push(pt(-r + 2 * r * k, 0)) }
      } else if (kind === 'zigzag') {
        const P = [[-r, -r], [r, -r], [-r, r], [r, r]];
        for (let s = 0; s < 3; s++) for (let i = 0; i < n / 3; i++) { const k = i / (n / 3); out.push(pt(P[s][0] + (P[s + 1][0] - P[s][0]) * k, P[s][1] + (P[s + 1][1] - P[s][1]) * k)) }
      } else if (kind === 'half') {
        for (let i = 0; i <= n; i++) { const a = a0 + dir * i / n * Math.PI; out.push(pt(r * Math.cos(a), r * Math.sin(a))) }
      } else if (kind === 'three4') {
        for (let i = 0; i <= n; i++) { const a = a0 + dir * i / n * Math.PI * 1.45; out.push(pt(r * Math.cos(a), r * Math.sin(a))) }
      } else if (kind === 'S') {
        for (let i = 0; i <= n; i++) { const k = i / n, a = k * Math.PI * 2; out.push(pt(r * 0.6 * Math.sin(a), -r + 2 * r * k)) }
      } else if (kind === 'eight') {
        for (let i = 0; i <= n * 1.5; i++) { const a = i / (n * 1.5) * Math.PI * 2; out.push(pt(r * Math.sin(a), r * Math.sin(a) * Math.cos(a))) }
      } else if (kind === 'wander') {
        let x = 0, y = 0, vx = 0, vy = 0;
        for (let i = 0; i <= n; i++) { vx += (Math.random() - 0.5) * r * 0.25; vy += (Math.random() - 0.5) * r * 0.25; vx *= 0.85; vy *= 0.85; x += vx; y += vy; out.push(pt(x, y)) }
      } else if (kind === 'square') {
        const P = [[-r, -r], [r, -r], [r, r], [-r, r], [-r, -r]];
        for (let s = 0; s < 4; s++) for (let i = 0; i < n / 4; i++) { const k = i / (n / 4); out.push(pt(P[s][0] + (P[s + 1][0] - P[s][0]) * k, P[s][1] + (P[s + 1][1] - P[s][1]) * k)) }
      } else if (kind === 'tri') {
        const P = [0, 1, 2, 3].map(i => [r * Math.cos(-Math.PI / 2 + i * 2.094), r * Math.sin(-Math.PI / 2 + i * 2.094)]);
        for (let s = 0; s < 3; s++) for (let i = 0; i < n / 3; i++) { const k = i / (n / 3); out.push(pt(P[s][0] + (P[s + 1][0] - P[s][0]) * k, P[s][1] + (P[s + 1][1] - P[s][1]) * k)) }
      }
      return out;
    },
    // 자연스러운 한 번의 부적 동작: 다가가기 → 검지 펴기 → 그리기 → (조금 더 움직임) → 끝내기
    gesture(path, o = {}) {
      const end = o.end || 'fist', frames = [], first = path[0];
      for (let i = 0; i < 6; i++) frames.push({pose: 'open', tip: {x: first.x + 30 - i * 5, y: first.y + 40 - i * 6}});
      for (let i = 0; i < (o.hold || 6); i++) frames.push({pose: 'point', tip: first});
      path.forEach(p => frames.push({pose: 'point', tip: p}));
      const last = path[path.length - 1], prev = path[path.length - 2] || last;
      const vx = last.x - prev.x, vy = last.y - prev.y;
      for (let i = 1; i <= (o.over || 3); i++) frames.push({pose: 'point', tip: {x: last.x + vx * i * 0.6, y: last.y + vy * i * 0.6}});
      const lp = frames[frames.length - 1].tip;
      if (end === 'fist') for (let i = 0; i < 8; i++) frames.push({pose: 'fist', tip: lp});
      if (end === 'still') { for (let i = 0; i < 18; i++) frames.push({pose: 'point', tip: lp}); for (let i = 0; i < 8; i++) frames.push({pose: 'fist', tip: lp}) }
      if (end === 'lost') { for (let i = 0; i < 40; i++) frames.push(null) }
      for (let i = 0; i < 6; i++) frames.push({pose: 'open', tip: {x: lp.x, y: lp.y + i * 8}});
      return frames;
    }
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

  // ── 1. 판정 함수: 모양별 통과율 ──
  const page = await open(390, 844, true);
  await shot(page, '01-start');
  const stats = await page.evaluate(() => {
    const J = window.__jw, S = window.__sim, v = J.view();
    const palm = v.VMIN * 0.3, c = {x: v.SW / 2, y: v.SH / 2};
    const res = {};
    const trial = (name, make, n = 200) => {
      let acc = 0; const grades = {상: 0, 중: 0, 하: 0}; const reasons = {};
      for (let i = 0; i < n; i++) {
        const pts = make().map((p, k) => ({x: p.x + (Math.random() - 0.5) * 4, y: p.y + (Math.random() - 0.5) * 4, t: k * 33}));
        const j = J.judge(pts, palm, v.VMIN);
        if (j.ok) { acc++; grades[j.grade]++ } else reasons[j.reason] = (reasons[j.reason] || 0) + 1;
      }
      res[name] = {rate: acc / n, grades, reasons};
    };
    const R = () => palm * (0.9 + Math.random() * 0.8);
    trial('원(깔끔)', () => S.shape('circle', c, R(), {turns: 1.0}));
    trial('원(삐뚤, 타원, 덜 닫힘·넘침)', () => S.shape('circle', c, R(), {turns: 0.88 + Math.random() * 0.25, ell: 0.6 + Math.random() * 0.5, rot: Math.random() * 3, wob: Math.random() * 0.12}));
    trial('원(아주 삐뚤)', () => S.shape('circle', c, R(), {turns: 0.85 + Math.random() * 0.3, ell: 0.5 + Math.random() * 0.4, rot: Math.random() * 3, wob: 0.1 + Math.random() * 0.1}));
    trial('직선', () => S.shape('line', c, R(), {rot: Math.random() * 3}));
    trial('지그재그', () => S.shape('zigzag', c, R(), {rot: (Math.random() - 0.5) * 0.6}));
    trial('반원', () => S.shape('half', c, R()));
    trial('3/4 원', () => S.shape('three4', c, R()));
    trial('소용돌이 두 바퀴', () => S.shape('spiral', c, R()));
    trial('S자', () => S.shape('S', c, R(), {rot: Math.random() * 3}));
    trial('8자', () => S.shape('eight', c, R(), {rot: Math.random() * 3}));
    trial('아무렇게나 움직임', () => S.shape('wander', c, R(), {n: 40}));
    trial('작은 원(손바닥보다 작음)', () => S.shape('circle', c, palm * 0.3, {turns: 1}));
    trial('네모(참고)', () => S.shape('square', c, R()));
    trial('세모(참고)', () => S.shape('tri', c, R()));
    return res;
  });
  for (const [k, s] of Object.entries(stats)) console.log(`     ${k}: 통과 ${Math.round(s.rate * 100)}% ${JSON.stringify(s.grades)} ${JSON.stringify(s.reasons)}`);
  ok(stats['원(깔끔)'].rate >= 0.99, '깔끔한 원은 거의 다 통과');
  ok(stats['원(삐뚤, 타원, 덜 닫힘·넘침)'].rate >= 0.95, '삐뚤고 납작한 원도 95% 이상 통과');
  for (const k of ['직선', '지그재그', '반원', '3/4 원', '소용돌이 두 바퀴', 'S자', '8자', '아무렇게나 움직임', '작은 원(손바닥보다 작음)'])
    ok(stats[k].rate <= 0.03, k + '은(는) 발동하지 않음 (' + Math.round(stats[k].rate * 100) + '%)');

  // ── 2. 가짜 손으로 플레이: 닫힘·주먹·멈춤·놓침, 다시 켜기 규칙 ──
  const play = await page.evaluate(async () => {
    const J = window.__jw, S = window.__sim, v = J.view();
    J.setManual(true); J.setCam(true); J.startPlay(); S.reset();
    const out = {};
    const c = {x: v.SW / 2, y: v.SH * 0.55};
    const settle = () => S.idle(1500);
    const one = (frames, opt) => { const before = {casts: J.game.casts, fails: J.game.fails, hits: J.game.hits}; S.run(frames, opt); settle(); const j = J.br.lastJudge; return {cast: J.game.casts - before.casts, fail: J.game.fails - before.fails, hits: J.game.hits - before.hits, how: j && j.how, grade: j && j.grade, reason: j && j.reason, dur: j && j.dur, q: j && j.q} };
    // 손이 보이기만 하고 펴진 손으로 움직일 때는 아무것도 안 그려짐
    S.run(Array.from({length: 40}, (_, i) => ({pose: 'open', tip: {x: c.x + Math.sin(i / 4) * 100, y: c.y + Math.cos(i / 5) * 80}})));
    out.openNoDraw = J.br.state === 'idle' && J.game.casts === 0;
    out.closeEnd = one(S.gesture(S.shape('circle', c, 120, {turns: 1.05, a0: 0, dir: 1, n: 24}), {end: 'fist'}));
    out.fistEnd = one(S.gesture(S.shape('circle', c, 120, {turns: 0.9, a0: 1, dir: -1, n: 24}), {end: 'fist', over: 0}));
    out.stillEnd = one(S.gesture(S.shape('circle', c, 120, {turns: 0.88, a0: 2, dir: 1, n: 24}), {end: 'still', over: 0}));
    out.lostEnd = one(S.gesture(S.shape('circle', c, 120, {turns: 0.9, a0: 3, dir: -1, n: 24}), {end: 'lost', over: 0}));
    out.lineNo = one(S.gesture(S.shape('line', c, 140, {rot: 0.3, n: 20}), {end: 'fist'}));
    // 검지를 편 채 가만히: 발동 없음
    const b = J.game.casts; S.run(Array.from({length: 60}, () => ({pose: 'point', tip: c}))); S.run(Array.from({length: 8}, () => ({pose: 'fist', tip: c}))); settle();
    out.pointStill = J.game.casts - b;
    // 닫힘으로 끝난 뒤 검지를 접지 않고 계속 그려도 두 번째 부적은 안 나감 (다시 켜기 규칙)
    const b2 = J.game.casts;
    const p1 = S.shape('circle', c, 120, {turns: 1.05, a0: 0, dir: 1, n: 24}), p2 = S.shape('circle', c, 120, {turns: 1.05, a0: 0, dir: 1, n: 24});
    const fr = [...Array.from({length: 6}, () => ({pose: 'point', tip: p1[0]})), ...p1.map(p => ({pose: 'point', tip: p})), ...p2.map(p => ({pose: 'point', tip: p})), ...Array.from({length: 8}, () => ({pose: 'fist', tip: c}))];
    S.run(fr); settle();
    out.rearm = J.game.casts - b2; out.rearmJ = J.br.lastJudge && {how: J.br.lastJudge.how, ok: J.br.lastJudge.ok, r: J.br.lastJudge.reason, silent: J.br.lastJudge.silent, n: J.br.lastJudge.pts.length};
    // 화면 아래 12%에서는 붓이 안 켜짐
    const b3 = J.game.casts;
    S.run(S.gesture(S.shape('circle', {x: c.x, y: v.SH * 0.95}, 50, {turns: 1.05, n: 24}), {end: 'fist'})); settle();
    out.bottom = J.game.casts - b3;
    // 웹캠처럼 손이 작게 잡힐 때 (손바닥이 작음)
    const b4 = J.game.casts;
    for (let i = 0; i < 5; i++) S.run(S.gesture(S.shape('circle', c, 70 + Math.random() * 30, {turns: 1.05, n: 22, ell: 0.8, wob: 0.06}), {end: 'fist'}), {S: 0.04}); settle();
    out.smallHand = J.game.casts - b4;
    out.score = J.game.score; out.hits = J.game.hits;
    return out;
  });
  console.log('     ' + JSON.stringify(play));
  ok(play.openNoDraw, '편 손으로 움직이면 붓이 안 켜짐');
  ok(play.closeEnd.cast === 1 && play.closeEnd.how === '닫힘', '끝을 처음 자리에 이으면 바로 발동 (' + play.closeEnd.how + ', ' + Math.round(play.closeEnd.dur) + 'ms)');
  ok(play.closeEnd.dur < 1500, '그리기 시작→발동 1.5초 이내');
  ok(play.fistEnd.cast === 1 && play.fistEnd.how === '주먹', '주먹을 쥐면 획이 끝나고 발동');
  ok(play.stillEnd.cast === 1 && play.stillEnd.how === '멈춤', '0.4초 멈추면 획이 끝나고 발동 (' + Math.round(play.stillEnd.dur) + 'ms)');
  ok(play.lostEnd.cast === 1 && play.lostEnd.how === '손 놓침', '손을 놓쳐도 그린 데까지 판정');
  ok(play.lineNo.cast === 0 && play.lineNo.fail === 1, '직선은 "다시"로 끝남 (' + play.lineNo.reason + ')');
  ok(play.pointStill === 0, '검지를 펴고 가만히 있으면 발동 없음');
  ok(play.rearm === 1, '검지를 접지 않고 이어 그리면 두 번째는 안 나감');
  ok(play.bottom === 0, '화면 아래 12%에서는 붓이 안 켜짐');
  ok(play.smallHand >= 5, '작게 잡힌 손(웹캠 거리)도 발동 (' + play.smallHand + '/5)');
  ok(play.hits >= 5 && play.score > 0, '불덩이가 허수아비를 맞힘 (맞힘 ' + play.hits + ', 점수 ' + play.score + ')');

  // 그리는 중·부적이 타는 순간 화면 찍기
  await page.evaluate(() => {
    const J = window.__jw, S = window.__sim, v = J.view();
    const c = {x: v.SW * 0.45, y: v.SH * 0.62};
    const path = S.shape('circle', c, 110, {turns: 0.7, a0: 0.5, dir: 1, n: 24, wob: 0.04});
    S.run([...Array.from({length: 6}, () => ({pose: 'point', tip: path[0]})), ...path.map(p => ({pose: 'point', tip: p}))]);
  });
  await shot(page, '02-drawing');
  await page.evaluate(() => {
    const S = window.__sim, J = window.__jw, v = J.view();
    const c = {x: v.SW * 0.45, y: v.SH * 0.62};
    const path = S.shape('circle', c, 110, {turns: 0.4, a0: 0.5 + 0.7 * Math.PI * 2, dir: 1, n: 14});
    S.run(path.map(p => ({pose: 'point', tip: p})));
    S.idle(260);
  });
  await shot(page, '03-burn');
  await page.evaluate(() => { window.__sim.run(Array.from({length: 8}, () => ({pose: 'fist', tip: {x: 200, y: 500}}))); window.__sim.idle(250) });
  await shot(page, '04-hit');

  // ── 3. 측정 모드 한 바퀴 (가짜 손) ──
  const meas = await page.evaluate(() => {
    const J = window.__jw, S = window.__sim, v = J.view();
    J.startMeasure(S.T);
    const c = {x: v.SW / 2, y: v.SH * 0.55};
    const shapes = {'직선 하나를 그어요': 'line', '지그재그(Z)를 그려요': 'zigzag', '반원(C)만 그려요': 'half', '소용돌이를 두 바퀴 그려요': 'spiral'};
    let guard = 0;
    while (J.meas.on && guard++ < 6000) {
      if (J.meas.phase !== 'go') { S.run([{pose: 'open', tip: {x: c.x, y: c.y + 100}}]); continue }
      const T = J.TRIALS[J.meas.i];
      if (T.kind === 'circle') S.run(S.gesture(S.shape('circle', c, 100 + Math.random() * 60, {turns: 0.95 + Math.random() * 0.15, ell: 0.75 + Math.random() * 0.3, rot: Math.random() * 3, wob: Math.random() * 0.08, n: 22 + Math.floor(Math.random() * 8)}), {end: Math.random() < 0.5 ? 'fist' : 'still'}));
      else if (T.kind === 'other') S.run(S.gesture(S.shape(shapes[T.text], c, 120, {n: 24, rot: 0.2}), {end: 'fist'}));
      else if (T.text.startsWith('검지')) S.run(Array.from({length: 150}, (_, i) => ({pose: 'point', tip: {x: c.x + i * 0.8, y: c.y - i * 0.5}})));
      else S.run(Array.from({length: 150}, (_, i) => ({pose: i % 50 < 25 ? 'open' : 'fist', tip: {x: c.x + Math.sin(i / 6) * 120, y: c.y + Math.cos(i / 9) * 90 + (i > 100 ? i : 0)}})));
    }
    S.idle(200);
    return {done: !J.meas.on, sum: J.summary(), text: J.resultText()};
  });
  console.log(meas.text.split('\n').slice(0, 8).map(l => '     ' + l).join('\n'));
  ok(meas.done, '측정 16번이 끝까지 진행됨');
  ok(meas.sum.circleOK === 10, '측정: 화부 10/10 (' + meas.sum.circleOK + ')');
  ok(meas.sum.falseN === 0, '측정: 엉뚱한 발동 0 (' + meas.sum.falseN + '/' + meas.sum.otherN + ')');
  ok(meas.sum.durMax > 0 && meas.sum.durMax <= 1500, '측정: 시작→발동 최대 ' + Math.round(meas.sum.durMax) + 'ms');
  await shot(page, '05-results');
  ok(await page.evaluate(() => !document.getElementById('resOv').hidden), '결과 화면이 뜸');

  // ── 4. 카메라 없이: 손가락(터치)으로 그리기 ──
  const touch = await open(1280, 720, false);
  await touch.click('#startTouch');
  const tc = await touch.evaluate(() => window.__jw.game.mode);
  ok(tc === 'play', '카메라 없이 시작');
  const cx = 640, cy = 420, r = 140;
  await touch.mouse.move(cx + r, cy); await touch.mouse.down();
  for (let i = 1; i <= 30; i++) { const a = i / 30 * Math.PI * 2 * 1.02; await touch.mouse.move(cx + r * Math.cos(a), cy + r * Math.sin(a)); await new Promise(x => setTimeout(x, 16)) }
  await touch.mouse.up();
  await new Promise(x => setTimeout(x, 1400));
  const tr = await touch.evaluate(() => ({casts: window.__jw.game.casts, j: window.__jw.br.lastJudge && {ok: window.__jw.br.lastJudge.ok, how: window.__jw.br.lastJudge.how, grade: window.__jw.br.lastJudge.grade}, hits: window.__jw.game.hits}));
  ok(tr.casts === 1, '마우스로 그린 동그라미도 발동 (' + JSON.stringify(tr.j) + ', 맞힘 ' + tr.hits + ')');
  await touch.click('#fireBtn'); await new Promise(x => setTimeout(x, 1200));
  ok(await touch.evaluate(() => window.__jw.game.casts) === 2, '🔥 버튼 연습 발동');
  await shot(touch, '06-webcam-size');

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
