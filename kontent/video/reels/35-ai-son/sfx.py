# Reels 35 effektlari (kodda sintez). Ishga tushirish: python3 sfx.py. Vaqtlar plan/beats.json dan.
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
NUMS = [1.35, 1.03, 1.25, 1.44, 1.29]  # sahna.html bilan bir xil
put(0.15, pop(700), .6); put(0.5, ding(), .45)
put(S["q"] - .05, whoosh(.4), .8); put(S["q"] + .3, pop(900), .5)
for i, k in enumerate(["r1", "r2", "r3", "r4", "r5"]):
    put(S[k] - .05, whoosh(.35), .7)
    put(S[k] + NUMS[i], thump(), .8); put(S[k] + NUMS[i] + .05, pop(1100), .55)   # raqam chiqadi
    if k in ("r3", "r5"): put(S[k] + NUMS[i] + .45, ding(), .7)              # «Yana?!»
    else: put(S[k] + NUMS[i] + .45, tick(), .45)
put(S["sum"], hit(), .8)
put(S["end"], whoosh(.5), .8); put(S["end"] + .35, ding(), .7)
save()
