/* 계산 엔진 테스트 — index.html의 ==CALC-START== 블록을 그대로 떼어 실행한다.
   node test-calc.js  (node가 없으면 quickjs 등 ES5 엔진에서 같은 블록을 실행해도 된다) */
var fs = require('fs');
var path = require('path');

var html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
var script = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
var a = script.indexOf('==CALC-START==');
var engine = script.slice(script.lastIndexOf('/*', a), script.indexOf('/* ==CALC-END== */'));

var self = fs.readFileSync(__filename, 'utf8');
var body = self.split('// ==TESTS-START==').pop().split('// ==TESTS-END==')[0];

var out = new Function(engine + '\n' + body + '\nreturn JSON.stringify({pass:pass, fails:fails});')();
var res = JSON.parse(out);
res.fails.forEach(function(f){ console.log('FAIL ' + f); });
console.log(res.pass + ' passed, ' + res.fails.length + ' failed');
process.exit(res.fails.length ? 1 : 0);

// ==TESTS-START==
var pass = 0, fails = [];
function eq(name, got, want, tol){
  tol = (tol === undefined) ? 0.6 : tol;
  if (Math.abs(got - want) <= tol) pass++; else fails.push(name + ': got ' + got + ' want ' + want);
}
function ok(name, cond){ if (cond) pass++; else fails.push(name); }
function clone(o){ var t = {}; for (var k in o) t[k] = o[k]; return t; }
function barSum(r){ return r.cost + r.fee + r.shipPack + r.ad + r.refund + r.vat + r.net; }

var base = { price:29000, cost:12000, channel:'coupang', feeRate:10.8, taxType:'general',
  ship:2500, pack:300, fixed:1500, adMode:'amount', adAmount:0, roas:400, returnRate:0, simpleRate:15 };

/* 1. 기본값: 판매가 29,000 · 쿠팡 10.8% · 일반과세자, 광고·반품 0 */
var r = computeMargin(base);
eq('1.fee', r.fee, 3132);
eq('1.vat', r.vat, 11068 / 11);
eq('1.net', r.net, 10061.8);
eq('1.margin', r.margin, 34.7, 0.05);
eq('1.adRoom', r.adRoom, 11068);
eq('1.bepRoas', r.bepRoas, 262.0, 0.1);
eq('1.barSum(=판매가)', barSum(r), 29000, 0.001);

/* 2. 간이과세자: 소매 부가율 15% → 매출의 1.5% */
var s2 = clone(base); s2.taxType = 'simple';
r = computeMargin(s2);
eq('2.vat', r.vat, 435);
eq('2.net', r.net, 10633);
eq('2.adRoom', r.adRoom, 10633);
eq('2.barSum', barSum(r), 29000, 0.001);

/* 3. 목표 ROAS 400% → 광고비 = 매출/4, BEP는 광고와 무관 */
var s3 = clone(base); s3.adMode = 'roas';
r = computeMargin(s3);
eq('3.ad', r.ad, 7250);
eq('3.net', r.net, 3471.09);
eq('3.curRoas', r.curRoas, 400, 0.01);
eq('3.adRoom', r.adRoom, 11068);

/* 4. 반품·CS 충당 5% (VAT 공제 없는 비용) */
var s4 = clone(base); s4.returnRate = 5;
r = computeMargin(s4);
eq('4.refund', r.refund, 1450);
eq('4.net', r.net, 10061.8 - 1450);
eq('4.adRoom', r.adRoom, 11068 - 1595);
eq('4.bepRoas', r.bepRoas, 29000 / 9473 * 100, 0.1);
eq('4.barSum', barSum(r), 29000, 0.001);

/* 5. 로켓그로스: 수수료 11.8% + 입출고비 1,500 */
var s5 = clone(base); s5.channel = 'rocket'; s5.feeRate = 11.8;
r = computeMargin(s5);
eq('5.fee', r.fee, Math.round(29000 * 0.118) + 1500);
eq('5.net', r.net, (29000 - 4922 - 12000 - 2800) * 10 / 11);

/* 6. 입출고비는 로켓그로스에서만 붙는다 (쿠팡으로 바꿔도 새지 않음) */
var s6 = clone(base); s6.fixed = 1500;
r = computeMargin(s6);
eq('6.noFixed', r.fee, 3132);

/* 7. 자사몰 PG 3.3% */
var s7 = clone(base); s7.channel = 'own'; s7.feeRate = 3.3;
r = computeMargin(s7);
eq('7.fee', r.fee, 957);
eq('7.net', r.net, (29000 - 957 - 12000 - 2800) * 10 / 11);

/* 8. 적자: 광고비가 마진을 넘김 */
var s8 = clone(base); s8.adAmount = 12000;
r = computeMargin(s8);
eq('8.net', r.net, (29000 - 3132 - 12000 - 2800 - 12000) * 10 / 11);
ok('8.negative', r.net < 0);
eq('8.bepRoas', r.bepRoas, 29000 / 11068 * 100, 0.1);

/* 9. 역산: 목표 순수익 5,000원 → 22,800원(100원 올림) */
var s9 = solvePrice(5000, 'net', base);
eq('9.price', s9.price, 22800, 0.1);
eq('9.netAt', s9.at.net, 5000, 60);
eq('9.exactAlgebra', s9.exact, (5000 + (12000 + 2800) * 10 / 11) / ((1 - 0.108) * 10 / 11), 0.2);

/* 10. 역산: 목표 마진율 20% */
var s10 = solvePrice(20, 'margin', base);
eq('10.marginExact', computeMargin(clone(s10.at ? { price:s10.exact, cost:base.cost, channel:base.channel, feeRate:base.feeRate, taxType:base.taxType, ship:base.ship, pack:base.pack, fixed:base.fixed, adMode:base.adMode, adAmount:base.adAmount, roas:base.roas, returnRate:base.returnRate, simpleRate:base.simpleRate } : base)).margin, 20, 0.05);
eq('10.price', s10.price, Math.ceil(s10.exact / 100) * 100, 0.1);
ok('10.exactAbove20', s10.at.margin >= 20 - 0.001);

/* 11. 역산: 본전(순수익 0) 판매가 */
var s11 = solvePrice(0, 'net', base);
eq('11.price', s11.price, 16600, 0.1);
eq('11.netNearZero', s11.at.net, 0, 50);

/* 12. 도달 불가 목표는 null */
ok('12.impossible100', solvePrice(100, 'margin', base) === null);
var sb = clone(base); sb.taxType = 'simple';
ok('12b.impossibleSimple', solvePrice(100, 'margin', sb) === null);

/* 13. 스마트스토어 5.8% */
var s13 = clone(base); s13.feeRate = 5.8;
r = computeMargin(s13);
eq('13.fee', r.fee, 1682);

/* 14. 빈 값·0 입력에서 NaN 없음 */
var s14 = clone(base); s14.price = 0; s14.cost = 0;
r = computeMargin(s14);
ok('14.finite', isFinite(r.net) && isFinite(r.margin) && isFinite(r.vat) && isFinite(r.adRoom));
var s14b = clone(base); s14b.price = ''; s14b.cost = ''; s14b.adMode = 'roas'; s14b.roas = 0;
r = computeMargin(s14b);
ok('14b.finite', isFinite(r.net));

/* 15. 손익분기 ROAS는 현재 광고비와 무관 */
var s15 = clone(base); s15.adAmount = 5000;
eq('15.bepInvariant', computeMargin(base).bepRoas, computeMargin(s15).bepRoas, 0.0001);

/* 16. 복합 조건에서도 막대 합 = 판매가 */
var s16 = clone(base); s16.channel = 'rocket'; s16.feeRate = 11.8; s16.returnRate = 3; s16.adMode = 'roas'; s16.roas = 600;
r = computeMargin(s16);
eq('16.barSum', barSum(r), 29000, 0.001);
ok('16.finite', isFinite(r.net));

/* 17. 간이과세자 역산도 목표를 만족 */
var s17 = solvePrice(10000, 'net', sb);
eq('17.netAt', s17.at.net, 10000, 60);
ok('17.pricePositive', s17.price > 0);

/* 18. 원가·비용이 모두 0일 때 역산은 NaN이 아니라 숫자를 돌려준다 */
var s0 = clone(base);
s0.cost = 0; s0.ship = 0; s0.pack = 0; s0.adAmount = 0; s0.returnRate = 0; s0.feeRate = 0;
var z = solvePrice(0, 'net', s0);
ok('18a 객체 반환', z && typeof z === 'object');
ok('18b price 유한', z && isFinite(z.price));
ok('18c at 존재', z && z.at && isFinite(z.at.net));
var z2 = solvePrice(0, 'margin', s0);
ok('18d 목표 마진 0도 유한', z2 && isFinite(z2.price) && z2.at);

/* 19. 여러 조합에서 역산 결과는 항상 유한하고 목표를 넘긴다 */
var combos = [
  {cost:0, feeRate:0, adAmount:0}, {cost:0, feeRate:10.8, adAmount:0},
  {cost:30000, feeRate:20, adAmount:5000}, {cost:1, feeRate:0.1, adAmount:0}
];
var allFinite = true, allMet = true;
combos.forEach(function(c){
  var b = clone(base); assign(b, c);
  [0, 100, 5000].forEach(function(t){
    var r0 = solvePrice(t, 'net', b);
    if (!r0 || !isFinite(r0.price) || !r0.at || !isFinite(r0.at.net)) { allFinite = false; return; }
    if (r0.at.net + 0.01 < t) allMet = false;
  });
});
ok('19a 조합 모두 유한한 결과', allFinite);
ok('19b 조합 모두 목표 이상', allMet);

/* 20. 역산 불가(목표 마진 100%)는 null */
ok('20.impossible', solvePrice(100, 'margin', base) === null);
// ==TESTS-END==
