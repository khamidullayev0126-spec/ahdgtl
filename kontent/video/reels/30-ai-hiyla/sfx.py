# Reels 30 effekt tovushlari — hammasi sintez (../_umumiy/sfxlib.py). Vaqtlar plan/beats.json dan.
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
put(0.1, whoosh(0.35), 0.6); put(0.3, thump(), 0.6)                                    # hook
put(S["h1"] + 1.2, pop(500), 0.45); put(S["h2"], pop(800), 0.4)
for q, qc, a, ok in [("q1a", "q1c", "a1", S["a1"] + 1.3), ("q2a", "q2c", "a2", S["a2b"] + 1.7), ("q3a", "q3b", "a3", S["a3"] + 1.1)]:
    put(S[q] - 0.15, whoosh(0.35), 0.55); put(S[q] + 0.5, pop(700), 0.4)            # savol kartasi
    g0, g1 = E[qc] + 0.05, S[a] - 0.05
    for i in range(3): put(g0 + i * (g1 - g0) / 3, tick(), 0.55)                       # 3-2-1
    put(S[a] - 0.2, whoosh(0.3), 0.5)                                                   # ekran yozuvi
    put(ok, ding(), 0.6); put(ok + 0.05, pop(900), 0.35)                               # «To'g'ri!»
put(S["e1"], whoosh(0.45), 0.7); put(S["e1"] + 0.3, thump(), 0.6)
put(S["e2"], buzz(0.3), 0.35); put(S["f1"], pop(800), 0.45); put(S["f1"] + 0.3, ding(), 0.45)
save()
