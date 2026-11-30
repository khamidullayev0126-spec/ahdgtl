# Reels 23 tovush effektlari — hammasi kodda sintez qilinadi (tayyor/litsenziyali fayl ishlatilmagan).
# Natija: ref/sfx.wav (48 kHz, stereo). Vaqtlar plan/beats.json dan olinadi — vizual hodisalar bilan bir xil.
import json, wave, numpy as np
SR = 48000
B = json.load(open("plan/beats.json")); S = {k: v["t"] for k, v in B["seg"].items()}; W = B["w"]; END = B["end"]
N = int((END + 0.5) * SR)
out = np.zeros(N)
rng = np.random.default_rng(18)

def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)

def put(t0, x, gain=1.0):
    i = int(t0 * SR)
    if i >= N: return
    x = x[: N - i]
    out[i:i + len(x)] += x * gain

def lp(x, k):  # oddiy past chastotali filtr
    y = np.copy(x)
    for i in range(1, len(y)): y[i] = y[i - 1] + k * (y[i] - y[i - 1])
    return y

def pop(f=900):
    n = int(0.12 * SR); t = np.arange(n) / SR
    fr = f * (1 + 1.5 * np.exp(-t / 0.015))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(n, 0.001, 0.035)

def thump():
    n = int(0.5 * SR); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * np.cumsum(55 + 90 * np.exp(-t / 0.04)) / SR) * env(n, 0.001, 0.16)
    click = rng.standard_normal(n) * env(n, 0.0005, 0.01)
    return body * 1.2 + click * 0.4

def rip(d=0.55):
    n = int(d * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    crackle = (rng.random(n) < 0.004) * rng.standard_normal(n) * 3
    shape = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7
    return (nz - lp(nz, 0.25) + crackle) * shape * 0.35

def whoosh(d=0.35):
    n = int(d * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    k = 0.02 + 0.25 * (t / d)
    y = np.zeros(n); acc = 0
    for i in range(n): acc += k[i] * (nz[i] - acc); y[i] = acc
    return y * np.sin(np.pi * t / d) ** 2 * 0.9

def click():
    n = int(0.03 * SR)
    return rng.standard_normal(n) * env(n, 0.0003, 0.004) * 0.5

def tick():
    n = int(0.15 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1600 * t) + 0.5 * np.sin(2 * np.pi * 2400 * t)) * env(n, 0.0005, 0.03)

def ding():
    n = int(1.2 * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for f, a, d in [(1046.5, 1, .6), (1318.5, .7, .5), (1568, .6, .45), (2093, .3, .3)]:
        y += a * np.sin(2 * np.pi * f * t) * env(n, 0.002, d)
    return y * 0.35

def scribble(d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n); hp = nz - lp(nz, 0.4)
    return hp * (0.5 + 0.5 * np.sin(2 * np.pi * 14 * t)) * np.sin(np.pi * t / d) * 0.25


def buzz(d=0.35, f=95):
    n = int(d * SR); t = np.arange(n) / SR
    sq = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + 0.3 * rng.standard_normal(n)
    return lp(sq, 0.3) * np.sin(np.pi * t / d) * 0.6
def glitch(d=0.7):
    n = int(d * SR); y = np.zeros(n)
    for k in range(9):
        a = int(rng.random() * (n - 2000)); L = int(400 + rng.random() * 3000)
        f = 200 + rng.random() * 1400; t = np.arange(L) / SR
        y[a:a+L] += np.sign(np.sin(2 * np.pi * f * t)) * 0.4
    return y
def sad():
    n = int(0.9 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(520 - 260 * t / 0.9) / SR) * env(n, 0.01, 0.5) * 0.4
def hit():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 70 * t) * env(n, 0.002, 0.45) + 0.5 * np.sin(2 * np.pi * 140 * t) * env(n, 0.002, 0.25) + rng.standard_normal(n) * env(n, 0.0005, 0.03) * 0.5)

# --- Reels 23 hodisalari ---
def typing(t0, t1, gain=0.5):
    t = t0
    while t < t1: put(t, click(), gain); t += 0.05 + 0.04 * rng.random()
put(0.05, whoosh(0.35), 0.7); put(0.8, hit(), 0.6); put(0.85, pop(300), 0.5)        # «21 ta ilova»
put(S["m1"] - 0.1, whoosh(0.35), 0.6); put(S["m1"] + 0.1, pop(600), 0.4); put(S["m1"] + 0.3, pop(700), 0.4)
put(S["m2"], pop(900), 0.5); put(S["m3"], hit(), 0.6)
put(S["s1"] - 0.1, whoosh(0.35), 0.6); typing(S["s1"] + 0.2, S["s1"] + 0.8)
t = S["s1"] + 0.9
while t < S["s3"]: put(t, tick(), 0.12); t += 0.15
for k in ["s3", "s4", "s5"]: put(S[k], pop(800), 0.5)
typing(S["p"] + 1.35, S["p"] + 1.6, 0.7); put(S["p"] + 1.65, pop(500), 0.6); put(S["p"] + 2.1, ding(), 0.6)
put(S["r"] - 0.2, whoosh(0.35), 0.6); put(S["r"] + 0.3, whoosh(1.3), 0.5)            # parda
put(S["r"] + 1.7, ding(), 0.8); put(S["r"] + 1.7, pop(700), 0.5)
put(S["q1"], hit(), 0.6); put(S["q2"], pop(800), 0.4); put(S["q3"], pop(900), 0.4)
put(S["cta"], whoosh(0.45), 0.7)

out = out / max(1e-9, np.max(np.abs(out))) * 0.7
st = np.stack([out, out], axis=1)
with wave.open("ref/sfx.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype(np.int16).tobytes())
print("ref/sfx.wav", round(N / SR, 2), "s")
