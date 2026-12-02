# Ghép ảnh kỹ năng tuần 8 (tools/shot_kynang8.js) thành media/tuan8-ky-nang-<ca>.jpg: 4 khung ngang (3 khung lúc phát + 1 khung sau), thu 75%.
# Chạy: python3 tools/sheet_kynang.py   (cần Pillow)
import os, sys
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS, MEDIA = os.path.join(ROOT, 'tools', 'shots'), os.path.join(ROOT, 'media')
CASES = ['tran-day', 'tran-va', 'tran-nuoc', 'hoa', 'soi', 'ho', 'hat-xam', 'noi-phet', 've-khich']
LABEL = ['1', '2', '3', 'sau']
made = []
for ca in CASES:
    fr = [os.path.join(SHOTS, f'k8-{ca}-{k}.png') for k in range(4)]
    if not all(os.path.exists(f) for f in fr): print('thiếu ảnh', ca); continue
    ims = [Image.open(f).convert('RGB') for f in fr]
    w, h = ims[0].size; gap = 6
    sheet = Image.new('RGB', (w * 4 + gap * 3, h), (12, 14, 20))
    for i, im in enumerate(ims):
        sheet.paste(im, (i * (w + gap), 0))
        d = ImageDraw.Draw(sheet); d.rectangle([i * (w + gap) + 6, 6, i * (w + gap) + 6 + 9 * len(LABEL[i]) + 10, 26], fill=(0, 0, 0))
        d.text((i * (w + gap) + 11, 9), LABEL[i], fill=(255, 216, 106))
    sheet = sheet.resize((int(sheet.width * .75), int(sheet.height * .75)), Image.LANCZOS)
    out = os.path.join(MEDIA, f'tuan8-ky-nang-{ca}.jpg'); sheet.save(out, quality=82, optimize=True); made.append((out, os.path.getsize(out)))
for f, n in made: print(os.path.relpath(f, ROOT), n)
