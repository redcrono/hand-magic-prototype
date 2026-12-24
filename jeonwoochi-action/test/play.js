// 봇이 처음부터 끝까지 해 보기: node test/play.js [판 수]
const L = require('./lib.js'); const N = +(process.argv[2] || 3);
(async () => { const s = await L.serve(), br = await L.launch(), base = `http://127.0.0.1:${s.address().port}/`; let win = 0;
  await Promise.all(Array.from({length: N}, async (_, i) => { const p = await L.open(br, base, [L.PC, L.LAND, L.PORT][i % 3]); await p.evaluate(() => { __g.manual = true; __g.start(-1) }); let log = [], r, lx = 0;
    for (let k = 0; k < 40; k++) { r = await p.evaluate(() => { const c0 = __g.lanterns.filter(l => l.on).length; return botRun(6) }); log.push(`${r.x.toFixed(0)}/${r.hp}${r.tails != null ? '/' + r.tails + r.bst : ''}`); if (r.state === 'win') { win++; break } if (r.state === 'lose') { log.push('LOSE'); await p.evaluate(() => { document.getElementById('bRetry').click(); __g.manual = true }) } }
    console.log('hits', (await p.evaluate(() => hitLog)).join(' ')); console.log(i, r.state, log.join(' '), JSON.stringify(r), p.errs.join('|')); if (process.argv[3]) await p.screenshot({path: `${process.argv[3]}/end${i}.png`}) }));
  await br.close(); s.close(); console.log('win', win + '/' + N) })();
