// 움직이는 장면을 이어 붙여 보기: node test/action.js <폴더>
const L = require('./lib.js'), fs = require('fs'); const D = process.argv[2] || '/tmp/shots';
(async () => { const s = await L.serve(), br = await L.launch(), base = `http://127.0.0.1:${s.address().port}/`;
  const job = async (name, vp, setup, every, n, bot) => { const p = await L.open(br, base, vp); const u = await p.evaluate(({setup, every, n, bot}) => { const G = __g; G.manual = true; G.start(-1); const cv = document.getElementById('cv'); for (let i = 0; i < 300; i++) G.step(1 / 120); (0, eval)(setup); const o = document.createElement('canvas'); const w = Math.round(cv.width / 2), h = Math.round(cv.height / 2); o.width = w * 3; o.height = h * Math.ceil(n / 3); const g = o.getContext('2d');
      for (let i = 0; i < n; i++) { for (let k = 0; k < every; k++) { if (window.script) window.script(i * every + k); else if (bot) botApply(botStep()); G.step(1 / 120); G.step(1 / 120) } G.render(); g.drawImage(cv, i % 3 * w, Math.floor(i / 3) * h, w, h) } return o.toDataURL('image/png') }, {setup, every, n, bot}); fs.writeFileSync(`${D}/act-${name}.png`, Buffer.from(u.split(',')[1], 'base64')); if (p.errs.length) console.log(name, p.errs) };
  const at = (x, r) => `{const H=__g.H;H.x=${x}*16;H.y=${r}*16;H.safe={x:H.x,y:H.y};__g.setCam()}`;
  await Promise.all([
    job('fox', L.PC, at(32.5, 11) + `window.script=t=>{const G=__g;G.press('r',t<20||t>60);G.press('jump',t>66&&t<90);G.press('fire',t==26||t==80);}`, 7, 15),
    job('net', L.PC, at(50, 11) + `window.script=t=>{const G=__g;G.press('r',t<14||t>70);G.press('fire',t==16);G.press('net',t==52);G.press('jump',t>76&&t<100)}`, 8, 15),
    job('charge', L.PC, at(92, 11) + `window.script=t=>{const G=__g;G.press('r',t<8);G.press('fire',t>10&&t<62)}`, 7, 12),
    job('boss', L.PC, at(168.7, 11) + `__g.H.inv=0`, 34, 27, true), job('boss2', L.LAND, at(168.7, 11) + `setTimeout;__g.step(1/60);__g.boss.tails=3`, 30, 18, true)]);
  await br.close(); s.close() })();
