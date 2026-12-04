# Ghép ảnh tools/shots/ch7-*.png (tools/shot_ch7.js) thành media/tuan10-ch7-*.jpg (tuần 10 mục 2: Ch.7 "Đêm Rằm Tháng Bảy").
# Chạy: python3 tools/sheet_ch7.py
import os
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SH, MD = os.path.join(ROOT, 'tools', 'shots'), os.path.join(ROOT, 'media')
def sheet(out, names, labels):
    ims = [Image.open(os.path.join(SH, 'ch7-%s.png' % n)).convert('RGB') for n in names]
    h = max(i.height for i in ims); W = sum(i.width for i in ims) + 8 * (len(ims) - 1)
    o = Image.new('RGB', (W, h + 26), (12, 12, 18)); d = ImageDraw.Draw(o); x = 0
    for i, l in zip(ims, labels):
        o.paste(i, (x, 26)); d.text((x + 6, 6), l, fill=(232, 176, 74)); x += i.width + 8
    o.save(os.path.join(MD, out), quality=82); print(out, o.size)
sheet('tuan10-ch7-map.jpg', ['mo-dau', 'map', 'quang-truong'], ['Ch.7 hoi thoai mo', 'Map D dem ram: toi han, 3 cong am', 'Quang truong Bac: Linh bi giu'])
sheet('tuan10-ch7-quan.jpg', ['quan-dau_bay', 'quan-vien_phap_xa'], ['Dau bay (Ma, Bay)', 'Phap su Vien tam xa'])
sheet('tuan10-ch7-cong-am.jpg', ['bao-truoc', 'vien-binh', 'chan-mieu', 'info-dau_bay'], ['Bao truoc o tim', 'Nga quy ra o mieu', 'Tran dung mieu: chan', 'Thong tin Dau bay'])
sheet('tuan10-ch7-giai-cuu.jpg', ['giai-cuu', 'giai-cuu-en', 'thoai'], ['Nut Giai cuu', 'Rescue (en)', 'Hoi thoai giai cuu'])
