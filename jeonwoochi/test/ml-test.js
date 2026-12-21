// v0.8 학습 모델 시험 (헤드리스 크롬 + 실제 MediaPipe 이미지 임베더)
// 쓰는 법: PW_DIR=<puppeteer-core·@sparticuz/chromium 폴더> MP_DIR=<vision_bundle.mjs, wasm/, hand_landmarker.task, mobilenet_v3_small.tflite 폴더> node test/ml-test.js [--shots 폴더]
// 1) Hand3D로 그린 가짜 손 사진(바탕·각도·크기·자리를 바꿔 가며)을 카메라 대신 넣어 모으기 → 학습 → 검증 → 새 사진으로 맞히기
// 2) 학습 모델로 놀기: 巳 사진 → 寅 사진이면 화부, 인 아닌 사진·寅만이면 안 나감
// 3) 가짜 카메라로 학습 화면 한 바퀴(찍기 버튼 → 세 인 → 학습 → 결과), 다시 열어도 모델과 사진이 남는지
// 실제 손 사진은 쓰지 않아요. 진짜 손에서 잘 맞는지는 이 시험으로 알 수 없어요.
const path = require('path');
const fs = require('fs');
const http = require('http');
const {createRequire} = require('module');
const req = createRequire(path.join(process.env.PW_DIR || '/tmp/pw', 'package.json'));
const puppeteer = req('puppeteer-core');
const chromium = req('@sparticuz/chromium').default;
const ROOT = path.join(__dirname, '..');
const MP = process.env.MP_DIR;
const args = process.argv.slice(2);
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };
const sleep = ms => new Promise(r => setTimeout(r, ms));
if (!MP) { console.error('MP_DIR 이 필요해요'); process.exit(2) }

function serve() {
  const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm'};
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    const base = u.startsWith('/mp/') ? MP : ROOT, rel = u.startsWith('/mp/') ? u.slice(3) : u;
    const f = path.join(base, rel.endsWith('/') ? rel + 'index.html' : rel);
    if (!f.startsWith(base) || !fs.existsSync(f)) { r.writeHead(404); return r.end() }
    r.writeHead(200, {'content-type': types[path.extname(f)] || 'application/octet-stream'});
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(res => srv.listen(0, '127.0.0.1', () => res(srv)));
}

// 페이지 안: 가짜 손 사진 그리기
const SCENE = `
(() => {
  const J = window.__jw, H3 = J.Hand3D;
  const cv = document.createElement('canvas'); cv.width = 480; cv.height = 360;
  const x = cv.getContext('2d');
  const off = document.createElement('canvas'); off.width = 260; off.height = 220;
  const ox = off.getContext('2d');
  const R = (a, b) => a + Math.random() * (b - a);
  const NONE = ['hae', 'o', 'mi', 'ja', null, null];
  function paint(key) {
    const h = R(0, 360);
    const g = x.createLinearGradient(0, 0, R(200, 480), 360);
    g.addColorStop(0, 'hsl(' + h + ',' + R(10, 40) + '%,' + R(25, 75) + '%)');
    g.addColorStop(1, 'hsl(' + ((h + R(40, 140)) % 360) + ',' + R(10, 40) + '%,' + R(25, 75) + '%)');
    x.fillStyle = g; x.fillRect(0, 0, 480, 360);
    for (let i = 0; i < 5; i++) { x.fillStyle = 'hsla(' + R(0, 360) + ',30%,' + R(20, 80) + '%,.5)'; x.fillRect(R(-50, 450), R(-50, 330), R(30, 160), R(30, 160)) }
    // 사람 몸통 같은 덩어리
    x.fillStyle = 'hsl(' + R(0, 360) + ',25%,' + R(20, 60) + '%)'; x.beginPath(); x.ellipse(240 + R(-30, 30), 360, 170, 150, 0, 0, 7); x.fill();
    if (key) {
      ox.clearRect(0, 0, 260, 220);
      H3.draw(ox, key, {yaw: R(-45, 45), pitch: R(-15, 25), w: 260, h: 220, scale: R(58, 80)});
      x.drawImage(off, 240 - 130 + R(-35, 35), 180 - 110 + R(-25, 25));
    }
  }
  window.__scene = {
    cv,
    paint(cls) { paint(cls === 'none' ? NONE[Math.floor(Math.random() * NONE.length)] : cls) },
    // 한 인을 n장 모아요 (실제 모으기 코드 mlTick → mlCapture를 그대로 거쳐요)
    async collect(cls, round, n) {
      J.setManual(true); J.ML.src = cv; J.game.mode = 'train';
      J.ML.cap = {cls, round, phase: 'rec', got: [], thumbs: [], frames: 0};
      let t = J.now() + 1e6 + round * 1e5 + ['sa', 'in', 'none'].indexOf(cls) * 2e4;
      for (let i = 0; i < n; i++) { paint(cls === 'none' ? NONE[i % NONE.length] : cls); t += 130; J.mlTick(t); if (i % 10 === 9) await new Promise(r => setTimeout(r, 0)) }
      const cap = J.ML.cap; J.ML.cap = null;
      J.ML.samples.push(...cap.got);
      return {frames: cap.frames, got: cap.got.length, thumbs: cap.thumbs.length};
    },
    // 학습하지 않은 새 사진으로 맞히기
    test(n) {
      const res = {};
      for (const c of ['sa', 'in', 'none']) {
        let okN = 0, lock = 0, i = 0;
        for (; i < n; i++) {
          this.paint(c);
          J.ML.lastRun = -1e9; const t = J.now() + 5e6 + i * 200; J.mlTick(t);
          const p = J.ML.prob, top = ['none', 'sa', 'in'].reduce((a, k) => p[k] > p[a] ? k : a, 'none');
          if (top === c) okN++;
          if (c === 'none' ? (p.sa < 0.56 && p.in < 0.56) : p[c] >= 0.56) lock++;
        }
        res[c] = {acc: okN / n, lock: lock / n};
      }
      return res;
    }
  };
})();
`;

(async () => {
  const srv = await serve();
  const port = srv.address().port;
  const exe = await chromium.executablePath();
  const browser = await puppeteer.launch({executablePath: exe, headless: true,
    args: [...chromium.args, '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']});
  const errors = [];
  async function open(w, h, mobile) {
    const page = await browser.newPage();
    page.on('pageerror', e => errors.push('pageerror ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/XNNPACK delegate/.test(m.text())) errors.push('console ' + m.text()) });
    page.on('dialog', d => d.accept());
    await page.setViewport({width: w, height: h, deviceScaleFactor: 2, isMobile: !!mobile, hasTouch: !!mobile});
    await page.goto(`http://127.0.0.1:${port}/index.html?local=1`, {waitUntil: 'load'});
    await page.waitForFunction(() => window.__jw);
    return page;
  }
  const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await page.screenshot({path: path.join(SHOTS, name + '.png')}) } };

  // ── 0. 첫 화면 ──
  const page = await open(390, 844, true);
  const st0 = await page.evaluate(() => ({ver: document.getElementById('ver').textContent, recog: window.__jw.recog,
    dim: [...document.querySelectorAll('#recog button')].map(b => b.dataset.rc + (b.classList.contains('dim') ? '-dim' : '')).join(','), train: !!document.getElementById('startTrain')}));
  ok(st0.ver === 'v0.8' && st0.recog === 'hand' && st0.dim === 'hand,model-dim,mix-dim' && st0.train, '첫 화면: v0.8, 손 점이 기본, 모델 칸은 학습 전이라 흐림, 학습 버튼 있음 (' + JSON.stringify(st0) + ')');
  await page.click('#recog button[data-rc="model"]');
  ok(await page.evaluate(() => window.__jw.recog) === 'hand', '학습 전에는 학습 모델을 고를 수 없음');
  await shot(page, 'm01-start');

  // ── 1. 가짜 손 사진으로 모으기 → 학습 → 검증 ──
  const ld = await page.evaluate(async () => { const t0 = performance.now(); await window.__jw.getEmbedder(() => {}); return {ms: Math.round(performance.now() - t0), d: window.__jw.ML.delegate} });
  console.log(`     임베더 준비 ${ld.ms}ms (${ld.d})`);
  ok(!!ld.d, '사진 특징 모델(MobileNetV3 small)이 불러와짐');
  await page.evaluate(SCENE);
  const col = [];
  for (const round of [0, 1]) for (const [c, n] of [['sa', 40], ['in', 40], ['none', 60]]) col.push(await page.evaluate((c, r, n) => window.__scene.collect(c, r, n), c, round, n));
  ok(col.every(c => c.got === c.frames * 3 && c.thumbs === c.frames && c.frames >= 40), '사진마다 자르기 3개(원본+흔든 2개)와 미리보기 1장이 모임 (' + col.map(c => c.frames).join('/') + '장)');
  const tr = await page.evaluate(async () => {
    const J = window.__jw, t0 = performance.now();
    const M = await J.mlTrainAll(() => {});
    return {ms: Math.round(performance.now() - t0), info: M.info, emb: +J.ML.ms.toFixed(1), N: J.ML.samples.length};
  });
  console.log(`     학습 ${tr.ms}ms (자르기 ${tr.N}개), 사진 1장 특징 ${tr.emb}ms, 검증(${tr.info.how}): ` + ['sa', 'in', 'none'].map(c => `${c} ${tr.info.val[c].ok}/${tr.info.val[c].n} 확정 ${tr.info.val[c].lock}`).join(' · '));
  console.log('     헷갈림(실제→맞힌 것): ' + JSON.stringify(tr.info.conf));
  const acc = c => tr.info.val[c].ok / tr.info.val[c].n;
  ok(tr.info.how === '마지막 바퀴' && acc('sa') >= 0.85 && acc('in') >= 0.85 && acc('none') >= 0.85, '두 바퀴 모아 마지막 바퀴로 검증: 세 가지 모두 85% 이상');
  const fresh = await page.evaluate(() => window.__scene.test(60));
  console.log('     새 사진 60장씩: ' + Object.entries(fresh).map(([c, r]) => `${c} 맞힘 ${Math.round(r.acc * 100)}% 확정 ${Math.round(r.lock * 100)}%`).join(' · '));
  ok(fresh.sa.acc >= 0.85 && fresh.in.acc >= 0.85 && fresh.none.acc >= 0.85, '학습에 안 쓴 새 가짜 사진도 85% 이상 맞힘');
  ok(await page.evaluate(() => { const j = JSON.parse(localStorage.getItem('jw_ml_model')); return j && j.tag === 'mnv3s-f32-1' && j.D === 1024 }), '학습한 모델이 이 기기(localStorage)에 저장됨');

  // ── 2. 학습 모델로 놀기 ──
  const play = await page.evaluate(async () => {
    const J = window.__jw, S = window.__scene;
    J.setManual(true); J.setRecog('model'); J.startPlay(); J.ML.src = S.cv;
    let t = J.now() + 9e6;
    const run = (cls, ms) => { for (let e = 0; e < ms; e += 33) { if (e % 99 === 0) S.paint(cls); t += 33; J.mlTick(t); J.onHands([], [], t) } };
    const out = {};
    const c0 = J.game.casts;
    run('none', 1500); run('sa', 1200); run('in', 900);
    out.cast = J.game.casts - c0; out.j = J.seal.lastJ && {ok: J.seal.lastJ.ok, grade: J.seal.lastJ.grade, q: +J.seal.lastJ.q.toFixed(2)};
    run('none', 1500);
    const c1 = J.game.casts, f1 = J.game.fails;
    run('none', 6000);
    out.noneFalse = J.game.casts - c1;
    run('in', 1200); run('none', 1200);
    out.inOnly = {cast: J.game.casts - c1, fail: J.game.fails - f1};
    // 거울 비교: 손 점 방식(손 없음)으로는 안 나가야 함
    J.setRecog('hand'); const c2 = J.game.casts; run('sa', 1200); run('in', 900); out.handMode = J.game.casts - c2;
    J.setRecog('model');
    J.ML.src = null; J.setManual(false);
    return out;
  });
  ok(play.cast === 1 && play.j && play.j.ok, '학습 모델: 巳 사진 → 寅 사진이면 화부 발동 (' + JSON.stringify(play.j) + ')');
  ok(play.noneFalse === 0, '학습 모델: 인 아닌 사진 6초 동안 엉뚱한 발동 없음');
  ok(play.inOnly.cast === 0 && play.inOnly.fail >= 1, '학습 모델: 巳 없이 寅만이면 "다시"');
  ok(play.handMode === 0, '손 점 방식으로 바꾸면 모델 확률을 쓰지 않음');

  // ── 3. 가짜 카메라로 학습 화면 한 바퀴 ──
  const p2 = await open(390, 844, true);
  await p2.evaluate(() => { indexedDB.deleteDatabase('jw_ml'); localStorage.removeItem('jw_ml_model'); localStorage.removeItem('jw_recog') });
  await p2.reload({waitUntil: 'load'}); await p2.waitForFunction(() => window.__jw);
  await p2.click('#startTrain');
  await p2.waitForFunction(() => window.__jw.game.mode === 'train', {timeout: 90000});
  ok(await p2.evaluate(() => !document.getElementById('tcard').hidden && /巳/.test(document.getElementById('tText').textContent)), '학습 화면이 열리고 巳부터 안내');
  await sleep(1500); await shot(p2, 'm02-train-ready');
  const btn = async (re) => p2.evaluate(re => { const b = [...document.querySelectorAll('#tBtns button')].find(b => new RegExp(re).test(b.textContent)); if (b) b.click(); return !!b }, re);
  const steps = [];
  for (let i = 0; i < 3; i++) {
    await p2.waitForFunction(() => window.__jw.TR.phase === 'ready', {timeout: 20000});
    ok(await btn('^📸'), `${i + 1}/3 찍기 버튼`);
    if (i === 0) { await sleep(4500); await shot(p2, 'm03-train-rec') }
    await p2.waitForFunction(() => window.__jw.TR.phase === 'review', {timeout: 90000});
    steps.push(await p2.evaluate(() => ({text: document.getElementById('tText').textContent, thumbs: document.querySelectorAll('#tThumbs img').length})));
    if (i === 0) await shot(p2, 'm04-train-review');
    await btn('좋아요');
  }
  console.log('     ' + steps.map(s => s.text + ' (미리보기 ' + s.thumbs + ')').join(' / '));
  ok(steps.every(s => /찍었어요/.test(s.text) && s.thumbs > 0), '세 가지 모두 찍히고 미리보기가 보임');
  await p2.waitForFunction(() => window.__jw.TR.phase === 'result', {timeout: 120000});
  const res = await p2.evaluate(() => ({text: document.getElementById('tText').textContent, sub: document.getElementById('tSub').textContent, recog: window.__jw.recog, probs: !document.getElementById('tProbs').hidden}));
  console.log('     ' + res.text + ' | ' + res.sub.split('\n')[0]);
  // 가짜 카메라는 세 인 모두 같은 그림이라 못 맞히는 게 맞아요. 그럴 땐 '아직 잘 못 맞혀요'를 띄우고 손 점을 그대로 둬요
  ok(/검증 맞힘/.test(res.text) && res.probs && res.recog === 'hand' && /한 바퀴 더/.test(res.sub), '학습 끝: 검증 결과와 확률 막대가 뜸. 검증이 낮으면(가짜 카메라) 손 점을 그대로 두고 더 모으라고 안내');
  await p2.evaluate(() => window.__jw.setRecog('model'));
  await sleep(800); await shot(p2, 'm05-train-result');
  const cnt = await p2.evaluate(async () => new Promise(r => { const q = indexedDB.open('jw_ml', 1); q.onsuccess = () => { const g = q.result.transaction('samples').objectStore('samples').count(); g.onsuccess = () => r(g.result) } }));
  ok(cnt > 50, '모은 자르기가 이 기기(IndexedDB)에 저장됨 (' + cnt + '개)');
  // 다시 열기
  await p2.reload({waitUntil: 'load'}); await p2.waitForFunction(() => window.__jw);
  const re = await p2.evaluate(() => ({recog: window.__jw.recog, dim: document.querySelector('#recog button[data-rc="model"]').classList.contains('dim'), model: !!window.__jw.ML.model}));
  ok(re.recog === 'model' && !re.dim && re.model, '다시 열어도 학습 모델과 고른 방식이 남아 있음');
  await shot(p2, 'm06-start-after');
  // 학습 모델로 카메라 놀이: 임베더가 같이 불러와지고 확률이 계속 나옴
  await p2.click('#startCam');
  await p2.waitForFunction(() => window.__jw.camOn && window.__jw.ML.emb, {timeout: 90000});
  await p2.evaluate(() => window.__jw.endCalib());
  await sleep(1500);
  // 헤드리스 크롬은 GPU가 없어 손 인식이 초당 3번쯤이라, 3초 동안 판별 횟수로 봐요
  const live = await p2.evaluate(async () => { const J = window.__jw; let n = 0, last = J.ML.probT; const t0 = performance.now(); while (performance.now() - t0 < 3000) { await new Promise(r => setTimeout(r, 30)); if (J.ML.probT !== last) { n++; last = J.ML.probT } } return {n, ms: J.ML.ms, dev: J.deviceInfo()['인식']} });
  console.log(`     카메라 놀이: 3초에 판별 ${live.n}번, 1회 ${live.ms.toFixed(1)}ms · ${live.dev}`);
  ok(live.n >= 2, '카메라 놀이 중 학습 모델이 계속 판별함');
  await shot(p2, 'm07-play-model');
  // 지우기
  await p2.click('#menuBtn'); await sleep(300);
  await p2.click('#startTrain');
  await p2.waitForFunction(() => window.__jw.TR.phase === 'result', {timeout: 90000});
  await btn('지우기');
  await p2.waitForFunction(() => window.__jw.TR.phase === 'ready', {timeout: 10000});
  ok(await p2.evaluate(() => !window.__jw.ML.model && window.__jw.ML.samples.length === 0 && window.__jw.recog === 'hand' && !localStorage.getItem('jw_ml_model')), '모은 사진 지우기: 사진·모델이 지워지고 손 점으로 돌아감');

  ok(errors.length === 0, '페이지 오류 없음' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails}개 실패` : '\n모두 통과');
  process.exitCode = fails ? 1 : 0;
})().catch(e => { console.error(e); process.exit(2) });
