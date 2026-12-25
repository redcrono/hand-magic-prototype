/* 현장 견적서 — 계산·집계·부가세·텍스트 로직 단위 테스트
   실행: python3 run-tests.py   (quickjs 엔진에서 index.html의 ==QUOTE-CORE== 블록을 떼어 실행)
   다른 엔진을 쓸 경우: index.html의 코어 블록 + 이 파일(IIFE)을 이어 붙여 실행하면 된다. */
(function(){
  var pass = 0, fails = [];
  function eq(name, got, want){
    if (got === want) { pass++; }
    else { fails.push(name + ': got ' + JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
  }
  function near(name, got, want, tol){
    tol = (tol === undefined) ? 0.001 : tol;
    if (Math.abs(got - want) <= tol) { pass++; }
    else { fails.push(name + ': got ' + got + ' want ' + want); }
  }
  function ok(name, cond){ if (cond) { pass++; } else { fails.push(name); } }
  function has(name, hay, needle){
    if (String(hay).indexOf(needle) >= 0) { pass++; }
    else { fails.push(name + ': "' + needle + '" 없음 → ' + String(hay).replace(/\n/g, ' | ')); }
  }

  /* ---------- 1. 합계·부가세 ---------- */
  var two = [{name:'출장비', qty:1, price:30000}, {name:'배관', qty:2, price:80000}];

  var t = computeTotals(two, 'excluded');
  eq('1a supply', t.supply, 190000);
  eq('1a vat', t.vat, 19000);
  eq('1a total', t.total, 209000);

  t = computeTotals(two, 'included');
  eq('1b total=공급가', t.total, 190000);
  eq('1b vat=공급가/11', t.vat, 17273);
  eq('1b net', t.net, 172727);

  t = computeTotals(two, 'none');
  eq('1c vat 0', t.vat, 0);
  eq('1c total', t.total, 190000);

  eq('1d 빈 품목', computeTotals([], 'excluded').total, 0);
  eq('1e null 안전', computeTotals(null, 'excluded').total, 0);

  /* 수량 소수·0, 문자열 입력 */
  eq('1f 소수 수량', computeTotals([{qty:1.5, price:10000}], 'none').supply, 15000);
  eq('1g 수량 0', computeTotals([{qty:0, price:99000}], 'none').supply, 0);
  eq('1h 문자열 단가', computeTotals([{qty:'2', price:'15,000'}], 'none').supply, 30000);
  eq('1i 부가세 반올림', computeTotals([{qty:1, price:12345}], 'excluded').vat, 1235);
  eq('1j 총액 반올림 없음', computeTotals([{qty:1, price:12345}], 'excluded').total, 13580);

  /* ---------- 2. 금액 표기 ---------- */
  eq('2a 0원', fmtWon(0), '0원');
  eq('2b 1000원', fmtWon(1000), '1,000원');
  eq('2c 1234567', fmtWon(1234567), '1,234,567원');
  eq('2d 음수', fmtWon(-500), '-500원');
  eq('2e 콤마 문자열', fmtWon('12,000'), '12,000원');
  eq('2f 소수 반올림', fmtWon(1000.6), '1,001원');
  eq('2g fmtNum 999', fmtNum(999), '999');
  eq('2h fmtNum 1000000', fmtNum(1000000), '1,000,000');

  /* ---------- 3. 견적번호·날짜 ---------- */
  eq('3a 번호 1자리', quoteNo('2026-12-15', 3), 'Q20261215-03');
  eq('3b 번호 2자리', quoteNo('2026-12-15', 12), 'Q20261215-12');
  eq('3c 번호 0', quoteNo('2026-12-01', 0), 'Q20261201-00');
  eq('3d 유효기간 +7', addDays('2026-12-15', 7), '2026-12-22');
  eq('3e 월 넘김', addDays('2026-12-28', 7), '2027-01-04');
  eq('3f 0일', addDays('2026-12-15', 0), '2026-12-15');
  eq('3g 윤년', addDays('2028-02-28', 1), '2028-02-29');
  ok('3h 날짜 유효', isValidDateStr('2026-12-15') === true);
  ok('3i 날짜 무효(13월)', isValidDateStr('2026-13-01') === false);
  ok('3j 날짜 무효(2월30일)', isValidDateStr('2026-02-30') === false);

  var qs = [
    {date:'2026-12-15', no:'Q20261215-01'},
    {date:'2026-12-15', no:'Q20261215-02'},
    {date:'2026-12-14', no:'Q20261214-07'}
  ];
  eq('3k 다음 번호', nextSeq(qs, '2026-12-15'), 3);
  eq('3l 다른 날짜 다음 번호', nextSeq(qs, '2026-12-13'), 1);
  eq('3m 빈 이력', nextSeq([], '2026-12-15'), 1);

  /* ---------- 4. 정규화 ---------- */
  var nq = normalizeQuote({items:[{name:'a', qty:'2', price:'1000'}], channel:'인스타'});
  eq('4a 알 수 없는 채널 → 기타', nq.channel, '기타');
  eq('4b 상태 기본값', nq.status, 'sent');
  eq('4c 유효기간 기본 7일', nq.validDays, 7);
  eq('4d 수량 숫자화', nq.items[0].qty, 2);
  ok('4e 유효일자 자동', isValidDateStr(nq.validUntil));
  var nq2 = normalizeQuote({date:'2026-12-15', validDays:14, items:[]});
  eq('4f 유효일자 = 발행+14', nq2.validUntil, '2026-12-29');
  eq('4g 성사 상태 유지', normalizeQuote({status:'won'}).status, 'won');

  /* ---------- 5. 유입경로 집계 ---------- */
  var quotes = [
    {channel:'당근', items:[{qty:1, price:100000}], vatMode:'none', status:'sent', date:'2026-12-15'},
    {channel:'당근', items:[{qty:1, price:200000}], vatMode:'excluded', status:'won', date:'2026-12-10'},
    {channel:'숨고', items:[{qty:1, price:50000}], vatMode:'none', status:'won', date:'2026-11-02'},
    {channel:'기타', items:[{qty:1, price:30000}], vatMode:'none', status:'sent', date:'2026-12-01'}
  ];
  var rows = reportByChannel(quotes);
  eq('5a 채널 수', rows.length, 5);
  eq('5a 첫 행 = 금액 최대(당근)', rows[0].channel, '당근');
  eq('5b 당근 건수', rows[0].count, 2);
  eq('5c 당근 금액(부가세 포함 합계)', rows[0].amount, 320000);
  eq('5d 당근 성사 건수', rows[0].wonCount, 1);
  eq('5e 당근 성사 금액', rows[0].wonAmount, 220000);
  eq('5f 숨고 금액', rows[1].channel === '숨고' ? rows[1].amount : -1, 50000);
  eq('5g 빈 채널은 0', reportByChannel([]).filter(function(r){ return r.channel === '네이버'; })[0].count, 0);
  eq('5h 성사율 집계', summarize(quotes).rate, 50);
  eq('5i 전체 금액', summarize(quotes).amount, 400000);
  eq('5j 성사 금액 합', summarize(quotes).wonAmount, 270000);
  ok('5k 이번 달 필터', inMonth({date:'2026-12-01'}, '2026-12') === true && inMonth({date:'2026-11-30'}, '2026-12') === false);

  /* ---------- 6. 카톡 텍스트 ---------- */
  var profile = {company:'기영설비', owner:'이기영', phone:'010-3297-2710', bank:'우리은행', acct:'1002-123-456789', acctName:'이기영'};
  var q = normalizeQuote({
    no:'Q20261215-01', date:'2026-12-15', validDays:7, customer:'김사장', site:'서울 중구 난계로 130',
    channel:'당근', vatMode:'excluded', memo:'자재비 변동 가능',
    items:[{name:'출장·점검비', qty:1, price:30000}, {name:'배관 교체', qty:2, price:80000}],
    status:'sent'
  });
  var txt = quoteText(q, profile);
  has('6a 견적번호', txt, '[견적서 Q20261215-01]');
  has('6b 업체·연락처', txt, '기영설비 010-3297-2710');
  has('6c 고객', txt, '고객: 김사장');
  has('6d 품목 계산', txt, '· 배관 교체 2 × 80,000원 = 160,000원');
  has('6e 공급가', txt, '공급가 190,000원');
  has('6f 부가세', txt, '부가세(10%) 19,000원');
  has('6g 합계', txt, '합계 209,000원');
  has('6h 유효기간', txt, '유효 2026-12-22까지');
  has('6i 계좌', txt, '입금: 우리은행 1002-123-456789 (이기영)');
  has('6j 특이사항', txt, '특이사항: 자재비 변동 가능');
  eq('6k 줄 수 제한', txt.split('\n').length < 20, true);
  var tInc = quoteText(normalizeQuote({no:'Q1', items:[{name:'a', qty:1, price:110000}], vatMode:'included'}), {});
  has('6l 포함 표기', tInc, '(부가세 포함)');
  ok('6m 포함 금액 110,000', tInc.indexOf('합계 110,000원') >= 0);
  has('6n 포함일 때 공급가는 부가세를 뺀 금액', tInc, '공급가 100,000원');

  /* ---------- 7. 기본 프리셋 ---------- */
  ok('7a 프리셋 8개', DEFAULT_PRESETS.length === 8);
  ok('7b 프리셋 이름 존재', DEFAULT_PRESETS.every(function(p){ return p.name && typeof p.price === 'number'; }));
  ok('7c 채널 5개 고정', CHANNELS.length === 5 && CHANNELS[0] === '당근' && CHANNELS[4] === '기타');

  /* ---------- 8. 깨진 입력·저장값 방어 ---------- */
  var e1 = normalizeQuote(null);
  ok('8a null 견적도 객체', e1 && typeof e1 === 'object');
  eq('8b null → 품목 빈 배열', e1.items.length, 0);
  var e2 = normalizeQuote({items:5, customer:{a:1}, memo:['x'], no:123});
  eq('8c 배열 아닌 품목 → 빈 배열', e2.items.length, 0);
  eq('8d 객체 고객 → 빈 문자열', e2.customer, '');
  eq('8e 배열 메모 → 빈 문자열', e2.memo, '');
  eq('8f 숫자 견적번호는 문자로', e2.no, '123');
  var e3 = normalizeQuote({items:[null, {name:'a', qty:-2, price:-100}]});
  eq('8g null 품목 안전', e3.items.length, 2);
  eq('8h 음수 수량 → 0', e3.items[1].qty, 0);
  eq('8i 음수 단가 → 0', e3.items[1].price, 0);
  eq('8j 음수 합계 불가', computeTotals(e3.items, 'excluded').total, 0);
  eq('8k 이상한 부가세 → none', normalizeQuote({vatMode:'x'}).vatMode, 'none');
  eq('8l clampNum 음수', clampNum(-5, 0), 0);
  eq('8m clampNum 문자', clampNum('abc', 0), 0);
  eq('8n clampNum 상한', clampNum(50, 0, 10), 10);

  /* 수량 표기 */
  eq('9a 정수 수량', fmtQty(2), '2');
  eq('9b 소수 수량', fmtQty(1.5), '1.5');
  eq('9c 소수 수량 끝 0 제거', fmtQty(1.20), '1.2');
  eq('9d 큰 수량 콤마', fmtQty(1234.25), '1,234.25');
  eq('9e 음수 수량 → 0', fmtQty(-3), '0');
  eq('9f 문자열 수량', fmtQty('3'), '3');
  has('9g 소수 수량 텍스트', quoteText({no:'Q1', items:[{name:'시간당', qty:1.5, price:40000}], vatMode:'none'}), '1.5 × 40,000원 = 60,000원');

  return JSON.stringify({pass:pass, fails:fails});
})();
