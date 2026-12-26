# 네가 맞아라 (전우치 마당판)

전우치는 한 대도 때리지 않아요. 몽둥이가 올라간 순간 인을 맺어 맞을 사람을 바꾸고, 제 매를 제가 맞게 해요.
`jeonwoochi-action/`(횡스크롤 첫 판)을 처음부터 다시 설계한 새 싸움 한 판이에요. 옛 판은 그대로 남겨 뒀어요.

- 해 보기: https://redcrono.github.io/hand-magic-prototype/jeonwoochi-madang/
- 걷기: 방향키나 WASD, 휴대폰은 왼쪽 손잡이. 첫 인을 맺은 뒤에는 같은 키로 맞을 사람을 골라요
- 인: 호랑이(寅) Z·J, 뱀(巳) X·K, 말(午) C·L. 약 올리기는 스페이스

| 도술 | 인 | 하는 일 |
|---|---|---|
| 바꿔치기 | 호랑이 → 뱀 | 고른 사람과 자리를 바꿔요 |
| 얼굴 바꾸기 | 뱀 → 말 | 고른 사람에게 전우치 얼굴을 씌워요 |
| 밥알 나비 | 말 → 호랑이 | 둘레의 눈을 가려 서로 때리게 해요 |
| 천상 선관 | 말 → 뱀 → 호랑이 | 기세가 가득할 때, 모두 엎드려 이마를 찧어요 |

## 파일
- `game.js` 규칙과 그리기, `sound.js` 소리(모두 그 자리에서 만들어요), `sprites.js` 도트 묶음
- `art/` 도트를 새로 그리는 파이썬(Pillow). `python3 art/build.py`로 `sprites.js`를 다시 만들어요
- `test/` puppeteer-core와 @sparticuz/chromium이 든 폴더를 `PW_DIR`로 알려 주고 `node test/play.js`(봇), `node test/live.js <그림 폴더> [kb|land|port]`(키보드·터치), `node test/shots.js <그림 폴더>`
- `fonts/` 갈무리11 (SIL OFL 1.1)

그림은 모두 새로 그렸고, 고전 전우치전과 옛이야기에서만 가져왔어요.
