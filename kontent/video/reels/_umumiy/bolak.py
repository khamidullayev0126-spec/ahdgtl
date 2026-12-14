# Bitta yaxlit diktor yozuvini bo'laklarga kesib, har bo'lakni o'z bo'limi boshiga qo'yadi.
# Ishlatish: python3 ../_umumiy/bolak.py asl.mp3 chiqish.wav UZUNLIK "kesim0,kesim1,..." "joy0,joy1,..."
# kesimlar: asl yozuvdagi chegaralar (n+1 ta), joylar: har bo'lak videoda boshlanadigan soniya (n ta).
import subprocess, sys
src, out, dur = sys.argv[1], sys.argv[2], float(sys.argv[3])
cut = [float(x) for x in sys.argv[4].split(",")]; at = [float(x) for x in sys.argv[5].split(",")]
assert len(cut) == len(at) + 1
f = []
for i, t in enumerate(at):
    f.append(f"[0]atrim={cut[i]}:{cut[i+1]},asetpts=PTS-STARTPTS,afade=t=out:st={cut[i+1]-cut[i]-0.04:.3f}:d=0.04,adelay={int(t*1000)}[a{i}]")
f.append("".join(f"[a{i}]" for i in range(len(at))) + f"amix=inputs={len(at)}:normalize=0,apad=whole_dur={dur}[o]")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-filter_complex", ";".join(f), "-map", "[o]", "-t", str(dur), "-ar", "48000", "-ac", "1", out], check=True)
print(out, dur)
