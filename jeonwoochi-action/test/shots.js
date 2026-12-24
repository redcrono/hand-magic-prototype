// 화면 갈무리: node test/shots.js <폴더>
const L = require('./lib.js'); const D = process.argv[2] || '/tmp/shots'; require('fs').mkdirSync(D, {recursive: true});
(async () => { const s = await L.serve(), br = await L.launch(), base = `http://127.0.0.1:${s.address().port}/`;
  await Promise.all([['pc', L.PC], ['land', L.LAND], ['port', L.PORT]].map(async ([n, vp]) => { const p = await L.open(br, base, vp); await p.screenshot({path: `${D}/${n}-0title.png`});
    await p.evaluate(() => { __g.manual = true; __g.start(-1) }); for (const [i, x] of [6, 13, 38, 56, 70, 97, 107, 120, 143, 163].entries()) { await p.evaluate(x => { const G = __g, H = G.H; H.x = x * 16; let y = 0; while (y < 230 && !G.tile(x, Math.floor(y / 16))) y += 16; H.y = y; H.safe = {x: H.x, y}; H.hp = 5; H.inv = 9; for (let i = 0; i < 40; i++) G.step(1 / 120); H.inv = 0; G.setCam(); G.render() }, x); await p.screenshot({path: `${D}/${n}-${i + 1}.png`}) }
    console.log(n, JSON.stringify(await p.evaluate(() => __g.view)), p.errs) })); await br.close(); s.close() })();
