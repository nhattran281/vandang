# Ghép ảnh tools/shots/ch5-*.png (tools/shot_ch5.js) thành media/tuan9-*.jpg (tuần 9 mục 4: Map E + Ch.5).
# Chạy: python3 tools/sheet_ch5.py
import os
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SH, MD = os.path.join(ROOT, 'tools', 'shots'), os.path.join(ROOT, 'media')
def sheet(out, names, labels):
    ims = [Image.open(os.path.join(SH, 'ch5-%s.png' % n)).convert('RGB') for n in names]
    h = max(i.height for i in ims); W = sum(i.width for i in ims) + 8 * (len(ims) - 1)
    o = Image.new('RGB', (W, h + 26), (12, 12, 18)); d = ImageDraw.Draw(o); x = 0
    for i, l in zip(ims, labels):
        o.paste(i, (x, 26)); d.text((x + 6, 6), l, fill=(232, 176, 74)); x += i.width + 8
    o.save(os.path.join(MD, out), quality=82); print(out, o.size)
sheet('tuan9-dam-ho.jpg', ['mo-dau', 'suong', 'dam', 'dam-gan'], ['Ch.5 hoi thoai mo', 'Vao tran (suong nhe)', 'Map E tat suong: dam, loi noi, thap', 'Can canh: sen, lau, dao thap'])
sheet('tuan9-quan-ch5.jpg', ['quan-lam_thuy', 'quan-ho_tinh', 'quan-vien_phap'], ['Lam Thuy', 'Ho tinh', 'Phap su Vien'])
sheet('tuan9-lam-thuy.jpg', ['trieu', 'trieu-xong', 'cuon', 'suong-mat', 'set-uot', 'set-lan'], ['Trieu', 'O ngap', 'Cuon (keo)', 'Suong Mat', 'Set Uot', 'Set lan theo nuoc'])
sheet('tuan9-thap-sang.jpg', ['thap-sang', 'thap-sang-xa', 'me-hoac', 'me-hoac-en'], ['Linh thap thap', 'Thap sang: suong tan ca map', 'Ho tinh Me hoac', 'Charmed (en)'])
