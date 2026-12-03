# Ghép ảnh tools/shots/ch6-*.png (tools/shot_ch6.js) thành media/tuan10-*.jpg (tuần 10 mục 1: Ch.6 "Rễ Mộc Tinh").
# Chạy: python3 tools/sheet_ch6.py
import os
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SH, MD = os.path.join(ROOT, 'tools', 'shots'), os.path.join(ROOT, 'media')
def sheet(out, names, labels):
    ims = [Image.open(os.path.join(SH, 'ch6-%s.png' % n)).convert('RGB') for n in names]
    h = max(i.height for i in ims); W = sum(i.width for i in ims) + 8 * (len(ims) - 1)
    o = Image.new('RGB', (W, h + 26), (12, 12, 18)); d = ImageDraw.Draw(o); x = 0
    for i, l in zip(ims, labels):
        o.paste(i, (x, 26)); d.text((x + 6, 6), l, fill=(232, 176, 74)); x += i.width + 8
    o.save(os.path.join(MD, out), quality=82); print(out, o.size)
sheet('tuan10-ch6-map.jpg', ['mo-dau', 'map', 'map-gan'], ['Ch.6 hoi thoai mo', 'Map C dung lai: thap 2, re, xac', 'Can canh: Moc tinh, re, o re sap lan'])
sheet('tuan10-quan-ch6.jpg', ['quan-son_nhan', 'quan-moc_tinh', 'quan-meo_quy', 'quan-quy_nhap_trang'], ['Son Nhan', 'Moc tinh', 'Mieu quy', 'Quy nhap trang'])
sheet('tuan10-son-nhan.jpg', ['dung-vach', 'dung-vach-xong', 'nang-dat', 'thach-giap', 'da-lo'], ['Dung Vach', 'Vach 3 luot', 'Nang Dat (+1)', 'Thach Giap', 'Da Lo (lap o sau)'])
sheet('tuan10-re-xac.jpg', ['re-lan', 'chat-re', 'chat-re-en', 'xac-day', 'thap-sang'], ['Re lan -> Troi', 'Nut Chat re', 'Cut roots (en)', 'Mieu quy goi xac day', 'Thap 2 sang'])
