# Reels 21 — ovozni gaplarga bo'lib, pauzalarni qisqartirib yig'ish → ref/ovoz.wav va plan/beats.json
# Manba: ref/ovoz-asl.mp3 (ElevenLabs v4, Davronbek). So'z vaqtlari — ElevenLabs Scribe natijasidan.
import json, subprocess, wave, numpy as np
SR = 48000
TEMPO = 1.12
SRC = "ref/ovoz-asl.mp3"
# (nomi, boshi, oxiri, subtitr) — manba vaqtlari
SEGS = [
    ("hook",   0.00, 4.36, "Claude bilan 36 GB keraksiz narsani o'chirdim 🧹"),
    ("but",    4.68, 7.96, "…lekin hammasini o'chirtirmadim ✋"),
    ("ask",    9.20, 12.76, "Avval: «Hech narsani o'chirma — faqat top»"),
    ("scan",  13.45, 17.64, "U faqat o'qiydigan skript yozdi"),
    ("groups",18.44, 26.52, "3 ta guruh: 🟢 o'chsa bo'ladi · 🟡 o'zim qarayman · 🔴 tegma"),
    ("pick",  27.08, 29.46, "Nimani o'chirishni O'ZIM tanladim"),
    ("plan",  29.90, 34.74, "«ha» demaguncha hech narsa o'chmadi"),
    ("trash", 34.79, 37.64, "Muhim narsalar avval savatga 🗑"),
    ("freed", 37.85, 39.80, "Darhol +20 GB!"),
    ("total", 40.05, 43.22, "Jami ≈ 36 GB 🎉"),
    ("rule",  43.56, 49.70, "AI'ga «hammasini o'chir» dema!"),
    ("cta",   49.74, 52.42, "Sizda nechchi GB chiqdi? 👇"),
]
# Vizual hodisalar uchun muhim so'zlar (manba vaqti)
WORDS = {"yashil": 20.64, "sariq": 22.96, "qizil": 24.92, "ha": 32.37, "savatga": 36.32,
         "yigirma": 38.16, "jami": 41.25, "royxat": 47.64, "tanla": 49.04, "muhimi": 43.64}
GAP = {"but": .25, "ask": .45, "scan": .3, "groups": .45, "pick": .3, "plan": .45, "trash": .25, "freed": .25,
       "total": .45, "rule": .5, "cta": .35}

def load(a, b):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-ss", str(a), "-to", str(b), "-i", SRC, "-af", f"atempo={TEMPO}",
                          "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).copy()
    f = int(.01 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x

t, parts, seg, subs, talk = 0.25, [], {}, [], []
for name, a, b, txt in SEGS:
    t += GAP.get(name, 0)
    x = load(a, b); parts.append((t, x))
    e = t + len(x) / SR
    seg[name] = {"t": round(t, 3), "e": round(e, 3), "src": a}
    subs.append({"t": round(t, 2), "e": round(e + .12, 2), "text": txt}); talk.append([round(t, 2), round(e, 2)])
    t = e
END = round(t + 2.2, 2)
out = np.zeros(int(END * SR))
for t0, x in parts: i = int(t0 * SR); out[i:i + len(x)] += x
with wave.open("ref/ovoz.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())

def at(src):  # manba vaqti → video vaqti
    for s in seg.values():
        if s["src"] <= src: best = s
    return round(best["t"] + (src - best["src"]) / TEMPO, 3)
w = {k: at(v) for k, v in WORDS.items()}
json.dump({"_izoh": "Reels 21 — Mac tozalash. mix.py yaratadi.", "end": END, "seg": seg, "w": w, "subs": subs, "talk": talk},
          open("plan/beats.json", "w"), ensure_ascii=False, indent=1)
for k, s in seg.items(): print(f"{k:7} {s['t']:6.2f} → {s['e']:6.2f}")
print("so'zlar:", w, "\nend:", END)
