# Reels 20 — ovozlarni yig'ish: ref/bola-a.mp3 (Davronbek) + ref/quti-b.mp3 (İrem) → ref/ovoz.wav va plan/beats.json
# Har bir gap alohida kesiladi (pauza chegaralari silencedetect bilan topilgan), 1.08x tezlashtiriladi va vaqt chizig'iga qo'yiladi.
import json, subprocess, numpy as np, os
SR = 48000
TEMPO = 1.08
def load(path, a, b):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-ss", str(a), "-to", str(b), "-i", path, "-af", f"atempo={TEMPO}",
                          "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).copy()
    f = int(0.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x

B, Q = "ref/bola-a.mp3", "ref/quti-b.mp3"
# (kim, fayl, boshi, oxiri, vaqt chizig'idagi joyi, subtitr)
LINES = [
    ("bola", B, 0.00, 3.82, 0.20, "BUDDY xato javob berdi… 😬"),
    ("quti", Q, 0.00, 2.80, 4.70, "Aniq bilaman — 1363-yil! 😎"),
    ("bola", B, 5.14, 9.72, 7.70, "To'g'risi — 1336 ❗"),
    ("quti", Q, 4.00, 6.49, 12.30, "Kechirasan… men ham xato qilaman"),
    ("bola", B, 10.83, 14.82, 14.90, "AI ishonch bilan gapiradi — lekin har doim to'g'ri emas"),
    ("bola", B, 15.83, 19.06, 19.00, "1. Qayta so'ra: «Ishonchingmi?»"),
    ("quti", Q, 7.54, 9.87, 22.30, "Tekshirdim: 1336! Uzr 🙏"),
    ("bola", B, 19.81, 23.79, 24.80, "2. Darslikdan tekshir 📘"),
    ("bola", B, 24.62, 28.76, 28.90, "Haqiqiy narsa yasaymiz… 👀"),
]
END = 34.2
out = np.zeros(int(END * SR))
talk, otalk, subs = [], [], []
for who, f, a, b, t, txt in LINES:
    x = load(f, a, b); i = int(t * SR); out[i:i + len(x)] += x[: len(out) - i]
    e = round(t + len(x) / SR, 2)
    (talk if who == "bola" else otalk).append([t, e])
    subs.append({"t": t, "e": round(e + .15, 2), "text": txt, **({"who": "o"} if who == "quti" else {})})
    print(f"{who:5} {t:6.2f} → {e:6.2f}  {txt}")

pcm = (np.clip(out, -1, 1) * 32767).astype(np.int16)
import wave
with wave.open("ref/ovoz.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

scenes = {"hook": 0.0, "kecha": 3.85, "term1": 4.55, "paper": 7.55, "sad": 12.2, "lesson": 14.8,
          "term2": 18.85, "fixed": 22.3, "book": 24.7, "mark": 26.0, "idea": 28.8, "end": 31.4}
shots = [
    {"t": 0, "pos": [0.5, 2.3, 5.0], "look": [0.15, 2.05, 0], "push": .1},
    {"t": 4.5, "pos": [1.15, 2.6, 11.8], "look": [1.15, 1.4, -.2], "cut": True, "push": .03},
    {"t": 12.1, "pos": [1.6, 2.0, 5.6], "look": [2.35, 1.5, -.4], "cut": True, "push": .12},
    {"t": 14.7, "pos": [0.6, 2.0, 7.6], "look": [1.3, 1.5, -.3], "cut": True, "push": .08},
    {"t": 18.8, "pos": [1.15, 2.6, 11.8], "look": [1.15, 1.4, -.2], "cut": True, "push": .03},
    {"t": 28.7, "pos": [1.1, 2.4, 9.6], "look": [1.2, 1.5, -.2], "cut": True, "push": .08},
]
json.dump({"_izoh": "Seriya «Men va BUDDY», 2-qism. Vaqtlar mix.py dan.", "end": END, "talk": talk, "otalk": otalk,
           "subs": subs, "scenes": scenes, "shots": shots}, open("plan/beats.json", "w"), ensure_ascii=False, indent=1)
print("✅ ref/ovoz.wav, plan/beats.json")
