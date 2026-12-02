# Reels 27 effekt tovushlari — hammasi sintez (../_umumiy/sfxlib.py)
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
put(0.1, whoosh(0.35), 0.6); put(0.3, pop(500), 0.45)
put(S["h2"] - 0.05, whoosh(0.3), 0.5); put(S["h2"] + 0.2, hit(), 0.5)        # «Sinfdoshim» ochiladi
put(E["h2"] + 0.1, pop(800), 0.35)
put(S["a1"] - 0.1, whoosh(0.35), 0.6); put(S["a1"] + 0.2, pop(650), 0.45); put(S["a2"] + 0.2, pop(800), 0.45)
put(S["b1"] - 0.1, whoosh(0.35), 0.6)
for i, dt in enumerate([0, .55, 1.05]): put(S["b2"] + dt, pop(700 + 120 * i), 0.45)
put(S["c1"] - 0.1, whoosh(0.35), 0.6)
for i in range(4): put(S["c1"] + 0.15 + i * 0.1, pop(900 + 60 * i), 0.25)
put(S["c1"] + 0.5, scribble(0.4), 0.6)
put(S["c2"], whoosh(0.4), 0.55); put(S["c2"] + 0.35, thump(), 0.5)            # videodan kadr
put(S["d1"] - 0.1, whoosh(0.35), 0.6); put(S["d2"], pop(600), 0.5); put(S["d2"] + 0.3, ding(), 0.5)
put(S["e1"], whoosh(0.45), 0.7); put(S["e1"] + 0.4, ding(), 0.45)
save()
