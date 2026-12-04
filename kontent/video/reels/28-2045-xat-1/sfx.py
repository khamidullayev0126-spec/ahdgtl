# Reels 28 · 1-qism effektlari — hammasi sintez (../_umumiy/sfxlib.py)
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
put(0.0, glitch(0.9), 0.35); put(0.05, whoosh(0.5), 0.5)
put(0.75, ding(), 0.45)                                               # bildirishnoma
typing(S["a"] + .1, E["a"], 0.15); typing(S["b"], E["b"] - .3, 0.15)  # xat yoziladi
put(S["c"] - .15, whoosh(0.35), 0.55)
dc = E["c"] - S["c"]
for i in range(4): put(S["c"] + i * dc / 4.5 + .3, pop(500 + 90 * i), 0.5)   # bloklar ulanadi
put(S["d1"] - .1, whoosh(0.35), 0.55)
o = S["d1"]
typing(o + .52, o + 1.2, 0.15); typing(o + 1.88, o + 2.6, 0.15); typing(o + 3.08, o + 3.6, 0.15)
put(o + 2.45, pop(900), 0.4)
for i in range(3): put(o + 3.4 + i * .15, pop(700 + 100 * i), 0.35)
put(S["d2"] - .1, whoosh(0.4), 0.5)
put(S["e1"] - .1, whoosh(0.4), 0.55)
for i in range(3): put(S["e1"] + .5 + i * .3, thump(), 0.35)            # konvertlar
put(S["e2"] + .1, ding(), 0.3)
put(S["f1"] - .1, whoosh(0.45), 0.55); put(S["f1"] + .2, rip(0.4), 0.3)
for i in range(7): put(S["f2"] + i * .24, tick(), 0.35)
put(S["g"] - .05, whoosh(0.45), 0.6); put(S["g"] + .35, ding(), 0.45)
save()
