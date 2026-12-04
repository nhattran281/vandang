"""Ghép ảnh Ch.8 hiệp 2 + kết game (tuần 10 mục 3b-2) từ tools/shots/ch8b-*.png (tools/shot_ch8b.js) → media/tuan10-ch8-*.jpg."""
import os
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S, M = os.path.join(ROOT, 'tools', 'shots'), os.path.join(ROOT, 'media')
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 18)
except Exception: F = ImageFont.load_default()
def sheet(items, out, h=600, crop=None):
    ims = []
    for name, label in items:
        im = Image.open(os.path.join(S, 'ch8b-%s.png' % name)).convert('RGB')
        if crop and name in crop: im = im.crop(crop[name])
        im = im.resize((int(im.width * h / im.height), h))
        d = ImageDraw.Draw(im); d.rectangle([0, h - 30, im.width, h], fill=(0, 0, 0)); d.text((8, h - 26), label, fill=(255, 210, 122), font=F)
        ims.append(im)
    W = sum(i.width for i in ims) + 6 * (len(ims) - 1); out_im = Image.new('RGB', (W, h), (20, 20, 24)); x = 0
    for i in ims: out_im.paste(i, (x, 0)); x += i.width + 6
    out_im.save(os.path.join(M, out), quality=86); print(out, out_im.size)
sq = (40, 40, 350, 350)
sheet([('ngu-tinh', 'Ngư tinh'), ('thuong-luong', 'Thuồng luồng')], 'tuan10-ch8-boss.jpg', 520, {'ngu-tinh': sq, 'thuong-luong': sq})
sheet([('cau-sap', 'Cầu sập (nước bắn)'), ('cau-gay', 'Cầu gãy'), ('nhan', 'Nhãn không chồng nhau')], 'tuan10-ch8-cau-gay.jpg')
sheet([('cut-1', '1 · rước đèn từ bến'), ('cut-2', '2 · Linh'), ('cut-3', '3 · đốm lửa lên tháp'), ('cut-4', '4 · tháp bùng sáng'), ('cut-5', '5 · lời kể khép game')], 'tuan10-ch8-cutscene.jpg')
sheet([('ket', 'Hết chiến dịch'), ('ket-en', 'Campaign complete'), ('man-chinh', 'Màn chính')], 'tuan10-ch8-het-chien-dich.jpg')
