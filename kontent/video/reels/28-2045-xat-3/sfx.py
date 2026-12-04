# Reels 28 · 3-qism effektlari — hammasi sintez (../_umumiy/sfxlib.py)
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
put(0.05, whoosh(0.5), 0.5); put(0.75, click(), 0.8); put(0.8, tick(), 0.4); put(1.1, thump(), 0.3)   # qulf ochiladi
put(S["a"] - .15, rip(0.4), 0.35); typing(S["a"], E["a"] - .1, 0.15)
put(S["b1"] - .1, whoosh(0.4), 0.55)
put(S["b1"] + .45, pop(700), 0.45); put(S["b1"] + 1.95, buzz(0.3, 140), 0.35); put(S["b1"] + 2.0, pop(500), 0.4)
put(S["c"] - .1, whoosh(0.35), 0.5); put(S["c"] + 2.0, thump(), 0.45)   # tarozi bosiladi
put(S["d1"] - .1, whoosh(0.35), 0.5)
for i in range(10): put(S["d1"] + .3 + i * (E["d1"] - S["d1"] - .3) / 10, click(), 0.6)
put(S["d2"] + .1, pop(900), 0.45)
put(S["e1"] - .1, whoosh(0.6), 0.45)
typing(S["e1"] + .2, E["e1"], 0.15); put(S["e2"], buzz(0.3), 0.3)   # kelajak = ???
for i in range(3): put(S["e2"] + .9 + i * (E["e2"] - S["e2"] - .9) / 3, click(), 0.4)   # ??? o'chadi
typing(S["f"] + .5, E["f"] - .1, 0.15)
put(E["f"] + .1, ding(), 0.4)
put(E["f"] + 1.15, whoosh(0.45), 0.55)
save()
