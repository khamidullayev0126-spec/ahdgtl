# AHdigital piksel emoji: 25x25 katak, x4 = 100x100 (Telegram custom emoji o'lchami)
# Ishlatish: python3 gen.py chiqish  →  chiqish/ ichida PNG (birinchi kadr) va WEBM (2 s, VP9, shaffof fon). Kerak: Pillow, ffmpeg.
import math, os, sys, subprocess
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else "chiqish"
os.makedirs(OUT, exist_ok=True)
N, S, FPS, NF = 25, 4, 15, 30
C = dict(body=(198,113,57,255), dark=(100,51,18,255), ink=(32,30,29,255), cream=(245,234,216,255),
         green=(122,138,94,255), cheek=(232,149,106,255), light=(222,150,98,255), red=(214,64,58,255),
         yellow=(244,196,64,255), blue=(92,148,214,255), white=(255,255,255,255), gray=(150,140,130,255), dgreen=(72,100,52,255))
FONT = {  # 3x5
 "A":["010","101","111","101","101"],"B":["110","101","110","101","110"],"H":["101","101","111","101","101"],"K":["101","110","100","110","101"],
 "L":["100","100","100","100","111"],"M":["10001","11011","10101","10001","10001"],"O":["111","101","101","101","111"],"R":["110","101","110","101","101"],
 "S":["111","100","111","001","111"],"T":["111","010","010","010","010"],"X":["101","101","010","101","101"],"Y":["101","101","010","010","010"],
 "?":["111","001","011","000","010"],"!":["010","010","010","000","010"],".":["000","000","000","000","010"],"Z":["111","001","010","100","111"],
 "I":["1","1","1","1","1"],"'":["1","1","0","0","0"],"D":["110","101","101","101","110"],"E":["111","100","110","100","111"],"N":["101","111","111","111","101"],"U":["101","101","101","101","111"],"P":["110","101","110","100","100"]}
class G:
    def __init__(s): s.p = {}
    def px(s, x, y, c):
        if 0 <= x < N and 0 <= y < N: s.p[(int(x), int(y))] = C[c] if isinstance(c, str) else c
    def rect(s, x, y, w, h, c):
        for i in range(w):
            for j in range(h): s.px(x+i, y+j, c)
    def img(s):
        im = Image.new("RGBA", (N, N), (0,0,0,0))
        for (x,y),c in s.p.items(): im.putpixel((x,y), c)
        return im.resize((N*S, N*S), Image.NEAREST)
def _lay(t):  # har harf uchun x; apostrof oraliq ustuniga tushadi (joy tejash)
    xs, x = [], 0
    for ch in t:
        if ch == "'": x -= 1
        xs.append(x); x += len(FONT[ch][0]) + (0 if ch == "'" else 1)
    return xs, x - 1
def tw(t): return _lay(t)[1]
def text(g, t, x, y, c="ink"):
    for ch, ox in zip(t, _lay(t)[0]):
        for j,row in enumerate(FONT[ch]):
            for i,b in enumerate(row):
                if b == "1": g.px(x+ox+i, y+j, c)
def bubble(g, t, y=0, c="ink", bg="cream"):
    w = tw(t) + 2; x = (N - w)//2
    if w > 23:  # keng so'z — butun eni bo'ylab
        g.rect(0, y, N, 1, "dark"); g.rect(0, y+1, N, 5, bg); g.rect(0, y+6, N, 1, "dark")
    else:
        g.rect(x-1, y, w+2, 7, "dark"); g.rect(x, y+1, w, 5, bg)
        for px_, py_ in ((x-1,y),(x+w,y),(x-1,y+6),(x+w,y+6)): g.px(px_, py_, (0,0,0,0))
    g.px(12, y+7, "dark"); text(g, t, (N - tw(t))//2, y+1, c)
# Maskot: yumaloq tana, logodagi yashil nuqta — antenna
def body(g, dy=0, sq=0, eyes="open", mouth="smile", cheeks=True, look=0, ant=True, arms=None, small=False):
    cx, cy, rx, ry = (12, 18+dy, 9+sq, 6-sq) if small else (12, 16+dy, 10+sq, 8-sq)
    for y in range(N):
        for x in range(N):
            d = ((x-cx)/(rx+.5))**2 + ((y-cy)/(ry+.5))**2
            if d <= 1: g.px(x, y, "body")
    for y in range(N):  # kontur
        for x in range(N):
            if g.p.get((x,y)) == C["body"]:
                for nx,ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                    if (nx,ny) not in g.p: g.px(nx, ny, "dark")
    g.rect(cx-rx+3, cy-ry+2, 3, 1, "light"); g.px(cx-rx+2, cy-ry+3, "light")   # yaltirash
    if ant:   # logodagi yashil nuqta
        top = cy-ry-1
        g.px(cx+4, top-1, "dark"); g.px(cx+5, top-2, "dark")
        bx, by = cx+5, top-5
        g.rect(bx, by, 3, 3, "green"); g.px(bx, by, "light") if False else None
        for x in range(bx, bx+3): g.px(x, by-1, "dark"); g.px(x, by+3, "dark") if x != bx else None
        for y in range(by, by+3): g.px(bx-1, y, "dark"); g.px(bx+3, y, "dark")
        g.px(bx, by, (164,180,130,255))
    big = not small
    ex, ey = cx-4+look, cy-2 if big else cy-1
    if eyes == "open":
        h = 3 if big else 2
        g.rect(ex, ey, 2, h, "ink"); g.rect(ex+7, ey, 2, h, "ink"); g.px(ex, ey, "white"); g.px(ex+7, ey, "white")
    elif eyes == "blink": g.rect(ex, ey+2, 2, 1, "ink"); g.rect(ex+7, ey+2, 2, 1, "ink")
    elif eyes == "happy":
        for o in (0, 7): g.px(ex-1+o, ey+2, "ink"); g.px(ex+o, ey+1, "ink"); g.px(ex+1+o, ey+1, "ink"); g.px(ex+2+o, ey+2, "ink")
    elif eyes == "sad":
        for o,s_ in ((0,1),(7,-1)): g.px(ex+o+(0 if s_>0 else 1), ey+1, "ink"); g.px(ex+o+(1 if s_>0 else 0), ey+2, "ink")
    elif eyes == "shades": g.rect(ex-2, ey, 5, 3, "ink"); g.rect(ex+6, ey, 5, 3, "ink"); g.rect(ex+3, ey, 3, 1, "ink"); g.px(ex-1, ey, "gray"); g.px(ex+7, ey, "gray")
    my = cy+2 if big else cy+2
    if mouth == "smile": g.px(cx-1, my, "ink"); g.px(cx, my+1, "ink"); g.px(cx+1, my+1, "ink"); g.px(cx+2, my, "ink")
    elif mouth == "open": g.rect(cx-1, my, 4, 3, "ink"); g.rect(cx, my+2, 2, 1, "red")
    elif mouth == "flat": g.rect(cx-1, my+1, 4, 1, "ink")
    elif mouth == "o": g.rect(cx, my, 2, 1, "ink"); g.px(cx-1, my+1, "ink"); g.px(cx+2, my+1, "ink"); g.rect(cx, my+2, 2, 1, "ink")
    elif mouth == "sad": g.px(cx-1, my+1, "ink"); g.px(cx, my, "ink"); g.px(cx+1, my, "ink"); g.px(cx+2, my+1, "ink")
    if cheeks: g.rect(ex-2, ey+3, 2, 1, "cheek"); g.rect(ex+9, ey+3, 2, 1, "cheek")
    if arms == "wave_up": g.rect(cx+rx+1, cy-3, 1, 2, "dark"); g.rect(cx+rx+2, cy-5, 1, 2, "dark"); g.rect(cx+rx+1, cy-6, 2, 1, "body")
    if arms == "wave_mid": g.rect(cx+rx+1, cy-1, 2, 1, "dark"); g.rect(cx+rx+3, cy-2, 1, 1, "dark")
    return cx, cy, rx, ry
def heart(g, x, y, c="red"):
    for j,row in enumerate(["0101","1111","1111","0110"] if False else ["01010","11111","11111","01110","00100"]):
        for i,b in enumerate(row):
            if b=="1": g.px(x+i, y+j, c)
bounce = lambda f, a=1: -round(a*abs(math.sin(math.pi*f/NF*2)))
E = {}
def emo(name, emoji):
    def d(fn): E[name] = (fn, emoji); return fn
    return d
@emo("01_salom", "👋")
def _(g, f):
    up = (f//4) % 2 == 0
    bubble(g, "SALOM"); body(g, small=True, ant=False, dy=0, arms="wave_up" if up else "wave_mid", eyes="happy" if f%30>20 else "open")
@emo("02_ok", "👌")
def _(g, f):
    bubble(g, "OK!"); body(g, small=True, ant=False, dy=bounce(f), eyes="happy", mouth="open")
@emo("03_rahmat", "🙏")
def _(g, f):
    bubble(g, "RAHMAT"); b = (f%30) < 12; body(g, small=True, ant=False, dy=(1 if b else 0), sq=1 if b else 0, eyes="happy")
@emo("04_xayr", "👋")
def _(g, f):
    bubble(g, "XAYR"); body(g, small=True, ant=False, dy=0, look=(-1 if (f//6)%2 else 1), arms="wave_up" if (f//4)%2 else "wave_mid")
@emo("05_yurak", "❤️")
def _(g, f):
    body(g, dy=2, eyes="happy", mouth="smile", ant=False)
    k = f % 30; y = 5 - k//6
    s_ = 1 if (f//4)%2 else 0
    heart(g, 10, max(0, y)) if k < 28 else None
    if s_ and k < 28: g.px(9, max(0,y)+1, "red"); g.px(15, max(0,y)+1, "red")
@emo("06_olov", "🔥")
def _(g, f):
    flick = (f//3) % 2
    FL = ["00010000","00110000","00111000","01111010","01111110","11111111","11111111","01111110"]
    IN = ["00000000","00000000","00000000","00010000","00110100","00111100","00111100","00011000"]
    for j,(a,b) in enumerate(zip(FL, IN)):
        for i in range(8):
            x = 8+i + (1 if flick and j < 3 else 0)
            if a[i]=="1": g.px(x, j, "red")
            if b[i]=="1": g.px(x, j, "yellow")
    body(g, dy=3, eyes="open", mouth="open", ant=False)
@emo("07_kulgi", "😂")
def _(g, f):
    sh = 1 if (f//2)%2 else 0
    cx,cy,rx,ry = body(g, dy=sh, eyes="happy", mouth="open")
    t = (f%15)//3
    g.px(cx-6, cy+t-1, "blue"); g.px(cx+6, cy+t-1, "blue")
@emo("08_yiglash", "😢")
def _(g, f):
    cx,cy,rx,ry = body(g, dy=1, eyes="sad", mouth="sad", cheeks=False)
    t = (f%20)//4
    g.px(cx-4, cy+1+t, "blue"); g.px(cx+3, cy+1+t, "blue")
@emo("09_oylash", "🤔")
def _(g, f):
    body(g, dy=2, eyes="open", mouth="flat", look=1, ant=False)
    y = 1 if (f//8)%2 else 2
    for j,row in enumerate(["0110","1001","0001","0010","0100","0000","0100"]):
        for i,b in enumerate(row):
            if b=="1": g.rect(10+i*1, y+j, 1, 1, "ink")
@emo("10_goya", "💡")
def _(g, f):
    body(g, dy=3, eyes="open", mouth="open", ant=False)
    on = f%30 > 6
    g.rect(10, 1, 5, 4, "yellow" if on else "gray"); g.rect(11, 0, 3, 1, "yellow" if on else "gray"); g.rect(11, 5, 3, 1, "gray"); g.rect(11, 6, 3, 1, "dark")
    if on and (f//3)%2: g.px(8,1,"yellow"); g.px(16,1,"yellow"); g.px(12,-1,"yellow"); g.px(7,3,"yellow"); g.px(17,3,"yellow")
@emo("11_kod", "💻")
def _(g, f):
    body(g, dy=-2, eyes="open", mouth="smile")
    g.rect(5, 19, 15, 5, "ink"); g.rect(6, 20, 13, 3, "gray"); g.rect(3, 24, 19, 1, "dark")
    for i in range(3):
        if (f//2 + i) % 3: g.rect(7+i*4, 21, 2, 1, "green")
@emo("12_raketa", "🚀")
def _(g, f):
    dy = -5 + round(math.sin(2*math.pi*f/NF))
    cx,cy,rx,ry = body(g, dy=dy, eyes="open", mouth="open", small=True)
    fl = 2 + (f//2) % 2
    g.rect(cx-3, cy+ry+1, 6, fl, "yellow"); g.rect(cx-2, cy+ry+1+fl, 4, 1, "red"); g.rect(cx-1, cy+ry+2+fl, 2, 1, "red")
    for i,x in enumerate((2, 21, 5)):
        y = (f*2 + i*8) % 25
        g.rect(x, y, 1, 3, "gray")
@emo("13_bayram", "🎉")
def _(g, f):
    body(g, dy=1+bounce(f), eyes="happy", mouth="open")
    import random
    r = random.Random(7)
    for i in range(12):
        x = r.randint(0, 24); sp = r.randint(1,2); c = r.choice(["red","yellow","green","blue","cream"])
        g.px(x, (r.randint(0,24) + f*sp) % 25 - 0, c) if ((r.randint(0,24) + f*sp) % 25) < 9 else None
@emo("14_super", "👍")
def _(g, f):
    bubble(g, "SUPER", c="green" if (f//5)%2 else "ink"); body(g, small=True, ant=False, dy=bounce(f), eyes="happy", mouth="open")
@emo("15_kutish", "⏳")
def _(g, f):
    body(g, dy=3, eyes="blink" if (f//10)%3==2 else "open", mouth="flat", look=-1 + (f//10)%3, ant=False)
    n = (f//6) % 4
    for i in range(n): g.rect(6+i*5, 0, 3, 3, "dark")
@emo("16_qor_qalpoq", "🎅")
def _(g, f):
    cx,cy,rx,ry = body(g, dy=3, eyes="happy" if f%30>24 else "open", mouth="smile", ant=False)
    top = cy-ry
    g.rect(cx-6, top-1, 13, 2, "cream"); g.rect(cx-4, top-4, 9, 3, "red"); g.rect(cx-1, top-6, 5, 2, "red"); g.rect(cx+3, top-7, 3, 2, "red")
    g.rect(cx+5, top-8+(1 if (f//8)%2 else 0), 2, 2, "white")
    for i in range(6): g.px((i*7+3) % 25, (f + i*5) % 25 if i%2 else (f//2 + i*9) % 25, "white")
@emo("17_kozoynak", "😎")
def _(g, f):
    body(g, dy=1, eyes="shades", mouth="smile" if (f//15)%2 else "flat", cheeks=False)
    if (f%30) in range(4, 8): g.px(8, 15, "white")
@emo("18_hayron", "😮")
def _(g, f):
    j = (f%30) < 4
    body(g, dy=1 if j else 2, sq=-1 if j else 0, eyes="open", mouth="o", ant=False)
    if j or (f//4)%2: g.rect(11, 0, 3, 5, "red"); g.rect(11, 6, 3, 2, "red")
@emo("19_tayyor", "✅")
def _(g, f):
    bubble(g, "TAYYOR", c="yellow" if (f//6)%2 else "cream", bg="dgreen")
    cx,cy,rx,ry = body(g, small=True, ant=False, dy=bounce(f), eyes="happy", mouth="open")
    k = f % 30
    if k > 8:  # yashil belgi chiqadi
        for i,(x,y) in enumerate(((19,15),(20,16),(21,15),(22,14),(23,13))):
            if i <= (k-8)//2: g.rect(x, y, 1, 2, "dgreen")
@emo("20_tolandi", "💰")
def _(g, f):
    bubble(g, "TO'LANDI", c="yellow" if (f//6)%2 else "cream", bg="dgreen")
    cx,cy,rx,ry = body(g, small=True, ant=False, dy=0, eyes="happy" if (f%30) > 14 else "open", mouth="open" if (f%30) > 14 else "smile")
    k = f % 30; y = min(9 + k, 18)   # tanga tushadi
    if k < 16:
        g.rect(20, y, 4, 4, "yellow"); g.rect(21, y-1, 2, 1, "yellow"); g.rect(21, y+4, 2, 1, "yellow"); g.rect(21, y+1, 2, 2, (214,160,40,255))
    else:
        if (f//2)%2: g.px(20, 12, "yellow"); g.px(23, 14, "yellow"); g.px(2, 13, "yellow")
KEY = {"19_tayyor": 20, "20_tolandi": 20, "05_yurak": 8, "10_goya": 10, "13_bayram": 5, "18_hayron": 10, "16_qor_qalpoq": 6, "15_kutish": 20, "06_olov": 0}
# Yaratish
names = sorted(E)
sheet = Image.new("RGBA", (5*110+10, math.ceil(len(names)/5)*110+10), (245,234,216,255))
for idx, name in enumerate(names):
    fn, em = E[name]; d = os.path.join(OUT, "_f", name); os.makedirs(d, exist_ok=True)
    for f in range(NF):
        g = G(); fn(g, f); g.img().save(f"{d}/{f:03d}.png")
    first = Image.open(f"{d}/{KEY.get(name, 0):03d}.png"); first.save(os.path.join(OUT, name + ".png"))
    sheet.alpha_composite(first, (10+(idx%5)*110, 10+(idx//5)*110))
    subprocess.run(["ffmpeg","-v","error","-y","-framerate",str(FPS),"-i",f"{d}/%03d.png","-c:v","libvpx-vp9","-pix_fmt","yuva420p","-b:v","0","-crf","34","-an","-auto-alt-ref","0",os.path.join(OUT,name+".webm")], check=True)
sheet.resize((sheet.width*2, sheet.height*2), Image.NEAREST).save(os.path.join(OUT, "_sheet.png"))
print(len(names), "ta emoji")
