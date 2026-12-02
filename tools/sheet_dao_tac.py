# Ghép ảnh tuần 8 mục 5 (tools/shot_dao_tac.js) thành media/tuan8-<ca>.jpg: các khung ngang, thu 75%.
# Chạy: python3 tools/sheet_dao_tac.py   (cần Pillow)
import os
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS, MEDIA = os.path.join(ROOT, 'tools', 'shots'), os.path.join(ROOT, 'media')
SHEETS = {
  'dao-tac': [('dao-tac', 0, '1 vào trận'), ('dao-tac', 1, '2 mở rương'), ('dao-tac', 2, '3 đang mang'), ('dao-tac', 3, '4 tẩu thoát')],
  'vien-binh': [('vien-binh', 0, '1 báo trước'), ('vien-binh', 1, '2 chạm miếu'), ('vien-binh', 2, '3 viện binh'), ('chan', 1, '4 đứng miếu chặn')],
  'thang-class': [('thang-class', 0, '1 màn chương'), ('thang-class', 1, '2 chọn người'), ('thang-class', 2, '3 chọn nhánh'), ('thang-class', 3, '4 xác nhận'), ('thang-class', 4, '5 đã thăng')],
}
made = []
for name, fr in SHEETS.items():
    files = [os.path.join(SHOTS, f's85-{ca}-{k}.png') for ca, k, _ in fr]
    if not all(os.path.exists(f) for f in files): print('thiếu ảnh', name); continue
    ims = [Image.open(f).convert('RGB') for f in files]
    H = max(im.height for im in ims)
    gap = 6; W = sum(im.width for im in ims) + gap * (len(ims) - 1)
    sheet = Image.new('RGB', (W, H), (12, 14, 20)); x = 0; d = ImageDraw.Draw(sheet)
    for im, (_, _, lab) in zip(ims, fr):
        sheet.paste(im, (x, (H - im.height) // 2)); d.rectangle([x + 6, 6, x + 6 + 7 * len(lab) + 12, 26], fill=(0, 0, 0)); d.text((x + 11, 9), lab, fill=(255, 216, 106)); x += im.width + gap
    sheet = sheet.resize((int(sheet.width * .75), int(sheet.height * .75)), Image.LANCZOS)
    out = os.path.join(MEDIA, f'tuan8-{name}.jpg'); sheet.save(out, quality=82, optimize=True); made.append((out, os.path.getsize(out)))
for f, n in made: print(os.path.relpath(f, ROOT), n)
