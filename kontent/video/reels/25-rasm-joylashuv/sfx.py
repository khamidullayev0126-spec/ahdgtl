# Reels 25 effekt tovushlari — hammasi sintez (../_umumiy/sfxlib.py). Vaqtlar plan/beats.json dan.
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
put(0.1, whoosh(0.35), 0.6); put(0.35, pop(600), 0.45)                      # rasm kartasi
put(E["h1"] - 0.9, whoosh(0.3), 0.5); put(E["h1"] - 0.75, pop(900), 0.4)     # «Yuborildi»
put(S["h2"] - 0.1, whoosh(0.4), 0.6); put(S["h2"] + 0.55, thump(), 0.7)      # xarita + pin tushadi
put(S["h2"] + 0.9, pop(700), 0.4)
put(S["a1"] - 0.1, whoosh(0.35), 0.6); put(S["a1"] + 0.4, pop(700), 0.4); put(S["a1"] + 0.9, pop(800), 0.4)
put(S["a2"] + 0.5, buzz(0.4), 0.45)                                           # joylashuv qatori silkinadi
put(S["a3"] + 0.3, pop(900), 0.4)
put(S["b1"] - 0.1, whoosh(0.35), 0.6); put(S["b1"] + 0.2, pop(600), 0.45); put(S["b2"] + 0.2, buzz(0.35), 0.4)
put(S["b3"], pop(800), 0.45); put(S["b3"] + 1.0, ding(), 0.45)
put(S["c1"] - 0.1, whoosh(0.35), 0.6)
for i in range(4): put(S["c1"] + 0.3 + i * 0.16, tick(), 0.18)
put(S["c2"] + 1.0, click(), 1.0); put(S["c2"] + 1.05, pop(500), 0.5); put(S["c2"] + 1.4, ding(), 0.45)
put(S["e1"], whoosh(0.45), 0.7); put(S["e1"] + 0.4, ding(), 0.5)
save()
