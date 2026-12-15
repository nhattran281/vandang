#!/usr/bin/env python3
import glob
import html as htmllib
import json
import os
import struct
import sys
import urllib.parse
import base64
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def three_classic():
    src = open(os.path.join(ROOT, 'vendor', 'three.module.min.js'), encoding='utf-8').read()
    i = src.rfind('export{')
    j = src.rfind('}')
    body, names = src[:i], src[i + 7:j]
    pairs = []
    for item in names.split(','):
        item = item.strip()
        if not item:
            continue
        if ' as ' in item:
            local, public = item.split(' as ')
            pairs.append('%s:%s' % (public.strip(), local.strip()))
        else:
            pairs.append('%s:%s' % (item, item))
    out = 'var THREE=(function(){' + body + '\nreturn {' + ','.join(pairs) + '};})();'
    assert '</script' not in out
    return out


def gsap():
    """GSAP lõi (vendor/gsap.min.js) chèn nguyên văn, giữ dòng bản quyền /*! ... */ ở đầu (giấy phép: vendor/LICENSE-gsap.txt).
    Bản UMD gắn window.gsap; phần hoạt ảnh (src/54-anim.js) dùng biến toàn cục gsap."""
    src = open(os.path.join(ROOT, 'vendor', 'gsap.min.js'), encoding='utf-8').read()
    assert src.startswith('/*!') and 'GreenSock' in src[:400], 'thiếu dòng bản quyền GSAP'
    assert '</script' not in src
    return src


def data():
    """Gom data/*.json và data/maps/*.json thành một hằng DATA nhúng vào bản build."""
    d = {'maps': {}}
    for path in sorted(glob.glob(os.path.join(ROOT, 'data', '*.json'))):
        d[os.path.splitext(os.path.basename(path))[0]] = json.load(open(path, encoding='utf-8'))
    for path in sorted(glob.glob(os.path.join(ROOT, 'data', 'maps', '*.json'))):
        m = json.load(open(path, encoding='utf-8'))
        d['maps'][m['id']] = m
    # Chuỗi chữ đa ngôn ngữ (GDD 12.1): data/i18n/<lang>.json -> DATA.i18n[lang]; bỏ khóa ghi chú '_...'.
    d['i18n'] = {}
    for path in sorted(glob.glob(os.path.join(ROOT, 'data', 'i18n', '*.json'))):
        dic = json.load(open(path, encoding='utf-8'))
        d['i18n'][os.path.splitext(os.path.basename(path))[0]] = {k: v for k, v in dic.items() if not k.startswith('_')}
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    assert '</script' not in out
    return 'const DATA = ' + out + ';'


def boot_text():
    """Chữ màn tải (trước khi mã game chạy) và thẻ meta lấy từ data/i18n; chọn theo ngôn ngữ đã lưu bằng một đoạn script nhỏ."""
    out = {}
    for path in sorted(glob.glob(os.path.join(ROOT, 'data', 'i18n', '*.json'))):
        dic = json.load(open(path, encoding='utf-8'))
        out[os.path.splitext(os.path.basename(path))[0]] = {k: dic[k] for k in ('game.title', 'boot.loading', 'boot.description', 'boot.fail') if k in dic}
    s = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    assert '</script' not in s
    return s


# ---- Cài lên Màn hình chính (C2, 09/12): icon PNG dựng bằng code + manifest nhúng bằng data URL → vẫn là một file index.html ----
# Hình ngọn lửa đèn giống favicon trong shell.html (lưới 16×16, tự vẽ): ngoài cam, lõi vàng, nền #090b11.
_FLAME = [[(7, 2), (9, 2), (9, 4), (10, 4), (10, 6), (11, 6), (11, 8), (12, 8), (12, 11), (11, 11), (11, 13), (9, 13), (9, 14),
           (7, 14), (7, 13), (5, 13), (5, 11), (4, 11), (4, 8), (5, 8), (5, 6), (6, 6), (6, 4), (7, 4)],
          [(7, 7), (9, 7), (9, 9), (10, 9), (10, 11), (9, 11), (9, 12), (7, 12), (7, 11), (6, 11), (6, 9), (7, 9)]]
_COLORS = [(0xff, 0x8a, 0x3c), (0xff, 0xe2, 0xa0)]
_BG = (0x09, 0x0b, 0x11)


def _inside(poly, x, y):
    """Đa giác trực giao trên lưới: đếm số cạnh dọc nằm bên phải điểm (x, y) cắt tia ngang."""
    n, c = len(poly), False
    for i in range(n):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % n]
        if x1 == x2 and x1 > x and min(y1, y2) <= y < max(y1, y2):
            c = not c
    return c


def icon_png(n, ss=3):
    """PNG RGB n×n (làm mượt bằng lấy mẫu ss×ss mỗi điểm ảnh). Tất định: cùng đầu vào → cùng byte."""
    # Cạnh lửa trùng lưới 16×16, nên mọi điểm trong cùng ô có cùng màu.
    def color(x, y):
        col = _BG
        for poly, cc in zip(_FLAME, _COLORS):
            if _inside(poly, x, y):
                col = cc
        return col

    grid = [[color(x, y) for x in range(16)] for y in range(16)]
    samples = [tuple(int((p + (s + .5) / ss) / n * 16) for s in range(ss)) for p in range(n)]
    # Các hàng có cùng mẫu theo trục y dùng lại nguyên hàng đã khử răng cưa.
    cache = {}
    rows = []
    for ys in samples:
        if ys not in cache:
            pixels = {}
            for xs in set(samples):
                colors = [grid[y][x] for y in ys for x in xs]
                pixels[xs] = bytes(sum(channel) // (ss * ss) for channel in zip(*colors))
            cache[ys] = bytes([0]) + b''.join(pixels[xs] for xs in samples)
        rows.append(cache[ys])
    def chunk(t, d):
        b = t + d
        return struct.pack('>I', len(d)) + b + struct.pack('>I', zlib.crc32(b) & 0xffffffff)
    raw = b''.join(rows)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')


def png_url(n):
    return 'data:image/png;base64,' + base64.b64encode(icon_png(n)).decode('ascii')


def pwa_head(en):
    """Thẻ <link> apple-touch-icon + manifest (display standalone, ngang, màu như meta theme-color). Manifest là data URL nên không cần file kèm;
    không ghi start_url (mặc định = địa chỉ trang đang mở, vì data URL không phân giải được đường dẫn tương đối)."""
    mf = {'name': en['game.title'], 'short_name': en.get('game.short', en['game.title']), 'description': en['boot.description'],
          'display': 'standalone', 'orientation': 'landscape', 'theme_color': '#020308', 'background_color': '#020308',
          'icons': [{'src': png_url(192), 'sizes': '192x192', 'type': 'image/png'}, {'src': png_url(512), 'sizes': '512x512', 'type': 'image/png'}]}
    url = 'data:application/manifest+json,' + urllib.parse.quote(json.dumps(mf, ensure_ascii=False, separators=(',', ':')), safe='')
    return '<link rel="apple-touch-icon" sizes="180x180" href="%s">\n<link rel="manifest" href="%s">' % (png_url(180), url)


def game():
    parts = [data()]
    for path in sorted(glob.glob(os.path.join(ROOT, 'src', '*.js'))):
        parts.append(open(path, encoding='utf-8').read())
    code = "(function(){\n'use strict';\n" + '\n'.join(parts) + '\n})();'
    assert '</script' not in code
    return code


def main():
    shell = open(os.path.join(ROOT, 'src', 'shell.html'), encoding='utf-8').read()
    # <title> / <meta description> tĩnh lấy bản en (thị trường quốc tế ưu tiên); khi chạy setLang vẫn đổi document.title theo ngôn ngữ
    en = json.load(open(os.path.join(ROOT, 'data', 'i18n', 'en.json'), encoding='utf-8'))
    esc = lambda t: htmllib.escape(t, quote=True)
    shell = shell.replace('__TITLE__', esc(en['game.title'])).replace('__DESC__', esc(en['boot.description'])).replace('/*__BOOT__*/', boot_text()).replace('<!--__PWA__-->', pwa_head(en))
    html = shell.replace('/*__THREE__*/', three_classic()).replace('/*__GSAP__*/', gsap()).replace('/*__GAME__*/', game())
    outs = [os.path.join(ROOT, 'index.html')] + sys.argv[1:]
    for out in outs:
        with open(out, 'w', encoding='utf-8') as f:
            f.write(html)
    print('built %d bytes -> %s' % (len(html), ', '.join(outs)))


if __name__ == '__main__':
    main()
