# Reels 34 effektlari (hammasi kodda sintez qilinadi). Ishga tushirish: python3 sfx.py
# Vaqtlar plan/beats.json dagi bo'limlardan olinadi (S[k] = bo'lim boshi).
import sys; sys.path.insert(0, "../_umumiy")
from sfxlib import *
import numpy as np
def shamol(d, kuch=1.0):  # past chastotali shovqin, to'lqinlanadi
    n = int(d * SR); t = np.arange(n) / SR
    y = lp(rng.standard_normal(n), 0.03) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)) * np.minimum(1, t / .4) * np.minimum(1, (d - t) / .4)
    return y * 3.0 * kuch
ONA = 22.0  # oyisining ovozi
put(0.15, pop(700), .6); put(0.5, ding(), .5)
for k in ["s1", "s2", "s3", "s4"]:
    put(S[k] - .05, whoosh(.4), .8); put(S[k] + .05, tick(), .5)
    put(S[k] + .4, pop(1000), .55)                     # Ali yozuvi
    put(S[k] + (.4 if k == "s3" else .8 if k != "s2" else .7) + .08, pop(760), .5)  # Vali yozuvi
put(S["s1"] + .9, sad(), .5)
put(S["s2"] + .2, shamol(S["s3"] - S["s2"] - .2), .55)
put(ONA - .15, pop(600), .6)
put(S["tw"], hit(), .8)
put(S["s4"] + 1.2, sad(), .35)
put(S["end"], whoosh(.5), .8); put(S["end"] + .35, ding(), .7)
save()
