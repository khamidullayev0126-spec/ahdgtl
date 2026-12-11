# Reels 33 effekt tovushlari — hammasi sintez (../_umumiy/sfxlib.py). Vaqtlar plan/beats.json dan.
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
put(0.05, whoosh(0.35), 0.6); put(0.2, thump(), 0.55)                                   # hook
for i in range(10): put(0.2 + i * 0.2, tick(), 0.25)                                    # hisoblagich aylanadi
put(2.35, pop(900), 0.5); put(2.4, ding(), 0.45)                                        # 4 200+ 😳
g0 = S["h2"]; put(g0, whoosh(0.3), 0.5); put(g0 + 1.05, thump(), 0.6)                  # quti ochiladi
put(g0 + 1.2, pop(700), 0.5); put(g0 + 1.3, ding(), 0.5)                                # kupon + konfetti
P0 = S["p1"]; T = lambda w: P0 + (w - 6.453) / 1.04
for x in [P0, T(7.387), T(8.44)]: put(x, whoosh(0.25), 0.4); put(x + 0.15, pop(600), 0.35)   # narx qatorlari
for i in range(3): put(T(9.28) + i * .35, click(), 0.4); put(T(9.28) + i * .35 + .25, pop(900), 0.35)  # chizish + yangi narx
put(S["o0"] - 0.15, whoosh(0.4), 0.6)                                                   # telefon
for x in [S["o2"] - .1, S["o2"] + .75, S["o3"] + .1, S["o4"] - .05, S["o5"] - .45]: put(x, click(), 0.55)  # bosishlar
for i in range(4): put(S["o4"] + .1 + i * .18, tick(), 0.3)                             # PRO1 yoziladi
put(S["o5"] + .1, ding(), 0.6); put(S["o5"] + .5, pop(900), 0.45)                       # narx kamaydi
put(S["s1"] - 0.1, whoosh(0.4), 0.6)
for i in range(5): put(S["s1"] + .1 + i * .12, pop(500 + i * 80), 0.35)                 # 5 ta chipta
put(S["s1"] + (20.0 - 19.013) / 1.04, thump(), 0.55)                                    # 17-dekabr
put(S["c1"], whoosh(0.45), 0.65); put(S["c1"] + .7, pop(800), 0.45); put(S["c1"] + 1.2, ding(), 0.45)
save()
