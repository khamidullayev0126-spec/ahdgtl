# Reels 24 — ovozni gaplarga bo'lib yig'ish → ref/ovoz.wav, plan/beats.json. Chegaralar: silencedetect (-35 dB, 0.18 s).
import json, subprocess, wave, numpy as np
SR, TEMPO, SRC = 48000, 1.05, "ref/ovoz-asl.mp3"
SEGS = [  # (nom, boshi, oxiri, subtitr, oldingi pauza)
    ("h1", 0.00, 2.20, "Men hali 12 yoshga ham to'lmaganman", 0),
    ("h2", 2.47, 4.41, "Google Play'ga ilova chiqara olamanmi? 🤔", .12),
    ("a1", 4.78, 6.26, "Tekshir ilovasi tayyor ✅", .3),
    ("a2", 6.56, 7.50, "Telefonda sinadim,", .1),
    ("a3", 7.70, 9.55, "Google Play uchun faylini ham yasadim", .08),
    ("q1", 9.77, 11.44, "Lekin Google'ning qoidasi bor:", .3),
    ("q2", 11.66, 14.04, "dasturchi akkaunti faqat 18 yoshdan 🔞", .08),
    ("q3", 14.33, 16.22, "Shuning uchun akkaunt — oyimniki", .12),
    ("d1", 16.57, 17.83, "Oyim pasportini yukladi", .3),
    ("d2", 18.05, 20.35, "Bir necha soatdan keyin Google'dan xat keldi:", .1),
    ("d3", 20.59, 22.39, "manzil hujjati qabul qilinmadi ❌", .08),
    ("s1", 22.69, 23.65, "Yana bir shart bor:", .3),
    ("s2", 23.92, 26.80, "12 kishi ilovani 14 kun sinab ko'rishi kerak", .08),
    ("l1", 27.05, 28.75, "Ilova yasash — ishning yarmi", .35),
    ("l2", 29.04, 30.58, "Qolgan yarmi —", .12),
    ("l3", 30.74, 32.14, "qoidalar, hujjatlar va sabr", .06),
    ("c1", 32.40, 33.80, "Android telefoningiz bormi?", .35),
    ("c2", 34.03, 34.78, "Sinovchi bo'ling —", .08),
    ("c3", 34.93, 36.66, "Gmail'ingizni lichkamga yozing 👇", .06),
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
json.dump({"_izoh": "Reels 24 — Google Play. mix.py yaratadi.", "end": END, "seg": seg, "w": {}, "subs": subs, "talk": talk},
          open("plan/beats.json", "w"), ensure_ascii=False, indent=1)
for k, s in seg.items(): print(f"{k:4} {s['t']:6.2f} → {s['e']:6.2f}")
print("end", END)
