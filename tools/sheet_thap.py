# Ghép ảnh tools/shots/thap-*.png (tools/shot_thap.js) thành media/tuan9-thap-*.jpg (tuần 9 mục 2: Thắp tháp + Linh thăng Đèn Thiêng).
# Chạy: python3 tools/sheet_thap.py
import os
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SH, MD = os.path.join(ROOT, 'tools', 'shots'), os.path.join(ROOT, 'media')
def sheet(out, names, labels):
    ims = [Image.open(os.path.join(SH, 'thap-%s.png' % n)).convert('RGB') for n in names]
    h = max(i.height for i in ims); W = sum(i.width for i in ims) + 8 * (len(ims) - 1)
    o = Image.new('RGB', (W, h + 26), (12, 12, 18)); d = ImageDraw.Draw(o); x = 0
    for i, l in zip(ims, labels):
        o.paste(i, (x, 26)); d.text((x + 6, 6), l, fill=(232, 176, 74)); x += i.width + 8
    o.save(os.path.join(MD, out), quality=82); print(out, o.size)
sheet('tuan9-thap-tong.jpg', ['truoc', 'dang', 'cut', 'sang'], ['1. Linh tren thap: nut Thap', '2. Dang thap: le loi, dom dom', '3. Dau luot sau: thap sang', '4. Suong tan, Linh = Den Thieng'])
sheet('tuan9-thap-gian-doan.jpg', ['gian', 'cut-en'], ['Bi danh mat HP: gian doan', 'Tower lit (en)'])
