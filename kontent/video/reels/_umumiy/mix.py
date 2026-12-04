# Reels 25–27 uchun umumiy: ovozni gaplarga bo'lib yig'ish (ElevenLabs so'z vaqtlaridan) → ref/ovoz.wav, plan/beats.json
# Ishlatish: cd <reel papkasi> && python3 ../_umumiy/mix.py   (plan/segs.json kerak)
# Titrash bo'lmasin: (1) tezlik (atempo) butun faylga bir marta qo'llanadi; (2) kesish — ikki so'z orasidagi
# jimlikning o'rtasidan, bo'laklar ustma-ust tushmaydi (so'z boshi ikki marta eshitilmaydi); (3) gap ichida
# (gap < 0.25 s) qo'shimcha pauza qo'yilmaydi — ovoz asl holicha uzluksiz; pauza faqat yangi qism boshida.
import json, subprocess, wave, numpy as np
SR, TEMPO, SRC = 48000, 1.06, "ref/ovoz-asl.mp3"
cfg = json.load(open("plan/segs.json")); SEGS = cfg["segs"]; TEMPO = cfg.get("tempo", TEMPO)
raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", SRC, "-af", f"atempo={TEMPO}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
full = np.frombuffer(raw, dtype=np.float32).copy(); DUR = len(full) / SR
cuts = []
for i, (name, a, b, txt, gap) in enumerate(SEGS):
    s = 0.0 if i == 0 else (SEGS[i - 1][2] + a) / 2           # oldingi so'z oxiri va shu so'z boshi o'rtasi
    e = (b + SEGS[i + 1][1]) / 2 if i + 1 < len(SEGS) else min(b + .35, DUR * TEMPO)
    cuts.append((s / TEMPO, e / TEMPO))
t, parts, seg, subs, talk = cfg.get("lead", 0.3), [], {}, [], []
if cfg.get("nocut"):   # Reels 28: ovoz kesilmaydi — asl fayl butunligicha, faqat boshiga "lead" jimlik (titrash yo'q)
    lead = t; x = full.copy(); f = int(.01 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    parts = [(lead, x)]
    for name, a, b, txt, gap in SEGS:
        st, en = lead + a / TEMPO, lead + b / TEMPO
        seg[name] = {"t": round(st, 3), "e": round(en, 3)}
        subs.append({"t": round(st, 2), "e": round(en + .12, 2), "text": txt}); talk.append([round(st, 2), round(en, 2)])
    t = lead + len(x) / SR
    SEGS_DONE = True
else: SEGS_DONE = False
for (name, a, b, txt, gap), (cs, ce) in ([] if SEGS_DONE else zip(SEGS, cuts)):
    if gap >= .25: t += gap - .1                                  # yangi qism: biroz ko'proq pauza (asl jimlik ham bor)
    x = full[int(cs * SR):int(ce * SR)].copy()
    f = int(.006 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)   # jimlikda — eshitilmaydi
    parts.append((t, x))
    st, en = t + (a / TEMPO - cs), t + (b / TEMPO - cs)          # so'zlarning aniq vaqti (subtitr va animatsiya uchun)
    seg[name] = {"t": round(st, 3), "e": round(en, 3)}
    subs.append({"t": round(st, 2), "e": round(en + .12, 2), "text": txt}); talk.append([round(st, 2), round(en, 2)])
    t += len(x) / SR
END = round(t + cfg.get("tail", 2.2), 2)
out = np.zeros(int(END * SR))
for t0, x in parts: i = int(t0 * SR); out[i:i + len(x)] += x
with wave.open("ref/ovoz.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"_izoh": cfg["_izoh"] + " — mix.py yaratadi.", "end": END, "seg": seg, "subs": subs, "talk": talk}, open("plan/beats.json", "w"), ensure_ascii=False, indent=1)
for k, s in seg.items(): print(f"{k:4} {s['t']:6.2f} → {s['e']:6.2f}")
print("end", END)
