# Reels 25–27 uchun umumiy: ovozni gaplarga bo'lib yig'ish (ElevenLabs so'z vaqtlaridan) → ref/ovoz.wav, plan/beats.json
# Ishlatish: cd <reel papkasi> && python3 ../_umumiy/mix.py   (plan/segs.json kerak)
import json, subprocess, wave, numpy as np
SR, TEMPO, SRC = 48000, 1.06, "ref/ovoz-asl.mp3"
cfg = json.load(open("plan/segs.json"))
def load(a, b):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-ss", str(max(0, a - .04)), "-to", str(b + .1), "-i", SRC, "-af", f"atempo={TEMPO}",
                          "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).copy(); f = int(.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x
t, parts, seg, subs, talk = 0.3, [], {}, [], []
for name, a, b, txt, gap in cfg["segs"]:
    t += gap; x = load(a, b); parts.append((t, x)); e = t + len(x) / SR
    seg[name] = {"t": round(t, 3), "e": round(e, 3)}
    subs.append({"t": round(t, 2), "e": round(e + .1, 2), "text": txt}); talk.append([round(t, 2), round(e, 2)]); t = e
END = round(t + cfg.get("tail", 2.2), 2)
out = np.zeros(int(END * SR))
for t0, x in parts: i = int(t0 * SR); out[i:i + len(x)] += x
with wave.open("ref/ovoz.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"_izoh": cfg["_izoh"] + " — mix.py yaratadi.", "end": END, "seg": seg, "subs": subs, "talk": talk}, open("plan/beats.json", "w"), ensure_ascii=False, indent=1)
for k, s in seg.items(): print(f"{k:4} {s['t']:6.2f} → {s['e']:6.2f}")
print("end", END)
