#!/usr/bin/env python3
"""index.html의 코어 블록을 떼어 quickjs에서 test-quote.js를 실행한다."""
import json
import pathlib
import sys

import quickjs

HERE = pathlib.Path(__file__).resolve().parent
html = (HERE / "index.html").read_text(encoding="utf-8")

START = "/* ==QUOTE-CORE-START== */"
END = "/* ==QUOTE-CORE-END== */"
if START not in html or END not in html:
    sys.exit("코어 블록 마커를 찾지 못했습니다")
core = html.split(START, 1)[1].split(END, 1)[0]
tests = (HERE / "test-quote.js").read_text(encoding="utf-8")

ctx = quickjs.Context()
ctx.eval(core)
out = ctx.eval(tests)
res = json.loads(out) if isinstance(out, str) else out

for f in res["fails"]:
    print("FAIL", f)
print(f"{res['pass']} passed, {len(res['fails'])} failed")
sys.exit(1 if res["fails"] else 0)
