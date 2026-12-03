# Ghép ảnh tools/shots/vp-*.png (tools/shot_vat_pham.js) thành media/tuan9-vat-pham.jpg (tuần 9 mục 3: vật phẩm + quan tiền).
# Chạy: python3 tools/sheet_vat_pham.py
import os
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SH, MD = os.path.join(ROOT, 'tools', 'shots'), os.path.join(ROOT, 'media')
def row(names, labels):
    ims = [Image.open(os.path.join(SH, 'vp-%s.png' % n)).convert('RGB') for n in names]
    h = max(i.height for i in ims); W = sum(i.width for i in ims) + 8 * (len(ims) - 1)
    o = Image.new('RGB', (W, h + 26), (12, 12, 18)); d = ImageDraw.Draw(o); x = 0
    for i, l in zip(ims, labels):
        o.paste(i, (x, 26)); d.text((x + 6, 6), l, fill=(232, 176, 74)); x += i.width + 8
    return o
a = row(['menu', 'dubao', 'thuoc', 'duoc'], ['1. Menu Vat pham (tui 4/4)', '2. Thuoc -> Linh: du bao', '3. Dung: hieu ung Tung Kinh', '4. Cam Duoc trong suong'])
b = row(['mang', 'nhat', 'chuong', 'ketqua'], ['5. Dich mang Thuoc (roi khi ha)', '6. Ha dich: Nhat Thuoc', '7. Man chuong: Quan tien', '8. Ket qua: +tien'])
W = max(a.width, b.width); o = Image.new('RGB', (W, a.height + b.height + 8), (12, 12, 18)); o.paste(a, (0, 0)); o.paste(b, (0, a.height + 8))
o = o.resize((o.width * 2 // 3, o.height * 2 // 3), Image.LANCZOS)
o.save(os.path.join(MD, 'tuan9-vat-pham.jpg'), quality=80); print('tuan9-vat-pham.jpg', o.size)
