# Reels 26 effekt tovushlari — hammasi sintez (../_umumiy/sfxlib.py)
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
put(0.1, whoosh(0.35), 0.6); put(0.2, pop(600), 0.45)
put(E["h1"] - 0.5, scribble(0.4), 0.8)                                     # chizib tashlash
put(S["h2"], pop(850), 0.5); put(E["h2"], ding(), 0.35)
put(S["a1"] - 0.1, whoosh(0.35), 0.6)
for k in ("a2", "a3", "a4"): typing(S[k], E[k], 0.35)                       # buyruq yozilmoqda
put(E["a4"] + 0.1, pop(1000), 0.5)                                          # yuborish
put(S["b1"] - 0.1, whoosh(0.35), 0.6); put(S["b1"] + 0.1, pop(700), 0.45)
put(S["b2"] + 1.0, pop(900), 0.45)                                          # «go»
put(S["b3"] + 0.4, buzz(0.35), 0.4); put(S["b3"] + 0.45, pop(600), 0.4)      # xato
put(S["c1"] - 0.1, whoosh(0.35), 0.6)
for i in range(5): put(S["c1"] + 0.3 + i * 0.18, pop(700 + 80 * i) if i != 2 else buzz(0.2), 0.35)
put(S["c1"] + 1.3, ding(), 0.45)
put(S["e1"], whoosh(0.45), 0.7); put(S["e1"] + 0.4, ding(), 0.45)
for i in range(4): put(S["e2"] + i * 0.15, pop(800 + 100 * i), 0.3)
save()
