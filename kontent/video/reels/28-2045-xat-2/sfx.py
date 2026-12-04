# Reels 28 · 2-qism effektlari — hammasi sintez (../_umumiy/sfxlib.py)
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
put(0.1, whoosh(0.7), 0.6); put(0.75, thump(), 0.45)                  # konvert tushadi
put(S["a1"] - .2, rip(0.45), 0.35)                                      # ochiladi
typing(S["a1"], E["a1"], 0.15); typing(S["a2"], E["a2"] - .2, 0.15)
put(S["b1"] - .1, whoosh(0.35), 0.55)
for i in range(3): put(S["b2"] + .4 + i * .3, buzz(0.18, 120), 0.3)
put(S["c1"] - .1, whoosh(0.3), 0.5); put(S["c1"] + .2, buzz(0.5, 80), 0.45)
for i in range(4): put(S["c2"] + .25 + i * .12, thump(), 0.3)          # sayt sinadi
put(S["d1"] - .1, whoosh(0.35), 0.5)
typing(S["d1"] + .3, E["d1"], 0.15); typing(S["d2"], E["d2"] + .2, 0.15)
put(S["e"] - .1, whoosh(0.35), 0.5); put(S["e"] + 1.65, ding(), 0.45)  # ✕ → ✓
put(S["f"] - .1, whoosh(0.35), 0.5)
for i in range(4): put(S["f"] + .6 + i * .5, pop(600 + 120 * i), 0.4)
put(S["g1"] - .1, whoosh(0.45), 0.55); put(S["g1"] + .3, hit(), 0.35)
put(E["g2"] + .2, whoosh(0.45), 0.55); put(E["g2"] + .55, ding(), 0.4)
save()
