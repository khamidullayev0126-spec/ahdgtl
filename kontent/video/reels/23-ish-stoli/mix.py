# Reels 23 — ovozni gaplarga bo'lib yig'ish → ref/ovoz.wav, plan/beats.json. Chegaralar: silencedetect.
import json, subprocess, wave, numpy as np
SR, TEMPO, SRC = 48000, 1.1, "ref/ovoz-asl.mp3"
SEGS = [  # (nom, boshi, oxiri, subtitr, oldingi pauza)
    ("h1", 0.00, 2.36, "Ish stolimda 21 ta ilova bor edi 😩", 0),
    ("h2", 2.71, 4.56, "Claude bitta skript bilan tartibladi", .15),
    ("m1", 5.87, 6.89, "Muammo:", .4),
    ("m2", 7.19, 10.47, "Qaysi biri ilova, qaysi biri yorliq?", .12),
    ("m3", 10.85, 13.30, "Noto'g'ri o'chirsam — ilova yo'qoladi ❌", .15),
    ("s1", 14.25, 15.28, "Claude skript yozdi:", .4),
    ("s2", 15.64, 17.50, "har bir belgini o'zi tekshiradi", .1),
    ("s3", 18.37, 20.84, "Ilovaning o'zi → Applications 📦", .3),
    ("s4", 21.17, 22.60, "Yorliq → savat 🗑", .15),
    ("s5", 22.97, 24.38, "Papkalar → joyida 📁", .15),
    ("p", 25.33, 27.87, "Avval reja, keyin «ha»", .35),
    ("r", 28.39, 31.24, "Natija: faqat papkalar ✨", .25),
    ("q1", 32.12, 32.86, "Bitta qoida:", .45),
    ("q2", 33.26, 35.42, "savatga tashlashdan oldin tekshiring —", .1),
    ("q3", 35.68, 37.83, "yorliqmi yoki ilovaning o'zi?", .1),
    ("cta", 38.55, 41.80, "Ish stolingizda nechta ilova bor? 👇", .4),
]
def load(a, b):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-ss", str(a), "-to", str(b), "-i", SRC, "-af", f"atempo={TEMPO}",
                          "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).copy(); f = int(.01 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x
t, parts, seg, subs, talk = 0.25, [], {}, [], []
for name, a, b, txt, gap in SEGS:
    t += gap; x = load(a, b); parts.append((t, x)); e = t + len(x) / SR
    seg[name] = {"t": round(t, 3), "e": round(e, 3)}
    subs.append({"t": round(t, 2), "e": round(e + .1, 2), "text": txt}); talk.append([round(t, 2), round(e, 2)]); t = e
END = round(t + 2.4, 2)
out = np.zeros(int(END * SR))
for t0, x in parts: i = int(t0 * SR); out[i:i + len(x)] += x
with wave.open("ref/ovoz.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"_izoh": "Reels 23 — ish stoli. mix.py yaratadi.", "end": END, "seg": seg, "w": {}, "subs": subs, "talk": talk},
          open("plan/beats.json", "w"), ensure_ascii=False, indent=1)
for k, s in seg.items(): print(f"{k:4} {s['t']:6.2f} → {s['e']:6.2f}")
print("end", END)
