"""Vân Đăng · Ghép ảnh so sánh tạo hình quân trước/sau (tuần 7 mục 1).
Đọc tools/shots/units-<nhãn>-<khung>-<mẫu>-{o,can}.png (do tools/shot_units.js chụp) và ghép thành một bảng:
mỗi cột một mẫu quân; hàng = (nhãn × khung) cho ảnh cỡ thường (phóng ×3, không nội suy) và ảnh cận cảnh.
Chạy: python3 tools/sheet_units.py truoc sau  → tools/shots/units-so-sanh.png
"""
import os, sys
from PIL import Image, ImageDraw

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots')
TAGS = sys.argv[1:] or ['truoc', 'sau']
VIEWS = ['doc', 'ngang']
UNITS = ['dang', 'linh', 'tran', 'cuoi', 'hung_no', 'vien_kiem', 'vien_giao', 'vien_cung', 'ma_da', 'ma_tranh', 'ma_de', 'hum_tinh']
C = 132  # cạnh ô ảnh


def cell(p, up):
    if not os.path.exists(p):
        return Image.new('RGB', (C, C), (40, 0, 0))
    im = Image.open(p).convert('RGB')
    if up:  # cỡ thường: phóng điểm ảnh để thấy đúng thứ người chơi thấy ở ~1 ô
        im = im.resize((im.width * 3, im.height * 3), Image.NEAREST)
    im.thumbnail((C, C))
    out = Image.new('RGB', (C, C), (16, 16, 20)); out.paste(im, ((C - im.width) // 2, (C - im.height) // 2)); return out


rows = [(t, v, k) for t in TAGS for v in VIEWS for k in ('o', 'can')]
LW = 120
sheet = Image.new('RGB', (LW + C * len(UNITS), 18 + C * len(rows)), (8, 8, 10))
dr = ImageDraw.Draw(sheet)
for i, u in enumerate(UNITS):
    dr.text((LW + i * C + 4, 3), u, fill=(230, 220, 190))
for j, (t, v, k) in enumerate(rows):
    y = 18 + j * C
    dr.text((4, y + C // 2 - 6), f'{t} {v} {"1 o x3" if k == "o" else "can"}', fill=(230, 220, 190))
    for i, u in enumerate(UNITS):
        sheet.paste(cell(os.path.join(D, f'units-{t}-{v}-{u}-{k}.png'), k == 'o'), (LW + i * C, y))
out = os.path.join(D, 'units-so-sanh.png'); sheet.save(out); print(out, sheet.size)

# Trận đánh (8 khung, ~0,17 s/khung) cho mỗi cặp — kiểm hoạt ảnh GSAP với rig mới.
FIGHTS = ['tran', 'dang', 'hung_no', 'cuoi']
rows = [(t, f) for t in TAGS for f in FIGHTS if os.path.exists(os.path.join(D, f'units-{t}-tran-{f}-0.png'))]
if rows:
    F = 150
    sh = Image.new('RGB', (LW + F * 8, F * len(rows)), (8, 8, 10)); dr = ImageDraw.Draw(sh)
    for j, (t, f) in enumerate(rows):
        dr.text((4, j * F + F // 2 - 6), f'{t} {f}', fill=(230, 220, 190))
        for k in range(8):
            p = os.path.join(D, f'units-{t}-tran-{f}-{k}.png')
            if os.path.exists(p):
                im = Image.open(p).convert('RGB'); im.thumbnail((F, F)); sh.paste(im, (LW + k * F, j * F))
    out = os.path.join(D, 'units-tran.png'); sh.save(out); print(out, sh.size)
