"""게임에 나오는 글자만 남긴 글꼴을 만든다 (671KB -> 18KB). 문구를 바꾸면 다시 돌린다.

  python3 art/subset_fonts.py           ../jeonwoochi/fonts/의 원본에서 fonts/를 다시 만듦
  python3 art/subset_fonts.py --check   빠진 글자가 있으면 알려 주고 실패로 끝남

필요한 것: pip install fonttools brotli
"""
import subprocess
import sys
from pathlib import Path

from fontTools.ttLib import TTFont

GAME = Path(__file__).resolve().parents[1]
FULL = GAME.parent / "jeonwoochi" / "fonts"
FONTS = ("Galmuri11.woff2", "Galmuri11-Bold.woff2")

text = "".join((GAME / f).read_text(encoding="utf-8") for f in ("index.html", "game.js", "sound.js"))
# 점수와 시간처럼 실행 중에 만들어지는 글자를 위해 영문자, 숫자, 기호는 모두 남긴다.
chars = {c for c in text if ord(c) > 0x7E} | {chr(c) for c in range(0x20, 0x7F)}

missing = 0
for name in FONTS:
    if "--check" not in sys.argv:
        subprocess.run([sys.executable, "-m", "fontTools.subset", str(FULL / name), "--text=" + "".join(sorted(chars)),
                        "--flavor=woff2", "--layout-features=*", f"--output-file={GAME / 'fonts' / name}"], check=True)
    full, small = (set(TTFont(d / name).getBestCmap()) for d in (FULL, GAME / "fonts"))
    lost = sorted(c for c in chars if ord(c) in full and ord(c) not in small)
    missing += len(lost)
    print(f"{name}: {(GAME / 'fonts' / name).stat().st_size:,}바이트, 빠진 글자 {len(lost)}개 {''.join(lost)}")
sys.exit(1 if missing else 0)
