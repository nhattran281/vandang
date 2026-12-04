# Ghép ảnh Ch.8 hiệp 1 (tuần 10 mục 3a) từ tools/shots/ch8-*.png → media/tuan10-ch8-*.jpg. Chạy sau tools/shot_ch8.js.
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = lambda n: Image.open(os.path.join(ROOT, 'tools', 'shots', n + '.png')).convert('RGB')
def row(names, out, h=760):
    ims = [S(n) for n in names]; ims = [i.resize((int(i.width * h / i.height), h)) for i in ims]
    o = Image.new('RGB', (sum(i.width for i in ims) + 8 * (len(ims) - 1), h), (10, 10, 16)); x = 0
    for i in ims: o.paste(i, (x, 0)); x += i.width + 8
    o.save(os.path.join(ROOT, 'media', out), quality=82); print(out, o.size)
row(['ch8-mo-dau', 'ch8-canh-bao', 'ch8-den-long'], 'tuan10-ch8-mo-dau.jpg')
row(['ch8-nuoc-len', 'ch8-nuoc-cuon', 'ch8-dinh-trieu', 'ch8-info-ngap-en'], 'tuan10-ch8-thuy-trieu.jpg')
row(['ch8-vo-minh'], 'tuan10-ch8-vo-minh.jpg', 420)
