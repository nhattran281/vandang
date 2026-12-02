#!/usr/bin/env python3
"""Vân Đăng · Ghép ảnh trước/sau ánh sáng & môi trường (tuần 7 mục 5) từ tools/shots/as-<nhãn>-*.png (tools/shot_anhsang.js).
Chạy: python3 tools/sheet_anhsang.py truoc sau  → media/tuan7-anh-sang-doc.jpg, -ngang.jpg, -can.jpg"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SH, MEDIA = os.path.join(ROOT, 'tools', 'shots'), os.path.join(ROOT, 'media')
A, B = (sys.argv[1:3] + ['truoc', 'sau'])[:2] if len(sys.argv) > 2 else ('truoc', 'sau')


def font(n):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, n)
    return ImageFont.load_default()


def img(tag, name):
    return Image.open(os.path.join(SH, 'as-%s-%s.png' % (tag, name))).convert('RGB')


def sheet(rows, cols, cell, out, crop=None, scale=1.0):
    """rows: [(nhãn hàng, [tên ảnh...])]; mỗi ô gồm ảnh trước (trên/trái) và sau."""
    f = font(15)
    w, h = cell
    W, H = 110 + len(cols) * (w * 2 + 16), 30 + len(rows) * (h + 10)
    im = Image.new('RGB', (W, H), (24, 24, 28))
    d = ImageDraw.Draw(im)
    for ci, c in enumerate(cols):
        x = 110 + ci * (w * 2 + 16)
        d.text((x + 4, 6), c + ' · trước', font=f, fill=(200, 200, 200))
        d.text((x + w + 8, 6), c + ' · sau', font=f, fill=(255, 220, 140))
    for ri, (label, names) in enumerate(rows):
        y = 30 + ri * (h + 10)
        d.text((6, y + h // 2 - 8), label, font=f, fill=(230, 230, 230))
        for ci, n in enumerate(names):
            x = 110 + ci * (w * 2 + 16)
            for k, tag in enumerate((A, B)):
                p = img(tag, n)
                if crop:
                    p = p.crop(crop(p))
                im.paste(p.resize((w, h)), (x + k * (w + 4), y))
    im.save(os.path.join(MEDIA, out), quality=86)
    print(out, im.size)


# màn dọc: cả map Ch.1–3 (cắt phần bàn cờ)
sheet([('Dọc', ['doc-ch1', 'doc-ch2', 'doc-ch3'])], ['Ch.1', 'Ch.2', 'Ch.3'], (220, 400), 'tuan7-anh-sang-doc.jpg', crop=lambda p: (0, 150, 390, 860 - 150))
sheet([('Ngang', ['ngang-ch1']), ('', ['ngang-ch2']), ('', ['ngang-ch3'])], ['Ch.1–3'], (520, 240), 'tuan7-anh-sang-ngang.jpg')
sheet([('Đèn|đã đi', ['can-dang', 'can-dang-da-di']), ('Đom đóm|bờ', ['can-linh', 'can-ch1-bo']), ('Thuyền|cầu', ['can-ch1-thuyen', 'can-ch2-cau'])],
      ['(1)', '(2)'], (260, 260), 'tuan7-anh-sang-can.jpg')
