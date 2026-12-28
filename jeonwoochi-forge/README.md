# 네가 맞아라 (새 그림판)

`jeonwoochi-madang/`과 규칙은 똑같고, 인물 그림과 움직임만 새로 만든 판이에요. 이전 판은 그대로 있어요.

- 해 보기: https://redcrono.github.io/hand-magic-prototype/jeonwoochi-forge/
- 이전 그림과 나란히 보기: https://redcrono.github.io/hand-magic-prototype/jeonwoochi-forge/compare.html

## 그림은 어떻게 만들었나
코드로 그린 도트예요. 이미지 생성 AI로 그린 그림이 아니에요 (`art_source: code`).

- 인물의 뼈대, 옷, 표정, 자세는 이 게임을 위해 쓴 `art/*.py`가 그려요.
- 그 모양을 깨끗한 도트로 바꾸는 일(칸 고르기, 안쪽 선, 색 있는 테두리), 도트 검사, 동작 묶기, 게임 엔진용 내보내기는 [agent-sprite-forge](https://github.com/0x0funky/agent-sprite-forge) 1.1.2 (MIT, 커밋 6b4e565)가 해요. 그 코드는 여기 담지 않았어요.
- 건물, 산, 쌀가마, 인 동물, 하트는 이전 판의 그림 그대로예요 (`art/keep/`).

## 파일
- `sheets/` 다른 게임에도 쓸 수 있는 동작 시트. 인물마다 PNG 한 장과 Aseprite 형식 JSON(동작 이름, 장마다 걸리는 시간, 발끝 자리)
- `sprites.js` 이 게임이 쓰는 그림 묶음. `FORGE=<agent-sprite-forge 폴더> python3 art/build.py <낱장 폴더>`로 다시 만들어요 (numpy, Pillow)
- `FORGE=<폴더> python3 art/export.py <낱장 폴더> <새 폴더>` 검사하고 묶어서 Aseprite JSON과 Godot 4 파일로 내보내요
- `game.js`, `sound.js`, `fonts/`(갈무리11, SIL OFL 1.1), `test/`(쓰는 법은 이전 판과 같아요)

전우치 동작: idle, blink, run, seal1(인 모으기), seal2(도술 뻗기), taunt, hurt, happy, sad
포졸·장사: idle, run, wind(몽둥이 들기), hit, hurt, dizzy, bow · 사또 세 차림: idle, run, shout, hurt, dizzy, bow

그림은 모두 새로 그렸고, 고전 전우치전과 옛이야기에서만 가져왔어요.
