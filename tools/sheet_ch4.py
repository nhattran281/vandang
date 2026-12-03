# Ghép ảnh tools/shots/ch4-*.png (tools/shot_ch4.js) thành media/tuan9-*.jpg (tuần 9 mục 1: Map D + Ch.4).
# Chạy: python3 tools/sheet_ch4.py
import os
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SH, MD = os.path.join(ROOT, 'tools', 'shots'), os.path.join(ROOT, 'media')
def sheet(out, names, labels):
    ims = [Image.open(os.path.join(SH, 'ch4-%s.png' % n)).convert('RGB') for n in names]
    h = max(i.height for i in ims); W = sum(i.width for i in ims) + 8 * (len(ims) - 1)
    o = Image.new('RGB', (W, h + 26), (12, 12, 18)); d = ImageDraw.Draw(o); x = 0
    for i, l in zip(ims, labels):
        o.paste(i, (x, 26)); d.text((x + 6, 6), l, fill=(232, 176, 74)); x += i.width + 8
    o.save(os.path.join(MD, out), quality=82); print(out, o.size)
sheet('tuan9-cho-ma.jpg', ['suong', 'kientruc', 'kientruc-gan'], ['Ch.4 vao tran (suong)', 'Map D tat suong: nha pho, mai, mieu', 'Can canh: mai ngoi, sap, den long giay'])
sheet('tuan9-quan-moi.jpg', ['quan-meo', 'quan-su_khong', 'quan-nga_quy', 'quan-vien_chi_huy'], ['Meo', 'Su Khong (tren mieu)', 'Nga quy', 'Chi huy Vien'])
sheet('tuan9-noi-chuyen.jpg', ['noi-chuyen', 'thoai', 'thoai-en'], ['Menu: Noi chuyen', 'Chieu mo Su Khong', 'Talk (en)'])
sheet('tuan9-vien-binh.jpg', ['vien-binh'], ['Vien binh Nga quy (o tim) o mieu'])
