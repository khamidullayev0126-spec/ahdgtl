# Blender sahnalari (kod bilan)

| Skript | Natija |
|---|---|
| `logo3d.py` | AHdigital 3D logotip, 5 s (birinchi sinov) |
| `intro3d.py` | AHdigital intro, 3 s, ostida ah-digital.uz → `intro-3d.mp4` |
| `tekshir3d.py` | Tekshir telefon sahnasi, 8 s → `tekshir-3d.mp4` |

`scr-*.png` — Tekshir Play rasmlaridan qirqilgan ilova ekranlari.

## Ishga tushirish
Python (`pip install bpy`) yoki Blender ilovasi orqali. Shrift: `--font ../../Figtree-800.ttf` (intro3d o'z papkasidagi `Figtree-800.ttf` ni qidiradi — nusxa qo'ying).

```bash
# Mac (Blender ilovasi, videokarta bilan)
/Applications/Blender.app/Contents/MacOS/Blender -b -P tekshir3d.py -- \
  --font ../../Figtree-800.ttf --out "$PWD/tekshir.mp4" --gpu --pct 100 --samples 24
# Bitta kadr tekshirish
python tekshir3d.py --font ../../Figtree-800.ttf --out "$PWD/kadr.png" --frame 120
```
`--pct` o'lcham foizi, `--samples` sifat, `--gpu` Metal. Uzun renderlar MacBook Air'ni qizdiradi — bulutda qilish ma'qul.
