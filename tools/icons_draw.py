#!/usr/bin/env python3
"""Vân Đăng · Bộ icon HUD (tuần 7 mục 6, GDD 1, 12.1; phụ lục Phát hành F).

Sinh data/icons.json: mỗi icon là danh sách nét vẽ trên lưới 24×24, phần vẽ (src/71-icons.js) dựng Path2D rồi tô lên canvas #hud.
  - Tự vẽ (nguồn "tu_ve"): tài nguyên kỹ năng, trạng thái, buff/debuff, loại vũ khí, rương/làng/đèn lồng — hình khối đậm, ít chi tiết
    để đọc rõ ở 24–32 px; motif dân gian Việt (giọt dầu lửa xanh, đàn nguyệt, bùa giấy, hoa sen, nhà tranh, đèn ông sao).
  - Kenney (nguồn "kenney", CC0): 4 nút HUD (Hết lượt, Lưu tạm, Tua, Cài đặt) lấy từ vendor/kenney-icons/*.svg (glyph font,
    trục y hướng lên) và chỉ đổi toạ độ sang lưới 24, không sửa hình.
Mỗi nét: ["f", d] tô kín (luật evenodd trong chính nét đó → khoét lỗ) · ["s", d, bề dày] vẽ nét (đầu tròn).
Chạy: python3 tools/icons_draw.py   (rồi python3 tools/build.py)
"""
import json
import math
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def f(v):
    s = ('%.1f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def poly(pts, close=True):
    return 'M' + 'L'.join(f(x) + ' ' + f(y) for x, y in pts) + ('Z' if close else '')


def rot(pts, deg, cx=12, cy=12):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return [(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c) for x, y in pts]


def circle(cx, cy, r, n=20):
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def ellipse(cx, cy, rx, ry, n=24, a0=0, a1=2 * math.pi):
    return [(cx + rx * math.cos(a0 + (a1 - a0) * i / n), cy + ry * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def star(cx, cy, R, r, k=5, a0=-90):
    out = []
    for i in range(k * 2):
        rr = R if i % 2 == 0 else r; a = math.radians(a0 + i * 180 / k)
        out.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return out


def spark(cx, cy, r):   # sao 4 cánh (choáng)
    q = r * .3
    return [(cx, cy - r), (cx + q, cy - q), (cx + r, cy), (cx + q, cy + q), (cx, cy + r), (cx - q, cy + q), (cx - r, cy), (cx - q, cy - q)]


def taper(curve, w0, w1):
    """Dải thon theo đường cong (danh sách điểm): bề rộng w0 ở đầu → w1 ở cuối. Trả về đa giác."""
    L, R = [], []
    n = len(curve)
    for i, (x, y) in enumerate(curve):
        x0, y0 = curve[max(0, i - 1)]; x1, y1 = curve[min(n - 1, i + 1)]
        dx, dy = x1 - x0, y1 - y0; l = math.hypot(dx, dy) or 1
        nx, ny = -dy / l, dx / l; w = (w0 + (w1 - w0) * i / (n - 1)) / 2
        L.append((x + nx * w, y + ny * w)); R.append((x - nx * w, y - ny * w))
    return L + R[::-1]


def quad(p0, p1, p2, n=8):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


def shield(cx=12, top=2, w=17, h=20):
    x0, x1 = cx - w / 2, cx + w / 2
    side = [(x1, top + 2.6), (x1, top + h * .42)]
    rcurve = quad((x1, top + h * .42), (x1 - .5, top + h * .85), (cx, top + h))
    lcurve = quad((cx, top + h), (x0 + .5, top + h * .85), (x0, top + h * .42))
    return [(cx, top)] + side + rcurve[1:] + lcurve[1:] + [(x0, top + 2.6)]


def scale_pts(pts, k, cx=12, cy=12):
    return [(cx + (x - cx) * k, cy + (y - cy) * k) for x, y in pts]


ARROW_DN = [(10.6, 5.5), (13.4, 5.5), (13.4, 10.5), (16.2, 10.5), (12, 15.5), (7.8, 10.5), (10.6, 10.5)]
ARROW_UP = [(x, 24 - y) for x, y in ARROW_DN]


def skill_icons():
    # Nét khắc cô đọng trên lưới 24: mỗi chiêu có hình riêng, màu giúp nhận ra nhóm.
    jade, amber, coral, lilac, water, earth = '#89e0bd', '#f8cb7a', '#ff9577', '#d5b8f8', '#88d8ef', '#deb48c'
    designs = {
        'soi': (jade, 'M5 12Q12 4 19 12Q12 20 5 12ZM10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0Z', 'M12 2v3m0 14v3M2 12h2m16 0h2'),
        'tran': (amber, 'M9 3h6l2 4-2 2 2 9h-3v3h-4v-3H7l2-9-2-2Z', 'M4 8l-2 4 2 4m16-8 2 4-2 4'),
        'hoa': (coral, 'M12 2c5 6 1 8 5 9l2-4c5 10 0 15-7 15S2 16 7 10c0 4 2 3 2 2 2-3 2-5 3-10ZM12 15c-3 3-2 5 0 5s3-2 0-5Z', ''),
        'ho': (jade, 'M12 2l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6Zm0 3L7 8v4c0 3 2 6 5 7 3-1 5-4 5-7V8Z', 'M12 8l2 4-2 4-2-4Z'),
        'den_dan': (jade, 'M8 5h8l3 6-3 6H8l-3-6Zm4 3-2 3 2 3 2-3ZM10 19h4v3h-4Z', 'M3 5l2 2m14 0 2-2m-2 12 2 2M3 19l2-2'),
        'tran_hoa': (coral, 'M3 10h8V5l9 7-9 7v-5H3Zm14-7 4 3-2 3Zm0 18 2-4 2 3Z', 'M5 6l2 1m-2 10 2-1'),
        'den_ho_menh': (amber, 'M9 7h6l3 4-2 7H8l-2-7Zm3 3-2 4 2 2 2-2ZM9 20h6v2H9Z', 'M9 6V4a3 3 0 0 1 6 0v2M3 10l-1 3 1 3m18-6 1 3-1 3'),
        'che_chan': (earth, 'M3 8l5-3 4 3v6l-4 5-5-5Zm10-2 4-3 4 3v8l-4 5-4-4Z', 'M5 11l3 3m8-4 3 3'),
        'yem_ho': (amber, 'M3 5l6 2-2 2 6 6-2 2-6-6-2 2Zm11 2h7v2h-5v4h-2Z', 'M15 17l6 4m-4-6 4 2M4 20l3-2'),
        'ban_no_than': (amber, 'M2 11h14l-3-3 1.5-1.5L20 12l-5.5 5.5L13 16l3-3H2Z', 'M8 3q-4 9 0 18M8 3l4 9-4 9'),   # Phát nỏ thần (CT-C2-D3): mũi tên + cánh nỏ
        'nghi_binh': (lilac, 'M3 7l8-2 1 4-2 7-2 2-4-4Zm2 3 4 2-3 1Zm8-1 8 2-1 6-4 4-3-4Zm2 5 4-1-2 3Z', 'M14 3l4 2'),
        'hat_xam': (lilac, 'M4 13l4 3-4 4v-3H2v-2h2Zm12-10 5 4-5 4V8h-2V6h2Z', 'M4 11a8 8 0 0 1 8-7m8 9a8 8 0 0 1-8 7M11 8v7l-3 1'),
        'noi_phet': (lilac, 'M2 13q6-5 11-4l5 4q-7 8-16 0Zm4 0q5 3 9 0-5-2-9 0Z', 'M17 7l3-3m0 7 3-1M8 7l2-3'),
        've_khich': (amber, 'M11 4h2v15h-2ZM5 7h2v8H5Zm12 0h2v8h-2ZM2 10h2v3H2Zm18 0h2v3h-2Z', 'M8 20l4 2 4-2'),
        'tung_kinh': (jade, 'M3 6q5-2 9 1 4-3 9-1v12q-5-2-9 1-4-3-9-1Z', 'M12 8v9M6 10l3 1m-3 3 3 1m6-4 3-1m-3 5 3-1'),
        'tinh_tam': (jade, 'M12 4q5 5 0 10-5-5 0-10ZM3 11q7 0 9 5-6 3-9-5Zm18 0q-7 0-9 5 6 3 9-5Z', 'M5 20q7 3 14 0'),
        'tru_ta': (amber, 'M9 2h6v4l3 2v13H6V8l3-2Zm2 7v4H9v2h2v4h2v-4h2v-2h-2V9Z', 'M3 5l2-2m14 0 2 2'),
        'trieu': (water, 'M2 12q7-7 13-3l3-2 4 1-3-5q-6-3-11 1Z', 'M2 17q3-3 7 0t7 0t6 0M2 21q3-3 7 0t7 0t6 0'),
        'cuon': (water, 'M3 9a9 9 0 1 1 1 9l3-2a6 6 0 1 0 0-8l3 3H3Z', 'M15 11q-5-4-5 1 0 2 3 2'),
        'suong_mat': (jade, 'M6 13a4 4 0 0 1 1-8 5 5 0 0 1 9 2 3 3 0 1 1 1 6Z', 'M2 17q4-3 8 0t11 0M6 21h12'),
        'set_uot': (water, 'M12 2h7l-5 7h5l-10 9 2-7H7Z', 'M2 18l4 2 4-2m5 2 3-2 4 2M4 11l-2 3'),
        'dung_vach': (earth, 'M2 20l2-10 4-3 1 13ZM9 20l1-14 3-3 3 4v13Zm8 0 1-11 3 2 1 9Z', 'M3 22h18'),
        'nang_dat': (earth, 'M3 16l9-4 9 4-9 5Zm9-14 5 6h-3v4h-4V8H7Z', 'M4 21l8 2 8-2'),
        'thach_giap': (earth, 'M12 3l9 6-2 8-7 5-7-5-2-8Z', 'M12 5v15m-7-9 7 4 7-4m-9-4 2 4 2-4'),
        'da_lo': (earth, 'M12 11l5-4 5 3-1 8-6 3-5-4ZM3 6l3-3 3 2-2 4Z', 'M11 4l2 2M2 13l5 3m-4 2 4 2'),
        'chua': (jade, 'M7 8q-3-4 2-5 4 0 3 5l-1 3q5 3 3 7-2 5-8 3-5-2-3-7 1-2 4-4ZM6 14q-2 4 2 5-2-2-2-5ZM14 8q1-5 8-6-1 6-8 6Z', 'M15 12q2-6 5-8'),
    }
    # Các đường khắc bên trong sách và giáp được khoét để đọc rõ trên nền tối.
    holes = {
        'tung_kinh': 'M11.4 8h1.2v8h-1.2ZM5 9l4 1v1.2l-4-1Zm0 4 4 1v1.2l-4-1Zm10-3 4-1v1.2l-4 1Zm0 4 4-1v1.2l-4 1Z',
        'thach_giap': 'M11.3 5h1.4v14h-1.4ZM6 10l6 4 6-4v1.5l-6 4-6-4Z',
    }
    return {
        'skill.' + key: {'c': color, 'p': ([['f', shape + holes.get(key, '')]] if shape else [])
                         + ([['s', line, 1.55]] if line and key not in holes else [])}
        for key, (color, shape, line) in designs.items()
    }


def icons():
    I = {}
    # ----- Tài nguyên kỹ năng (GDD 2.6) -----
    # giọt dầu: đỉnh nhọn, đáy tròn; khoét ngọn lửa ở giữa (lửa xanh của Đăng khi tô màu)
    body = quad((12, 1.5), (5.2, 9.6), (5.3, 15)) + [(12 - 6.7 * math.cos(i * math.pi / 14), 15 + 6.7 * math.sin(i * math.pi / 14)) for i in range(15)] + quad((18.7, 15), (18.8, 9.6), (12, 1.5))
    flame = quad((12, 7.6), (7.2, 13.4), (9.6, 18.2)) + quad((9.6, 18.2), (12, 20.2), (14.4, 18.2)) + quad((14.4, 18.2), (16.8, 13.4), (12, 7.6))
    I['res.dau_den'] = {'c': '#8fc8ff', 'p': [['f', poly(body) + poly(flame)]]}
    # đàn nguyệt: bầu tròn + cần đàn + 2 khoá; khoét lỗ thoát âm
    # đàn nguyệt dựng đứng, đối xứng (02/12: bản nghiêng trông như ký hiệu ♂): bầu tròn + cần thẳng + đầu đàn 4 khoá; khoét lỗ thoát âm + 2 dây
    I['res.nhip_dan'] = {'c': '#ffd27a', 'p': [
        ['f', poly([(11.2, 3), (12.8, 3), (12.8, 12.4), (11.2, 12.4)]) + poly([(10.6, .7), (13.4, .7), (13.4, 4.2), (10.6, 4.2)])],
        ['f', poly([(7.8, 1.2), (10.6, 1.2), (10.6, 2.2), (7.8, 2.2)]) + poly([(7.8, 3), (10.6, 3), (10.6, 4), (7.8, 4)]) + poly([(13.4, 1.2), (16.2, 1.2), (16.2, 2.2), (13.4, 2.2)]) + poly([(13.4, 3), (16.2, 3), (16.2, 4), (13.4, 4)])],
        ['f', poly(circle(12, 17.4, 5.9, 24)) + poly(circle(12, 16.4, 1.5, 12)) + poly([(9.6, 20), (14.4, 20), (14.4, 21), (9.6, 21)])]]}
    # linh lực: quả cầu linh khí, khoét đường xoáy kiểu âm dương
    # linh lực: quả cầu linh khí đối xứng, khoét xoáy, 8 tia ngắn quanh (bỏ đốm lệch góc → hết giống ♂)
    sw = taper([(12 + 4.4 * math.cos(a) * (1 - i / 40), 12 + 4.4 * math.sin(a) * (1 - i / 40)) for i, a in enumerate(math.radians(-90 + 360 * 1.1 * j / 40) for j in range(41))], 2.2, .5)
    rays = ''.join(poly(rot([(11.2, .6), (12.8, .6), (12.4, 3.2), (11.6, 3.2)], a)) for a in range(0, 360, 45))
    I['res.linh_luc'] = {'c': '#c6a7ff', 'p': [['f', poly(circle(12, 12, 7.4, 28)) + poly(sw)], ['f', rays]]}
    # niệm lực: hoa sen 5 cánh + đài
    petal = lambda deg, L, W: poly(rot(quad((12, 17), (12 - W, 17 - L * .55), (12, 17 - L)) + quad((12, 17 - L), (12 + W, 17 - L * .55), (12, 17))[1:], deg, 12, 17))
    I['res.niem_luc'] = {'c': '#ffb0a0', 'p': [['f', petal(0, 14, 4.2)], ['f', petal(-38, 12, 3.6)], ['f', petal(38, 12, 3.6)], ['f', petal(-72, 9.5, 3)], ['f', petal(72, 9.5, 3)],
                                                ['f', poly(quad((3, 19), (12, 23.5), (21, 19)) + quad((21, 19), (12, 20.5), (3, 19))[1:])]]}
    # Thể lực: hai vạch chuyển động hướng lên.
    I['res.the_luc'] = {'c': '#9fe08a', 'p': [['s', 'M5 12L12 5L19 12M5 19L12 12L19 19', 2.8]]}
    # Lẫy thần (CT-C2-D3): mảnh móng rùa vàng làm lẫy nỏ, khoét một lỗ chốt.
    I['res.lay_no'] = {'c': '#f8cb7a', 'p': [['f', 'M12 2l6 6-2 2 3 5-7 7-2-6-5-2 3-3-2-3ZM12 12a1.6 1.6 0 1 0 0.01 0Z']]}
    # ----- Trạng thái (GDD 2.7) -----
    I['status.bong'] = {'c': '#8fc8ff', 'p': [['f', poly(quad((12, 1.5), (13.5, 7), (17.5, 10)) + quad((17.5, 10), (21, 14.5), (17.6, 19.3)) + quad((17.6, 19.3), (12, 24), (6.4, 19.3))
                                                       + quad((6.4, 19.3), (3.6, 15.4), (6.9, 9.9)) + quad((6.9, 9.9), (7.6, 13.1), (10.1, 13.6)) + quad((10.1, 13.6), (8.6, 7), (12, 1.5)))
                                                  + poly(quad((12, 13), (9, 16.4), (10.4, 19.3)) + quad((10.4, 19.3), (12, 20.5), (13.6, 19.3)) + quad((13.6, 19.3), (15, 16.4), (12, 13)))]]}
    moon = [(12 + 9 * math.cos(a), 14 + 9 * math.sin(a)) for a in (math.radians(-80 + 280 * i / 30) for i in range(31))]
    inner = [(16.2 + 6.6 * math.cos(a), 10.6 + 6.6 * math.sin(a)) for a in (math.radians(200 - 300 * i / 30) for i in range(31))]
    I['status.ngu'] = {'c': '#b9c8ff', 'p': [['f', poly(moon + inner)], ['s', 'M17.4 1.2h5l-5 5.2h5', 2]]}
    I['status.choang'] = {'c': '#ffe07a', 'p': [['s', poly(ellipse(12, 15, 9.5, 4.2, 40)[:-1]), 1.8], ['f', poly(spark(6.6, 8.2, 4.6))], ['f', poly(spark(17.6, 5.6, 3.6))], ['f', poly(spark(16.8, 17.8, 3.4))]]}
    sp = [(12 + .45 * t * math.cos(t), 12 + .45 * t * math.sin(t)) for t in (i * .25 for i in range(0, 77))]
    I['status.me_hoac'] = {'c': '#e2b4ff', 'p': [['s', poly(sp, False), 2.2]]}
    big = quad((9, 3), (2.8, 11.5), (3.4, 15.6)) + [(9 - 5.6 * math.cos(i * math.pi / 12), 15.6 + 5.6 * math.sin(i * math.pi / 12)) for i in range(13)] + quad((14.6, 15.6), (15.2, 11.5), (9, 3))
    small = scale_pts(big, .5, 9, 3)
    small = [(x + 9.6, y - .4) for x, y in small]
    small2 = [(x + 9.2, y + 9.6) for x, y in scale_pts(big, .42, 9, 3)]
    I['status.uot'] = {'c': '#7fd0ff', 'p': [['f', poly(big)], ['f', poly(small)], ['f', poly(small2)]]}
    # trói: cọc + 3 vòng dây quấn
    # trói (02/12): cuộn dây thừng 2 vòng + đầu dây thả xuống (bản cọc + vòng cũ trông như quả cầu)
    I['status.troi'] = {'c': '#c9a46a', 'p': [
        ['s', poly(ellipse(12, 7.6, 8.4, 3.8, 28)[:-1]), 2.6], ['s', poly(ellipse(12, 12.4, 8.4, 3.8, 28)[:-1]), 2.6],
        ['s', poly(quad((20, 13.6), (21, 18.4), (17.4, 22.4)), False), 2.6]]}
    # ----- Buff / debuff / khiên (hiệu ứng kỹ năng, vũ khí) -----
    sh = shield()
    I['shield'] = {'c': '#bfe0ff', 'p': [['f', poly(sh) + poly(scale_pts(sh, .62, 12, 11.2))], ['f', poly(scale_pts(sh, .4, 12, 11.2))]]}
    I['debuff.def'] = {'c': '#ff9a7a', 'p': [['f', poly(sh) + poly(ARROW_DN)]]}
    # −Trúng (02/12): ống ngắm (vòng + 4 vạch chữ thập) và mũi tên xuống ở tâm — không còn mũi tên chéo góc kiểu ♂
    tg = [['s', poly(circle(12, 12, 7.6, 28)), 2.2], ['s', 'M12 .8v4M12 19.2v4M.8 12h4M19.2 12h4', 2.2]]
    I['debuff.hit'] = {'c': '#e2b4ff', 'p': tg + [['f', poly([(10.7, 7.4), (13.3, 7.4), (13.3, 11.4), (15.6, 11.4), (12, 16), (8.4, 11.4), (10.7, 11.4)])]]}
    fist = [(5, 10), (5.6, 7.6), (8.2, 7.2), (9.2, 6), (11.4, 6), (12.3, 6.8), (13.3, 5.8), (15.5, 5.8), (16.5, 6.9), (17.6, 6.3), (19.4, 6.6), (20, 8.4), (20, 15), (18.8, 19), (16, 21.6), (10, 21.6), (6.6, 19), (5, 15.6)]
    I['buff.str'] = {'c': '#ffb070', 'p': [['f', poly(fist) + poly([(x, y + 2.4) for x, y in scale_pts(ARROW_UP, .9, 12, 12)])]]}
    I['buff'] = {'c': '#ffb070', 'p': [['f', poly(scale_pts(ARROW_UP, 1.45, 12, 12))]]}
    I['debuff'] = {'c': '#e2b4ff', 'p': [['f', poly(scale_pts(ARROW_DN, 1.45, 12, 12))]]}
    # ----- Loại vũ khí (GDD 2.5) — vẽ dựng đứng rồi xoay 45° -----
    blade = [(12, .6), (13.4, 2.8), (13.4, 15), (10.6, 15), (10.6, 2.8)]
    hilt = [[(7.6, 15), (16.4, 15), (16.4, 16.9), (7.6, 16.9)], [(11.1, 16.9), (12.9, 16.9), (12.9, 21.2), (11.1, 21.2)]]
    W = lambda shapes: [['f', ''.join(poly(rot(s, 45)) for s in shapes)]]
    I['wtype.kiem'] = {'p': W([blade] + hilt + [circle(12, 22.4, 1.5, 12)])}
    dao = quad((10.4, 15.5), (10.2, 6), (12.6, .8)) + quad((12.6, .8), (16.6, 4), (14.4, 9)) + [(13.6, 15.5)]
    I['wtype.dao'] = {'p': W([dao, ellipse(12, 16.4, 3.6, 1.2, 16)[:-1], [(11.1, 17.3), (12.9, 17.3), (12.9, 22.6), (11.1, 22.6)]])}
    I['wtype.giao'] = {'p': W([[(12, .3), (14.3, 4.6), (13, 8.2), (11, 8.2), (9.7, 4.6)], [(10.2, 8.2), (13.8, 8.2), (14.8, 10.8), (9.2, 10.8)], [(11.35, 10.8), (12.65, 10.8), (12.65, 23.6), (11.35, 23.6)]])}
    # cung (02/12): dựng đứng, không xoay — thân cung cong + dây + 1 mũi tên ngang, gọn ở 24 px
    bow = quad((8.6, 1.4), (22, 12), (8.6, 22.6), 16)
    I['wtype.cung'] = {'p': [['s', poly(bow, False), 2.6], ['s', 'M8.6 1.4V22.6', 1.1], ['s', 'M3 12H18', 1.8],
                             ['f', poly([(22.6, 12), (17.6, 9), (17.6, 15)]) + poly([(1.2, 9.4), (5, 12), (1.2, 14.6), (2.8, 12)])]]}
    I['wtype.no'] = {'p': [['f', poly([(10.9, 7), (13.1, 7), (13.6, 22.5), (10.4, 22.5)])], ['s', poly(quad((2.5, 11), (12, 3.6), (21.5, 11), 16), False), 2.4],
                           ['s', poly([(2.5, 11), (12, 13.6), (21.5, 11)], False), 1], ['s', 'M12 13V4', 1.6], ['f', poly([(12, .6), (14, 4.4), (10, 4.4)])]]}
    I['wtype.lua_den'] = {'c': '#8fc8ff', 'p': [['s', poly(quad((8, 6.6), (12, -1), (16, 6.6)), False), 1.8],
                                                ['f', poly([(7, 6.4), (17, 6.4), (17, 8), (7, 8)]) + poly([(7, 19.6), (17, 19.6), (17, 21.4), (7, 21.4)])],
                                                ['f', poly([(7.8, 8), (16.2, 8), (17.4, 13.8), (16.2, 19.6), (7.8, 19.6), (6.6, 13.8)]) + poly([(x, y - 1.2) for x, y in flame])]]}
    # trừ tà: lá bùa giấy dán dọc, khoét nét ấn
    I['wtype.tru_ta'] = {'c': '#ffd27a', 'p': [['f', poly([(6.6, 1.5), (17.4, 1.5), (17.4, 22.5), (12, 19.6), (6.6, 22.5)])
                                                    + poly([(9.6, 4.4), (14.4, 4.4), (14.4, 5.9), (9.6, 5.9)]) + poly([(8.8, 8), (15.2, 8), (15.2, 9.5), (8.8, 9.5)])
                                                    + poly([(11.25, 9.5), (12.75, 9.5), (12.75, 16.4), (11.25, 16.4)]) + poly([(8.8, 12.2), (11.25, 12.2), (11.25, 13.6), (8.8, 13.6)]) + poly([(12.75, 12.2), (15.2, 12.2), (15.2, 13.6), (12.75, 13.6)])]]}
    I['wtype.set'] = {'c': '#ffe07a', 'p': [['f', poly([(14.2, .8), (5, 13.6), (11, 13.6), (8.6, 23.2), (19.2, 9.4), (13, 9.4), (16.8, .8)])]]}
    claws = [taper(quad((x, 2.6), (x + 5.2, 10), (x + 1.6, 21.6)), .6, 2.8) for x in (3.4, 9, 14.6)]
    I['wtype.vuot'] = {'c': '#ff8f74', 'p': [['f', ''.join(poly(c) for c in claws)]]}
    ghost = quad((4.6, 21.5), (3.6, 13), (4.8, 9.6)) + ellipse(12, 10, 7.2, 8, 18, math.pi, 2 * math.pi)[1:] + quad((19.2, 9.6), (20.4, 13), (19.4, 21.5)) + [(17, 19.4), (14.4, 21.8), (12, 19.4), (9.6, 21.8), (7, 19.4)]
    I['wtype.am_khi'] = {'c': '#a6f0c8', 'p': [['f', poly(ghost) + poly(ellipse(9.4, 10.4, 1.3, 2, 12)[:-1]) + poly(ellipse(14.6, 10.4, 1.3, 2, 12)[:-1])]]}
    flute = [(10.6, .8), (13.4, .8), (13.4, 23.2), (10.6, 23.2)]
    holes = [circle(12, y, .75, 10) for y in (5, 8.4, 11.8, 15.2)]
    I['wtype.nhac_khi'] = {'c': '#d7e6a0', 'p': [['f', poly(rot(flute, 45)) + ''.join(poly(rot(h, 45)) for h in holes) + poly(rot([(10.6, 18.6), (13.4, 18.6), (13.4, 19.6), (10.6, 19.6)], 45))]]}
    # ----- Bàn cờ: rương / làng / đèn lồng (GDD 9: số rương/làng giữ được = số đèn lồng trận cuối) -----
    I['map.chest'] = {'c': '#e8b04a', 'p': [['f', 'M3 10.2a4.2 4.2 0 0 1 4.2-4.2h9.6a4.2 4.2 0 0 1 4.2 4.2v.6H3z'],
                                            ['f', poly([(3, 12.4), (21, 12.4), (21, 20.6), (3, 20.6)]) + poly([(10.4, 12.4), (13.6, 12.4), (13.6, 15.4), (12.6, 15.4), (12.6, 17), (11.4, 17), (11.4, 15.4), (10.4, 15.4)])]]}
    I['map.village'] = {'c': '#c9a46a', 'p': [['f', poly([(.8, 12.4), (12, 2.4), (23.2, 12.4), (19.4, 12.4), (12, 6.4), (4.6, 12.4)])],
                                              ['f', poly([(4.4, 11.6), (12, 5.4), (19.6, 11.6), (19.6, 21.6), (4.4, 21.6)]) + poly([(10.4, 15), (13.6, 15), (13.6, 21.6), (10.4, 21.6)])]]}
    I['map.lantern'] = {'c': '#ffb347', 'p': [['f', poly(star(13.6, 10.4, 8.6, 3.9))], ['s', 'M7.4 15.4L2.4 22.2', 1.8],
                                              ['s', 'M13.6 18.4v3.4', 1.4]]}
    I['camp.talk'] = {'c': '#f6d392', 'p': [['s', 'M4 5H20V16H11L6 21V16H4ZM8 9H16M8 12H13', 1.8]]}
    I['camp.bag'] = {'c': '#dfb678', 'p': [['s', 'M8 9V6Q8 3 12 3Q16 3 16 6V9M6 8H18L21 20H3ZM8 14H16V18H8Z', 1.8]]}
    I['camp.team'] = {'c': '#8ec9bc', 'p': [['s', 'M4 20V18Q4 13 9 13Q14 13 14 18V20ZM16 13Q20 14 20 18V20H16M9 5a3 3 0 1 1 0 6a3 3 0 0 1 0-6M16 6a2.5 2.5 0 0 1 0 5', 1.8]]}
    I['camp.book'] = {'c': '#eac595', 'p': [['s', 'M12 6Q8 3 3 5V19Q8 17 12 20Q16 17 21 19V5Q16 3 12 6V20M6 9L9 9.6M6 13L9 13.6M15 9.6L18 9M15 13.6L18 13', 1.8]]}
    I['camp.shop'] = {'c': '#f2ab78', 'p': [['s', 'M4 10L6 4H18L20 10M4 10Q6 15 9 10Q12 15 15 10Q18 15 20 10M6 13V20H18V13M10 20V16H14V20', 1.8]]}
    I['camp.road'] = {'c': '#dbc799', 'p': [['s', 'M4 19Q18 21 16 14L11 10Q8 6 19 5M15 2L20 5L17 10', 1.8]]}
    I['camp.coin'] = {'c': '#f3c361', 'p': [['s', 'M12 3a9 9 0 1 1 0 18a9 9 0 0 1 0-18ZM9 9H15V15H9Z', 1.8]]}
    I['camp.potion'] = {'c': '#a4dfb1', 'p': [['s', 'M9 3H15V7L19 13V19Q19 21 17 21H7Q5 21 5 19V13L9 7ZM7 14H17M12 15V19M10 17H14', 1.8]]}
    I['camp.torch'] = {'c': '#ffc076', 'p': [['s', 'M8 13Q4 9 9 4Q9 8 12 8Q15 5 14 2Q21 8 16 13ZM9 14L11 22H13L15 14', 1.8]]}
    I['camp.herb'] = {'c': '#a7d4a1', 'p': [['s', 'M5 19Q10 18 18 6M9 15Q3 14 5 8Q10 8 11 13M13 12Q12 5 20 4Q21 10 13 12', 1.8]]}
    return I


def kenney(name):
    """Glyph font (em 1024, ascent 960, y hướng lên) → lưới 24, y hướng xuống. Chỉ đổi toạ độ (M L H V C S Q T Z)."""
    svg = open(os.path.join(ROOT, 'vendor', 'kenney-icons', name + '.svg'), encoding='utf-8').read()
    d = re.search(r' d="([^"]+)"', svg).group(1)
    k = 24 / 1024.0
    toks = re.findall(r'[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?', d)
    out, i, cmd = [], 0, None
    ARGS = {'m': 2, 'l': 2, 'h': 1, 'v': 1, 'c': 6, 's': 4, 'q': 4, 't': 2, 'z': 0}
    while i < len(toks):
        t = toks[i]
        if t.isalpha():
            cmd = t; i += 1; out.append(cmd)
            if cmd in 'zZ': continue
        n = ARGS[cmd.lower()]; vals = [float(v) for v in toks[i:i + n]]; i += n
        rel = cmd.islower(); res = []
        if cmd.lower() == 'h': res = [vals[0] * k]
        elif cmd.lower() == 'v': res = [-vals[0] * k if rel else (960 - vals[0]) * k]
        else:
            for j in range(0, n, 2):
                x, y = vals[j], vals[j + 1]
                res += [x * k, -y * k] if rel else [x * k, (960 - y) * k]
        out.append(' '.join(f(v) for v in res) + ' ')
    return re.sub(r' ([A-Za-z])', r'\1', ''.join(out)).strip()


def main():
    I = icons()
    I.update(skill_icons())
    I['buff.def'] = {'c': '#c8b48a', 'p': [['f', 'M12 2L20.5 4.6L20.5 10.4L20.3 12.5L19.8 14.4L19.1 16.1L18.1 17.6L16.9 19L15.5 20.1L13.9 21.2L12 22L10.1 21.2L8.5 20.1L7.1 19L5.9 17.6L4.9 16.1L4.2 14.4L3.7 12.5L3.5 10.4L3.5 4.6ZM10.6 15.5L13.4 15.5L13.4 10.5L16.2 10.5L12 5.5L7.8 10.5L10.6 10.5Z']]}
    I['wtype.dat'] = {'c': '#c8a878', 'p': [['f', 'M3 20L5.5 13L9 10.5L12.5 11.5L15 8L19 9.5L21 14L20 20ZM8 4L10.5 3L12 5.5L10 7.5L7.5 6.5Z']]}
    for key, name in (('nut.het_luot', 'step-forward'), ('nut.luu_tam', 'save'), ('nut.tua', 'forward'), ('nut.cai_dat', 'cog')):
        I[key] = {'src': 'kenney', 'p': [['f', kenney(name)]]}
    for v in I.values(): v.setdefault('src', 'tu_ve')
    doc = {
        '_doc': 'Icon HUD (tuần 7 mục 6). Sinh bằng tools/icons_draw.py — sửa ở đó rồi chạy lại. Lưới 24×24. Nét: ["f", d] tô kín (evenodd trong nét) · ["s", d, bề dày] vẽ nét. c = màu gợi ý khi tô màu riêng. src = khóa trong sources.',
        'grid': 24,
        'sources': {
            'tu_ve': {'name': 'Vân Đăng (tự vẽ bằng code)', 'license': 'Theo giấy phép của dự án (LICENSE)', 'file': 'LICENSE'},
            'kenney': {'name': 'Kenney Icon Font 0.2.0 — Kenney.nl, SamBrishes', 'license': 'CC0 1.0', 'file': 'vendor/LICENSE-kenney-icons.txt',
                       'url': 'https://github.com/nicodinh/kenney-icon-font', 'raw': 'vendor/kenney-icons/'},
        },
        'icons': {k: I[k] for k in sorted(I)},
    }
    path = os.path.join(ROOT, 'data', 'icons.json')
    with open(path, 'w', encoding='utf-8') as fh:
        json.dump(doc, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    print('%d icon -> %s (%d byte)' % (len(I), path, os.path.getsize(path)))


if __name__ == '__main__':
    main()
