# Ghép ảnh sương tuần 8 (tools/shot_suong.js) thành media/tuan8-suong-<ca>.jpg: 4 khung ngang, thu 75%.
# Chạy: python3 tools/sheet_suong.py   (cần Pillow)
import os
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS, MEDIA = os.path.join(ROOT, 'tools', 'shots'), os.path.join(ROOT, 'media')
CASES = {"tong": ['1 vào trận', '2 đi lên', '3 chạm ô sương', '4 tắt sương'], "soi": ['1 trước Soi', '2 0,25 s', '3 0,6 s', '4 1,4 s'], "ma-troi": ['1 đèn giả', '2 đuốc thật', '3 chạm ô', '4 Soi xua']}
made = []
for ca, labels in CASES.items():
    fr = [os.path.join(SHOTS, f's8-{ca}-{k}.png') for k in range(4)]
    if not all(os.path.exists(f) for f in fr): print('thiếu ảnh', ca); continue
    ims = [Image.open(f).convert('RGB') for f in fr]
    if ca == 'tong': ims = [im.crop((0, 150, 390, 700)) for im in ims]
    w, h = ims[0].size; gap = 6
    sheet = Image.new('RGB', (w * 4 + gap * 3, h), (12, 14, 20))
    for i, im in enumerate(ims):
        sheet.paste(im, (i * (w + gap), 0))
        d = ImageDraw.Draw(sheet); d.rectangle([i * (w + gap) + 6, 6, i * (w + gap) + 6 + 7 * len(labels[i]) + 12, 26], fill=(0, 0, 0))
        d.text((i * (w + gap) + 11, 9), labels[i], fill=(255, 216, 106))
    sheet = sheet.resize((int(sheet.width * .75), int(sheet.height * .75)), Image.LANCZOS)
    out = os.path.join(MEDIA, f'tuan8-suong-{ca}.jpg'); sheet.save(out, quality=82, optimize=True); made.append((out, os.path.getsize(out)))
for f, n in made: print(os.path.relpath(f, ROOT), n)
