# Reels 22 — ovozlarni yig'ish: ref/bola.mp3 (Davronbek) + ref/quti.mp3 (İrem) + ref/ustoz.mp3 (Dilzoda) → ref/ovoz.wav va plan/beats.json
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

B, Q, U = "ref/bola.mp3", "ref/quti.mp3", "ref/ustoz.mp3"
# (kim, fayl, boshi, oxiri, vaqt chizig'idagi joyi, subtitr) — chegaralar silencedetect + Scribe bilan topilgan
LINES = [
    ("bola", B, 0.00, 3.65, 0.20, "Ustoz 10 soniyada bildi… 😳"),
    ("bola", B, 4.84, 7.62, 4.50, "BUDDY, insho yoz. Ustoz bilmasin!"),
    ("quti", Q, 0.00, 3.36, 7.40, "Oson! So'zlarini almashtiraman 😎"),
    ("quti", Q, 4.46, 6.75, 11.90, "Tayyor! Endi bu — sening inshong"),
    ("ustoz", U, 0.00, 3.28, 15.10, "«Nafosatli» degani nima?"),
    ("bola", B, 8.07, 9.65, 18.50, "Ee… bu… 😶"),
    ("quti", Q, 7.70, 13.28, 20.60, "Ustoz detektor bilan emas — tushuntirishni so'rab bildi"),
    ("bola", B, 10.67, 11.67, 26.20, "Unda boshqacha qilamiz"),
    ("quti", Q, 14.25, 17.08, 27.40, "Kuz haqida nima his qilasan? 3 ta so'z"),
    ("bola", B, 12.39, 15.76, 30.40, "Sovuq choy… sariq barg… yomg'ir 🍂"),
    ("ustoz", U, 4.58, 6.14, 34.00, "Buni AI yozdimi?"),
    ("bola", B, 16.54, 19.41, 35.80, "Yo'q, ustoz. AI faqat savol berdi"),
]
END = 41.6
out = np.zeros(int(END * SR))
talk, otalk, utalk, subs = [], [], [], []
for who, f, a, b, t, txt in LINES:
    x = load(f, a, b); i = int(t * SR); out[i:i + len(x)] += x[: len(out) - i]
    e = round(t + len(x) / SR, 2)
    (talk if who == "bola" else otalk if who == "quti" else utalk).append([t, e])
    subs.append({"t": t, "e": round(e + .15, 2), "text": txt, **({"who": "o"} if who == "quti" else {"who": "u"} if who == "ustoz" else {})})
    print(f"{who:5} {t:6.2f} → {e:6.2f}  {txt}")

pcm = (np.clip(out, -1, 1) * 32767).astype(np.int16)
import wave
with wave.open("ref/ovoz.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

scenes = {"hook": 0.0, "kecha": 3.7, "term1": 7.2, "swap": 10.6, "done": 11.9, "sinf": 14.2, "class1": 15.0, "shock": 18.2,
          "sad": 20.4, "lesson": 22.6, "term2": 26.0, "q": 27.4, "w1": 30.45, "w2": 31.55, "w3": 32.8, "class2": 33.8, "grade": 37.6, "end": 38.9}
shots = [
    {"t": 0, "pos": [0.5, 2.3, 5.0], "look": [0.15, 2.05, 0], "push": .1},
    {"t": 3.6, "pos": [1.15, 2.6, 11.8], "look": [1.15, 1.4, -.2], "cut": True, "push": .03},
    {"t": 18.2, "pos": [0.5, 2.3, 5.0], "look": [0.15, 2.05, 0], "cut": True, "push": .14},
    {"t": 20.4, "pos": [1.6, 2.0, 5.6], "look": [2.35, 1.5, -.4], "cut": True, "push": .1},
    {"t": 25.9, "pos": [1.15, 2.6, 11.8], "look": [1.15, 1.4, -.2], "cut": True, "push": .03},
]
json.dump({"_izoh": "Seriya «Men va BUDDY», 3-qism. Vaqtlar mix.py dan.", "end": END, "talk": talk, "otalk": otalk, "utalk": utalk,
           "subs": subs, "scenes": scenes, "shots": shots}, open("plan/beats.json", "w"), ensure_ascii=False, indent=1)
print("✅ ref/ovoz.wav, plan/beats.json")
