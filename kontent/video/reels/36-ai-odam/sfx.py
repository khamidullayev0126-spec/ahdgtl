# Reels 36 effektlari (kodda sintez). Ishga tushirish: python3 sfx.py. Vaqtlar plan/beats.json dan.
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
SUNS = [1.25, .91, .81, 1.23, .75]  # sahna.html bilan bir xil
put(0.15, pop(700), .6); put(0.5, ding(), .45)
put(S["q"] - .05, whoosh(.4), .8); put(S["q"] + .3, pop(900), .5)
for i, k in enumerate(["r1", "r2", "r3", "r4", "r5"]):
    put(S[k] - .05, whoosh(.35), .7); put(S[k] + .2, pop(1000), .5)
    put(S[k] + SUNS[i], ding(), .55)                 # «quyosh» belgisi qatorga tushadi
put(S["sum"], hit(), .8); put(S["sum"] + .5, ding(), .6)
put(S["end"], whoosh(.5), .8); put(S["end"] + .35, ding(), .7)
save()
