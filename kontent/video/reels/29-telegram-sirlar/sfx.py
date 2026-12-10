# Reels 29 effekt tovushlari — hammasi sintez (../_umumiy/sfxlib.py). Vaqtlar plan/beats.json dan.
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
put(0.1, whoosh(0.35), 0.6); put(0.3, thump(), 0.6)                          # hook kartasi, «5»
put(S["h2"], buzz(0.4), 0.45); put(S["h2"] + 0.25, pop(500), 0.45)           # ogohlantirish + qulf
put(S["a1"] - 0.25, whoosh(0.4), 0.6); put(S["a1"] + 0.3, click(), 0.8)      # 1 · menyu
put(S["a2"], ding(), 0.4)
put(S["b1"] - 0.1, whoosh(0.3), 0.5); put(S["b1"] + 0.5, pop(800), 0.4); put(S["b2"], click(), 0.8); put(S["b2"] + 0.2, ding(), 0.4)
put(S["c1"] - 0.1, whoosh(0.35), 0.55); put(S["c1"] + 0.7, pop(700), 0.4); put(S["c2"] + 1.7, click(), 0.9); put(S["c2"] + 1.8, ding(), 0.45)
put(S["d1"] - 0.1, whoosh(0.35), 0.55); put(S["d2"], pop(700), 0.4); put(S["d2"] + 1.5, pop(800), 0.4); put(S["d3"] + 0.6, buzz(0.3), 0.4)
put(S["e1"] - 0.1, whoosh(0.4), 0.6); put(S["e1"] + 0.5, pop(600), 0.45)
put(S["e2"] + 0.3, whoosh(0.3), 0.5); put(S["e2"] + 1.0, ding(), 0.55)
put(S["f1"], whoosh(0.45), 0.7)
for i in range(5): put(S["f1"] + 0.5 + i * 0.22, tick(), 0.25)
put(S["f1"] + 1.7, ding(), 0.5)
save()
