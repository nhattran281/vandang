
const COL0 = Object.assign({}, COL);
// T13-11 (GD-04): màu điểm nhấn lấy từ tranh dân gian Đông Hồ — chỉ làm điểm nhấn trong LUT (20-post: bakeLut), nền vẫn tối theo GDD 9.1.
// Giá trị là màu hiển thị (sRGB 0–1). Bảng mã màu + chỗ dùng: DESIGN.md mục "Bảng màu tranh dân gian (GD-04)".
const FOLK = { dieu: [.945, .922, .847], son: [.78, .25, .18], cham: [.12, .23, .37], hoe: [.88, .69, .23] };   // trắng điệp · đỏ son · chàm · vàng hòe
// LUT theo biome: sh / hi = tông vào bóng tối / vùng sáng [r, g, b]; con = tương phản (S-curve); vib = vibrance; acc = [[màu FOLK, độ mạnh], ...] tối đa 3.
const lutP = (sh, hi, con, vib, acc) => { const o = [...sh, ...hi, con, vib]; for (let i = 0; i < 3; i++) { const a = acc && acc[i]; o.push(...(a ? [...a[0], a[1]] : [0, 0, 0, 0])); } return o; };
const LUT0 = lutP([0, 0, 0], [0, 0, 0], 0, 0, null);
const lutOf = b => (b.lut || LUT0).slice();
const BIOMES = [
  {
    key: 'ashen', name: 'Ashen Pass', col: {},
    strata: [0x8f8474, 0x3c3f4c, 0x66564a, 0x767a86, 0x70503f, 0x4c4f5c, 0x9a8e7c, 0x55483e],
    hemi: [0x6d83bd, 0x1c1f2a, 1.15], moon: [0xa9c0f6, 1.55], fill: [0x4a5f96, .3], moonPos: [14, 44, -34],
    clear: [.0035, .005, .011], mistAmb: [.05, .08, .14], mist: [-.3, .42, .75, .1], sky: [.012, .022, .045], lift: [.010, .016, .030], sat: .92, expo: 1, sprAmb: [.05, .065, .1],
    cover: [0, .55, .3, .5], coverCol: [1, 1, 1], coverP: [.7, .6, 0, 0],
    wat: [0, 1, 1, 0], watA: [.012, .02, .03], watB: [.3, .4, .5], fall: [0, 1, 1, 0], fallA: [.022, .034, .054], fallB: [.2, .27, .38], spray: 'water',
    relief: [1.7, .5, 1, 0], puddles: 11, ponds: 1, sway: 1, wind: 1,
    wx: { n: [.05, 0], velA: [.35, -.12, .18], swayA: [.5, .5], sizeA: [.03, .055], colA: [.75, .8, .95, 1], alA: [.5, 0, 0], yA: [-1, 9], velB: [0, 0, 0], swayB: [0, 0], sizeB: [.05, .05], colB: [1, 1, 1, 1], alB: [0, 0, 0], yB: [0, 1], amb: [.1, .14, .22] },
    mobs: { ghoul: 1.6, wraith: 1.6, necro: 1.5 }, early: { wraith: 3, necro: 5 }, boss: ['giant', 'ogre'], tints: { wisp: [.75, .6, 1.3] }, wispHex: 0xb090ff,
    trees: [['tree', 13, 2.6, 4.6]], stumps: 6, rocks: 70, tufts: 320, webs: 4,
  },
  {
    key: 'frost', name: 'Frostfall',
    col: { stone: 0x6f7b90, stoneD: 0x454e60, stoneL: 0x9aa7b8, earth: 0x4b4a50, earthD: 0x2f3038, grass: 0x5a6068, grassD: 0x40454e, moss: 0x55606a, road: 0x7a808c, roadD: 0x555a66, mud: 0x3a3e48, bark: 0x2e2a2a, tuftA: 0x6f7a80, tuftB: 0xa9b4bc, leaf: 0x1d382f, leafL: 0x2c4f42 },
    strata: [0x7d8aa0, 0x3a4254, 0x5d6678, 0x9fb4c8, 0x4b5468, 0x6a7890, 0xb8cadb, 0x475062],
    hemi: [0x86a8e0, 0x323c50, 1.1], moon: [0xc6dcff, 1.38], fill: [0x5f7fb4, .28], moonPos: [16, 42, -34],
    clear: [.0045, .0075, .015], mistAmb: [.1, .14, .21], mist: [-.3, .5, .7, .12], sky: [.03, .05, .085], lift: [.012, .02, .036], sat: .9, expo: .86, sprAmb: [.1, .125, .17],
    cover: [1, .5, .34, .8], coverCol: [.5, .56, .66], coverP: [.74, .85, .32, 0],
    wat: [1, 0, .3, .35], watA: [.03, .075, .12], watB: [.4, .48, .58], fall: [1, 0, .96, 0], fallA: [.1, .17, .27], fallB: [.46, .58, .72], spray: 'none',
    relief: [1.5, .4, 1.15, 0], puddles: 8, ponds: 2, sway: .8, wind: 1.25, beacon: .8,
    wx: { n: [.68, .16], velA: [.55, -1.5, .3], swayA: [.28, 1.1], sizeA: [.055, .1], colA: [1, 1.05, 1.15, 1], alA: [.95, 0, .12], yA: [-3, 15], velB: [2.6, -1.1, 1.3], swayB: [.5, 1.6], sizeB: [.035, .06], colB: [.95, 1, 1.1, 1], alB: [.6, 0, .5], yB: [-2, 9], amb: [.4, .48, .62] },
    mobs: { wolf: 2.4, golem: 1.8, wraith: 1.3, toad: 0, wisp: .5, slime: .6 }, early: { wolf: 2, golem: 6 }, boss: ['jotun'], tints: { wolf: [1.9, 2.0, 2.2], golem: [.8, 1.05, 1.5], wisp: [.5, .9, 1.5], gargoyle: [.9, 1.1, 1.4], toad: [.8, 1.1, 1.4], brute: [1.3, 1.25, 3.0] }, wispHex: 0x80c0ff,
    trees: [['pine', 17, 2.8, 5.4], ['tree', 4, 2.6, 4.2]], stumps: 4, rocks: 52, tufts: 110, webs: 0,
  },
  {
    key: 'fen', name: 'Mirefen',
    col: { stone: 0x5c6858, stoneD: 0x384234, stoneL: 0x84907a, earth: 0x3b3a28, earthD: 0x24261a, grass: 0x40582c, grassD: 0x2c3e22, moss: 0x4c682e, road: 0x6c6a56, roadD: 0x48483a, mud: 0x2a281c, bark: 0x2c2820, tuftA: 0x486a30, tuftB: 0x7a8a40, leaf: 0x2a4626, leafL: 0x4c6c34 },
    strata: [0x5a5a40, 0x2c3226, 0x4a4030, 0x66705a, 0x3a3020, 0x44503a, 0x777a5c, 0x33382a],
    hemi: [0x4f9482, 0x1a2218, 1.05], moon: [0xa6e6c4, 1.3], fill: [0x2f6f66, .3], moonPos: [10, 46, -32],
    clear: [.003, .007, .006], mistAmb: [.035, .1, .075], mist: [-.1, .62, 1.1, .12], sky: [.018, .05, .036], lift: [.008, .02, .016], sat: .94, expo: 1.02, sprAmb: [.04, .08, .065],
    cover: [.85, .8, 1.1, .55], coverCol: [.075, .125, .05], coverP: [.92, .3, .4, 0],
    wat: [3, .3, .55, 0], watA: [.012, .026, .012], watB: [.1, .2, .045], fall: [0, .8, .9, 0], fallA: [.016, .034, .018], fallB: [.17, .27, .18], spray: 'water',
    relief: [1.0, .3, .7, 0], puddles: 15, ponds: 4, sway: .6, wind: .7,
    wx: { n: [.045, .09], velA: [.12, .02, .08], swayA: [1.3, .45], sizeA: [.05, .085], colA: [1.3, 1.9, .4, 0], alA: [1, 1.3, 0], yA: [.3, 3.4], velB: [.2, -.07, .12], swayB: [.6, .4], sizeB: [.03, .05], colB: [.7, .95, .7, 1], alB: [.5, 0, 0], yB: [-1, 7], amb: [.09, .2, .15] },
    mobs: { toad: 3.5, wisp: 2.4, spider: 2, brood: 2, slime: 1.6, mummy: 0, bomber: .5 }, early: { toad: 2, wisp: 3, brood: 6 }, boss: ['queen'], tints: { golem: [.75, 1.0, .6], wisp: [.5, 1.4, .7], wolf: [.7, .75, .6], gargoyle: [.8, 1, .8] }, wispHex: 0x70ffa0,
    trees: [['willow', 9, 3.0, 4.6], ['tree', 5, 2.6, 4.4]], stumps: 8, rocks: 42, tufts: 420, webs: 3,
  },
  {
    key: 'ember', name: 'Emberscar',
    col: { stone: 0x403c42, stoneD: 0x242228, stoneL: 0x5e5a62, earth: 0x2e2728, earthD: 0x1c1819, grass: 0x3a2f2c, grassD: 0x261e1c, moss: 0x3a3230, road: 0x5e5652, roadD: 0x3c3634, mud: 0x1e1716, bark: 0x15110f, tuftA: 0x3a2c24, tuftB: 0x6a4a30 },
    strata: [0x3a363c, 0x1c1a20, 0x5a2a22, 0x2a262c, 0x6e3a24, 0x242026, 0x4a4650, 0x301a18],
    hemi: [0x5c5470, 0x2c140e, 1.18], moon: [0xc0b0d0, 1.32], fill: [0xd04a20, .2], moonPos: [18, 40, -32],
    clear: [.008, .004, .006], mistAmb: [.09, .05, .05], mist: [-.3, .5, .9, .1], sky: [.02, .006, .002], lift: [.02, .011, .012], sat: .96, expo: 1, sprAmb: [.09, .05, .04],
    cover: [.8, .74, 1.0, .6], coverCol: [.1, .092, .1], coverP: [.97, .4, .4, 0],
    wat: [2, 1, 1.5, .5], watA: [.22, .02, 0], watB: [.03, .026, .03], fall: [2, .45, 1.2, 0], fallA: [2.1, .56, .07], fallB: [.2, .02, .008], spray: 'lava',
    relief: [1.9, .7, 1.1, 0], puddles: 0, ponds: 2, sway: .7, wind: .9, bankGlow: 1, vein: 1,
    wx: { n: [.26, .12], velA: [.3, -.42, .16], swayA: [.5, .7], sizeA: [.035, .07], colA: [.3, .28, .3, 1], alA: [.85, 0, 0], yA: [-3, 14], velB: [.2, .85, .12], swayB: [.7, .9], sizeB: [.03, .05], colB: [2.6, .9, .14, 0], alB: [1, 2.2, .3], yB: [-2, 10], amb: [.5, .3, .26] },
    mobs: { bomber: 2.4, gargoyle: 2, golem: 1.8, toad: 0, slime: .5, wisp: 1.4 }, early: { bomber: 2, gargoyle: 4, golem: 6 }, boss: ['colossus'], tints: { golem: [1.5, .5, .26], wolf: [.75, .45, .4], wisp: [1.5, .6, .2], gargoyle: [1.2, .7, .6], toad: [1.2, .7, .5] }, wispHex: 0xff8030,
    trees: [['charred', 11, 2.6, 4.4]], stumps: 4, rocks: 80, tufts: 40, webs: 0,
  },
  {
    key: 'dunes', name: 'Duskmesa',
    col: { stone: 0xb08e6c, stoneD: 0x7a5c48, stoneL: 0xd4b48c, earth: 0xa88c66, earthD: 0x7c6448, grass: 0xbca27a, grassD: 0x927856, moss: 0x7a7444, road: 0xa89478, roadD: 0x786652, mud: 0x64503a, bark: 0x4c3a28, tuftA: 0x8a8048, tuftB: 0xc0a860, leaf: 0x38582e, leafL: 0x66863e },
    strata: [0xb8845c, 0x8e5a40, 0xd6b080, 0x744a38, 0xc89866, 0x9c6a4c, 0xe4cca0, 0x805640],
    hemi: [0x6a6fc0, 0x3c3040, 1.1], moon: [0xd6c8ff, 1.5], fill: [0x2f8f9a, .34], moonPos: [26, 24, -36],
    clear: [.006, .005, .014], mistAmb: [.07, .07, .13], mist: [-.3, .4, .5, .1], sky: [.03, .03, .06], lift: [.014, .012, .03], sat: .95, expo: .9, sprAmb: [.08, .075, .11],
    cover: [.9, .76, .9, .6], coverCol: [.42, .33, .22], coverP: [.95, .5, .25, .05],
    wat: [0, 1, 1, 0], watA: [.008, .04, .045], watB: [.3, .4, .4], fall: [0, 1, 1, 0], fallA: [.02, .06, .07], fallB: [.24, .36, .38], spray: 'water',
    relief: [1.4, .25, .8, .55], puddles: 0, ponds: 2, sway: 1.3, wind: 1.2, beacon: .62,
    wx: { n: [.1, .22], velA: [.5, -.05, .25], swayA: [.6, .5], sizeA: [.03, .05], colA: [.95, .78, .6, 1], alA: [.5, 0, 0], yA: [-1, 8], velB: [4.2, -.1, 1.9], swayB: [.25, 1.2], sizeB: [.025, .045], colB: [.9, .72, .55, 1], alB: [.42, 0, .9], yB: [-.5, 4.5], amb: [.3, .22, .3] },
    mobs: { mummy: 3, scarab: 2.4, spider: .6, bomber: 1.3, ghoul: 1.3, toad: 0, slime: .4 }, early: { mummy: 4, scarab: 2 }, boss: ['king'], tints: { golem: [1.5, 1.1, .72], wolf: [1.5, 1.2, .8], wisp: [1.4, 1.0, .4], gargoyle: [1.5, 1.2, .9], toad: [1.3, 1.1, .7] }, wispHex: 0xffc060,
    trees: [['palm', 9, 3.0, 4.6], ['tree', 2, 2.4, 3.4]], stumps: 2, rocks: 44, tufts: 150, webs: 0,
  },
  // ===== Bảng màu riêng của Vân Đăng (tuần 7 mục 3, GDD 6, 9.1): ban ngày, "u ám nhưng ấm" — nắng dịu, không chói, bóng ấm.
  // moon = mặt trời (đèn hướng có bóng), beacon 0 = không có quầng lửa cam giữa map. mobs/early/boss/tints giữ cho đủ khóa Cinderwatch.
  {
    key: 'lang_chai', name: 'Fishing Village (day)',   // Ch.1: nắng ấm, biển xanh, đất cát pha cỏ (không còn tông sa mạc)
    lut: lutP([0, 0, .012], [.04, .026, -.01], .14, .12, [[FOLK.hoe, .35], [FOLK.son, .2]]),
    col: { stone: 0x9a968a, stoneD: 0x6a675e, stoneL: 0xbcb6a6, earth: 0x8c7654, earthD: 0x64543c, grass: 0x74844a, grassD: 0x56683a, moss: 0x5e743a, road: 0xa8987a, roadD: 0x88785c, mud: 0x5c4c38, bark: 0x5e4c38, tuftA: 0x7a9040, tuftB: 0xb4a464, leaf: 0x3f7434, leafL: 0x6a9a40, thatch: 0xa48a52 },
    strata: [0x8c7654, 0x6c5a42, 0xa48c66, 0x5e4e3a, 0x947c58, 0x74624a, 0xb09a74, 0x605040],
    hemi: [0x8aa8cc, 0x5a4a36, 1.15], moon: [0xffd6a0, 2.5], fill: [0x5f90b8, .3], moonPos: [24, 40, 20],
    clear: [.05, .045, .042], mistAmb: [.42, .42, .42], mist: [-.3, .35, .22, .9], sky: [.05, .13, .2], lift: [.026, .018, .01], sat: .93, expo: .92, sprAmb: [.42, .4, .36],
    cover: [0, .55, .3, .5], coverCol: [1, 1, 1], coverP: [.7, .6, 0, 0],
    wat: [0, .7, 1.1, 0], watA: [.012, .06, .1], watB: [.3, .45, .5],
    depth: { shal: [.1, .32, .3], foam: [.8, .84, .82], k: [1, 1, .6, .4] },   // nước theo độ sâu (tuần 7 mục 5, 58-anhsang): biển nông xanh ngọc, sâu xanh thẫm
    fall: [0, 1, 1, 0], fallA: [.02, .06, .08], fallB: [.24, .36, .4], spray: 'water',
    relief: [1.4, .25, .8, .4], puddles: 0, ponds: 1, sway: 1.1, wind: 1.1, beacon: 0,
    wx: { n: [.03, 0], velA: [.35, -.04, .2], swayA: [.6, .5], sizeA: [.02, .035], colA: [1, .95, .85, 1], alA: [.35, 0, 0], yA: [-1, 7], velB: [0, 0, 0], swayB: [0, 0], sizeB: [.03, .03], colB: [1, 1, 1, 1], alB: [0, 0, 0], yB: [0, 1], amb: [.5, .48, .44] },
    mobs: {}, early: {}, boss: [], tints: {}, wispHex: 0xffd080,
    trees: [], stumps: 0, rocks: 0, tufts: 0, webs: 0,
  },
  {
    key: 'ben_do', name: 'Ferry Landing (misty dawn)',   // Ch.2: bình minh, nắng xiên hồng, sương trắng là là mặt sông
    lut: lutP([-.004, 0, .028], [.05, .028, -.012], .3, .22, [[FOLK.hoe, .45], [FOLK.son, .35], [FOLK.dieu, .3]]),   // Ch.2: bóng chàm lạnh, nắng sớm hồng vàng → hết xám bệt
    col: { stone: 0x7c8078, stoneD: 0x585c54, stoneL: 0xa0a298, earth: 0x6c5c46, earthD: 0x4a3e30, grass: 0x667f48, grassD: 0x4c6438, moss: 0x55703a, road: 0x9a8c70, roadD: 0x6e624e, mud: 0x463a2c, bark: 0x4a3e30, tuftA: 0x6a8442, tuftB: 0x9a9a62, leaf: 0x3a6232, leafL: 0x5e8a3e, thatch: 0x8c7a52 },
    strata: [0x6c5c46, 0x52463a, 0x84745a, 0x4a3e32, 0x7a6a50, 0x5e5040, 0x948468, 0x4e4236],
    hemi: [0xb0bcd4, 0x4c5040, 1.15], moon: [0xffc49a, 2.0], fill: [0x8898bc, .32], moonPos: [34, 20, -6],
    clear: [.07, .07, .078], mistAmb: [.58, .58, .6], mist: [-.25, .55, .5, .7], sky: [.14, .17, .2], lift: [.024, .024, .03], sat: .86, expo: .96, sprAmb: [.38, .38, .4],
    cover: [0, .55, .3, .5], coverCol: [1, 1, 1], coverP: [.7, .6, 0, 0],
    wat: [0, .5, .9, 0], watA: [.02, .045, .045], watB: [.16, .22, .2],
    depth: { shal: [.15, .25, .19], foam: [.76, .78, .74], k: [1, .9, .45, .5] },   // sông: bãi nông xanh rêu sáng, lòng sông sâu xám lục
    fall: [0, .8, .9, 0], fallA: [.03, .05, .05], fallB: [.2, .26, .24], spray: 'water',
    relief: [1.0, .3, .7, 0], puddles: 6, ponds: 2, sway: .7, wind: .6, beacon: 0,
    wx: { n: [.04, 0], velA: [.12, .02, .08], swayA: [1.1, .4], sizeA: [.03, .05], colA: [1, 1, 1, 1], alA: [.3, 0, 0], yA: [-.5, 3], velB: [0, 0, 0], swayB: [0, 0], sizeB: [.03, .03], colB: [1, 1, 1, 1], alB: [0, 0, 0], yB: [0, 1], amb: [.5, .5, .52] },
    mobs: {}, early: {}, boss: [], tints: {}, wispHex: 0x80ffc0,
    trees: [], stumps: 0, rocks: 0, tufts: 0, webs: 0,
  },
  {
    key: 'rung_co_thu', name: 'Old-growth Forest (shade)',   // Ch.3: bóng râm xanh mát, nắng lọt tán vàng nhạt, rêu trên đá
    lut: lutP([-.004, .006, .014], [.035, .03, -.008], .16, .12, [[FOLK.hoe, .3]]),
    col: { stone: 0x767c6c, stoneD: 0x50564a, stoneL: 0x989e8a, earth: 0x5a4a34, earthD: 0x3e3426, grass: 0x4e6c36, grassD: 0x3c5a2c, moss: 0x4a6a30, road: 0x8a7a58, roadD: 0x645844, mud: 0x3a3226, bark: 0x4a3c2e, tuftA: 0x547838, tuftB: 0x7a8a48, leaf: 0x2f5a2a, leafL: 0x4f7e34 },
    strata: [0x5a4a34, 0x44392a, 0x6e5e44, 0x3a3226, 0x625238, 0x4c4030, 0x7a6a4e, 0x40362a],
    hemi: [0x86a894, 0x26321f, .9], moon: [0xffeab8, 1.7], fill: [0x5c8c74, .3], moonPos: [-14, 44, 22],
    clear: [.025, .034, .028], mistAmb: [.22, .3, .24], mist: [-.2, .5, .5, .6], sky: [.05, .09, .07], lift: [.01, .02, .014], sat: .86, expo: .92, sprAmb: [.24, .3, .24],
    cover: [.55, .62, .8, .5], coverCol: [.12, .2, .07], coverP: [.92, .3, .4, 0],
    wat: [0, .5, .9, 0], watA: [.012, .03, .02], watB: [.12, .2, .14], fall: [0, .8, .9, 0], fallA: [.016, .034, .018], fallB: [.17, .27, .18], spray: 'water',
    relief: [1.5, .45, 1, 0], puddles: 4, ponds: 1, sway: .5, wind: .5, beacon: 0,
    wx: { n: [.035, 0], velA: [.06, .03, .04], swayA: [1.2, .5], sizeA: [.02, .035], colA: [1.2, 1.1, .7, 1], alA: [.6, .6, 0], yA: [0, 5], velB: [0, 0, 0], swayB: [0, 0], sizeB: [.03, .03], colB: [1, 1, 1, 1], alB: [0, 0, 0], yB: [0, 1], amb: [.3, .36, .28] },
    mobs: {}, early: {}, boss: [], tints: {}, wispHex: 0x90ffb0,
    trees: [], stumps: 0, rocks: 0, tufts: 0, webs: 0,
  },
  // Tuần 9 mục 1 (GDD 9.1, 3.3): Map D — chợ ma nửa đêm (Ch.4 sương; Ch.7 dùng lại). Đêm trăng lạnh xanh tím, đá phố xám ướt sương,
  // tường vôi vàng đất cũ, mái ngói nâu đỏ; ánh ấm chỉ đến từ đèn lồng giấy đỏ (emissive, 35-board), đuốc và lửa miếu. Hạt bay: tàn vàng mã đỏ cam bay lên chậm.
  {
    key: 'cho_ma', name: 'Ghost Market (midnight)',
    lut: lutP([.004, -.004, .02], [.02, 0, -.01], .14, .1, [[FOLK.son, .45], [FOLK.hoe, .3]]),
    col: { stone: 0x6e6a70, stoneD: 0x48444c, stoneL: 0x8e8890, earth: 0x4a3e38, earthD: 0x342a26, grass: 0x3c4638, grassD: 0x2e3a2c, moss: 0x3a4a34, road: 0x6a6660, roadD: 0x4c4844, mud: 0x2e2824, bark: 0x3a2e26, tuftA: 0x445038, tuftB: 0x6a6a50, leaf: 0x263a26, leafL: 0x385234, thatch: 0x6a5a3e },
    strata: [0x4a3e38, 0x3a302c, 0x5c4e46, 0x302824, 0x544640, 0x40342e, 0x66564c, 0x382e2a],
    hemi: [0x7080b8, 0x2c2432, 1.35], moon: [0xb8c6ff, 1.75], fill: [0x7a5a96, .36], moonPos: [-18, 40, -30],
    clear: [.008, .007, .016], mistAmb: [.11, .09, .15], mist: [-.3, .4, .6, .2], sky: [.02, .018, .036], lift: [.016, .012, .024], sat: .92, expo: 1.22, sprAmb: [.1, .09, .14],
    cover: [0, .55, .3, .5], coverCol: [1, 1, 1], coverP: [.7, .6, 0, 0],
    wat: [0, 1, 1, 0], watA: [.012, .02, .03], watB: [.3, .4, .5], fall: [0, 1, 1, 0], fallA: [.022, .034, .054], fallB: [.2, .27, .38], spray: 'water',
    relief: [1.2, .3, .8, 0], puddles: 6, ponds: 0, sway: .4, wind: .4, beacon: 0,
    wx: { n: [.035, 0], velA: [.04, .22, .03], swayA: [1.4, .6], sizeA: [.02, .035], colA: [1.4, .55, .25, 1], alA: [.55, .4, 0], yA: [-.5, 6], velB: [0, 0, 0], swayB: [0, 0], sizeB: [.03, .03], colB: [1, 1, 1, 1], alB: [0, 0, 0], yB: [0, 1], amb: [.12, .1, .16] },
    mobs: {}, early: {}, boss: [], tints: {}, wispHex: 0x80ffb0,
    trees: [], stumps: 0, rocks: 0, tufts: 0, webs: 0,
  },
  // Tuần 10 mục 2 (GDD 9.1, 9.2): Ch.7 dùng lại map D — ĐÊM RẰM THÁNG BẢY (Vu Lan, xá tội vong nhân). Trăng tròn bạc lạnh treo cao, ánh
  // trăng trắng xanh rọi gắt nhưng sương tối hoàn toàn nuốt gần hết (rules.fog 'toi'); quầng tím của cổng âm ở 3 miếu; ngói đỏ ngả nâu tím;
  // hạt bay: tàn giấy vàng mã cháy dở đỏ cam bay lên chậm. Chương ghi đè biome của map (chapters.json → biome).
  {
    key: 'ram_thang_bay', name: 'Ghost Market (7th-month full moon)',
    lut: lutP([0, -.004, .012], [.03, .01, -.012], .12, .1, [[FOLK.hoe, .6], [FOLK.son, .6], [FOLK.cham, .25]]),   // Ch.7: thêm điểm ấm (đèn cúng vàng, nhang đỏ) mà vẫn tối
    col: { stone: 0x666270, stoneD: 0x403c4a, stoneL: 0x8a8698, earth: 0x423a3e, earthD: 0x2c2628, grass: 0x34403a, grassD: 0x28342e, moss: 0x344438, road: 0x625e68, roadD: 0x44404a, mud: 0x2a2428, bark: 0x34282a, tuftA: 0x3c4a40, tuftB: 0x5e6056, leaf: 0x22342a, leafL: 0x324a3a, thatch: 0x5e5244 },
    strata: [0x423a3e, 0x342c30, 0x544a50, 0x2c2428, 0x4c4248, 0x3a3034, 0x5e5258, 0x342a2e],
    hemi: [0x8a98d0, 0x281e30, 1.3], moon: [0xe4ecff, 2.0], fill: [0x8a4aa8, .4], moonPos: [-10, 52, -24],
    clear: [.006, .005, .014], mistAmb: [.1, .07, .15], mist: [-.3, .4, .6, .24], sky: [.024, .02, .045], lift: [.02, .016, .032], sat: .9, expo: 1.32, sprAmb: [.1, .085, .15],
    cover: [0, .55, .3, .5], coverCol: [1, 1, 1], coverP: [.7, .6, 0, 0],
    wat: [0, 1, 1, 0], watA: [.012, .02, .03], watB: [.3, .4, .5], fall: [0, 1, 1, 0], fallA: [.022, .034, .054], fallB: [.2, .27, .38], spray: 'water',
    relief: [1.2, .3, .8, 0], puddles: 6, ponds: 0, sway: .4, wind: .5, beacon: 0,
    wx: { n: [.045, 0], velA: [.06, .3, .04], swayA: [1.2, .7], sizeA: [.025, .045], colA: [1.6, .7, .22, 1], alA: [.6, .5, 0], yA: [-.3, 7], velB: [0, 0, 0], swayB: [0, 0], sizeB: [.03, .03], colB: [1, 1, 1, 1], alB: [0, 0, 0], yB: [0, 1], amb: [.12, .09, .17] },
    mobs: {}, early: {}, boss: [], tints: {}, wispHex: 0xc080ff,
    trees: [], stumps: 0, rocks: 0, tufts: 0, webs: 0,
  },
  // Tuần 10 mục 3a (GDD 9.1, 9.2): Ch.8 dùng lại map A — ĐÊM TRUNG THU (rằm tháng Tám). Trăng tròn vàng ấm treo thấp trên biển, trời chàm
  // sâu, ánh trăng vàng nhạt rọi xiên; đèn lồng của dân đỏ / vàng điểm khắp làng (57-trieu); nước triều xanh thẫm phản trăng; sương nhẹ từ biển
  // (rules.fog 'nhe'). Hạt bay: đốm lửa đèn lồng vàng cam bay lên chậm. Chương ghi đè biome của map (chapters.json → biome).
  {
    key: 'trung_thu', name: 'Fishing Village (Mid-Autumn night)',
    lut: lutP([-.004, 0, .02], [.04, .02, -.01], .14, .1, [[FOLK.hoe, .4], [FOLK.son, .35], [FOLK.dieu, .25]]),
    col: { stone: 0x6a6c78, stoneD: 0x44465a, stoneL: 0x8e90a0, earth: 0x4c4440, earthD: 0x342e2e, grass: 0x34483e, grassD: 0x283a32, moss: 0x34483a, road: 0x6e6658, roadD: 0x4e483e, mud: 0x2e2a2a, bark: 0x3a3028, tuftA: 0x3e5244, tuftB: 0x6a6a52, leaf: 0x203a2c, leafL: 0x30523c, thatch: 0x66563c },
    strata: [0x4c4440, 0x3a3432, 0x5e5450, 0x2e2828, 0x544a46, 0x40383a, 0x665a54, 0x383030],
    hemi: [0x85b9df, 0x30232b, 1.52], moon: [0xffdfac, 2.45], fill: [0x78b3fa, .45], moonPos: [10, 32, -29],
    clear: [.002, .007, .017], mistAmb: [.025, .082, .13], mist: [-.22, .55, .36, .32], sky: [.013, .045, .1], lift: [.009, .014, .018], sat: 1.05, expo: 1.13, sprAmb: [.13, .18, .24],
    horizon: [.013, .053, .082], fogTint: [.011, .035, .064], moonTrail: .34, grain: .012,
    cover: [0, .55, .3, .5], coverCol: [1, 1, 1], coverP: [.7, .6, 0, 0],
    wat: [0, .68, 1.28, 0], watA: [.004, .028, .068], watB: [.25, .34, .5],
    depth: { shal: [.026, .135, .196], foam: [.26, .51, .61], k: [1, .72, .72, .30] },   // biển đêm: nông xanh thẫm, bọt bạc ánh trăng
    fall: [0, 1, 1, 0], fallA: [.016, .03, .05], fallB: [.2, .28, .4], spray: 'water',
    relief: [1.3, .3, .8, .3], puddles: 4, ponds: 1, sway: .8, wind: .8, beacon: 0,
    wx: { n: [.04, 0], velA: [.05, .16, .03], swayA: [1, .6], sizeA: [.02, .04], colA: [1.7, 1.05, .4, 1], alA: [.55, .45, 0], yA: [-.3, 6.5], velB: [0, 0, 0], swayB: [0, 0], sizeB: [.03, .03], colB: [1, 1, 1, 1], alB: [0, 0, 0], yB: [0, 1], amb: [.14, .13, .2] },
    mobs: {}, early: {}, boss: [], tints: {}, wispHex: 0xffc070,
    trees: [], stumps: 0, rocks: 0, tufts: 0, webs: 0,
  },
  // Tuần 11 mục 2 (GDD 9.3): đêm đồng quê của cảnh Nghỉ chân (lửa trại Ch.1, 3, 5, 6) — trăng bạc lạnh xiên cao, trời chàm, cỏ và ruộng xanh thẫm;
  // ấm nhờ đống lửa (đèn điểm của 59-nghi) + đom đóm. Không hạt bay (đom đóm vẽ riêng), nước ruộng phản trăng.
  {
    key: 'dem_que', name: 'Countryside night (rest camp)',
    lut: lutP([0, 0, .014], [.03, .012, 0], .12, .08, [[FOLK.hoe, .3]]),
    col: { stone: 0x62666e, stoneD: 0x42464e, stoneL: 0x868a94, earth: 0x4a4038, earthD: 0x322c28, grass: 0x2e4430, grassD: 0x233628, moss: 0x2e4232, road: 0x5c5444, roadD: 0x443e34, mud: 0x2a2622, bark: 0x382e26, tuftA: 0x3a5038, tuftB: 0x5e6248, leaf: 0x1c3426, leafL: 0x2a4a32, thatch: 0x6e5c3e, coThu: 0x3a6a36, coThuL: 0x5a8e44, reCo: 0x6a5642 },
    strata: [0x4a4038, 0x383230, 0x5a5048, 0x2c2626, 0x50463e, 0x3e3634, 0x625650, 0x342c2c],
    hemi: [0x6e7ca8, 0x262220, 1.35], moon: [0xc8d4f4, 1.9], fill: [0xff9a50, .42], moonPos: [-20, 34, -26],
    clear: [.006, .009, .022], mistAmb: [.08, .1, .16], mist: [-.3, .4, .5, .22], sky: [.018, .026, .06], lift: [.012, .014, .024], sat: .95, expo: 1.25, sprAmb: [.12, .13, .2],
    cover: [0, .55, .3, .5], coverCol: [1, 1, 1], coverP: [.7, .6, 0, 0],
    wat: [0, .7, 1.1, 0], watA: [.006, .016, .032], watB: [.22, .3, .46],
    fall: [0, 1, 1, 0], fallA: [.016, .03, .05], fallB: [.2, .28, .4], spray: 'water',
    relief: [1.1, .3, .7, 0], puddles: 2, ponds: 0, sway: .7, wind: .6, beacon: 0,
    wx: { n: [0, 0], velA: [0, 0, 0], swayA: [0, 0], sizeA: [.02, .02], colA: [1, 1, 1, 1], alA: [0, 0, 0], yA: [0, 1], velB: [0, 0, 0], swayB: [0, 0], sizeB: [.03, .03], colB: [1, 1, 1, 1], alB: [0, 0, 0], yB: [0, 1], amb: [.12, .13, .2] },
    mobs: {}, early: {}, boss: [], tints: {}, wispHex: 0xffd070,
    trees: [], stumps: 0, rocks: 0, tufts: 0, webs: 0,
  },
  // Tuần 9 mục 4 (GDD 9.1, 3.3, 6): Map E — đầm Hồ tinh lúc chạng vạng sau mưa (Ch.5, sương nhẹ). Trời xám lục nhạt, nước đầm xanh rêu sẫm,
  // bùn nâu tím, lau sậy vàng úa, sen hồng điểm xuyết — u ám nhưng ấm nhờ ánh hoàng hôn cam nhạt xiên thấp. Hạt bay: đom đóm lục nhạt lơ lửng thấp.
  {
    key: 'dam_ho', name: 'Fox Spirit Marsh (wet dusk)',
    lut: lutP([0, .004, .01], [.04, .022, 0], .16, .12, [[FOLK.hoe, .25], [FOLK.son, .3]]),
    col: { stone: 0x6c7068, stoneD: 0x4c504a, stoneL: 0x8c9086, earth: 0x584a3c, earthD: 0x3c3229, grass: 0x4c6234, grassD: 0x3a4e2a, moss: 0x48602e, road: 0x7a6a50, roadD: 0x5a4e3c, mud: 0x3a3028, bark: 0x403428, tuftA: 0x6a7a3a, tuftB: 0xa09a5a, leaf: 0x2e5028, leafL: 0x4a7232, thatch: 0x7a6a46 },
    strata: [0x584a3c, 0x44382e, 0x6a5a48, 0x3a3028, 0x5e4e3e, 0x4a3e32, 0x726252, 0x40362c],
    hemi: [0x98a8a8, 0x2c3024, 1.05], moon: [0xffb888, 1.45], fill: [0x6a7aa0, .34], moonPos: [30, 16, 18],
    clear: [.035, .04, .04], mistAmb: [.13, .16, .15], mist: [-.3, .45, .5, .32], sky: [.08, .1, .1], lift: [.018, .022, .02], sat: .9, expo: 1.06, sprAmb: [.26, .3, .28],
    cover: [0, .55, .3, .5], coverCol: [1, 1, 1], coverP: [.7, .6, 0, 0],
    wat: [0, .5, .9, 0], watA: [.016, .03, .022], watB: [.12, .18, .13],
    depth: { shal: [.1, .17, .11], foam: [.3, .36, .28], k: [1, .9, .45, .5] },   // đầm: nước nông xanh rêu, chỗ sâu xám lục sẫm, bọt mờ (không trắng)
    fall: [0, .8, .9, 0], fallA: [.02, .04, .03], fallB: [.16, .22, .18], spray: 'water',
    relief: [1.1, .3, .7, 0], puddles: 10, ponds: 2, sway: .6, wind: .5, beacon: 0,
    wx: { n: [.035, 0], velA: [.05, .03, .04], swayA: [1.6, .6], sizeA: [.025, .04], colA: [.7, 1.3, .6, 1], alA: [.55, .5, 0], yA: [-.3, 2.5], velB: [0, 0, 0], swayB: [0, 0], sizeB: [.03, .03], colB: [1, 1, 1, 1], alB: [0, 0, 0], yB: [0, 1], amb: [.3, .34, .3] },
    mobs: {}, early: {}, boss: [], tints: {}, wispHex: 0xff90e0,
    trees: [], stumps: 0, rocks: 0, tufts: 0, webs: 0,
  },
];
const BIOME = { start: 0 };
function biomeFor(index) { return BIOMES[((BIOME.start + index) % BIOMES.length + BIOMES.length) % BIOMES.length]; }
function applyBiomePalette(b) { Object.assign(COL, COL0); for (const k in b.col) COL[k] = C(b.col[k]); }

const LOOK = { cur: null, to: null, bio: null };
function lookOf(b) {
  return { hs: C(b.hemi[0]), hg: C(b.hemi[1]), hi: [b.hemi[2]], mc: C(b.moon[0]), mi: [b.moon[1]], fc: C(b.fill[0]), fi: [b.fill[1]], clear: b.clear.slice(), mAmb: b.mistAmb.slice(), mist: b.mist.slice(), sky: b.sky.slice(), lift: b.lift.slice(), grade: [b.sat, b.expo], amb: b.sprAmb.slice(), wamb: b.wx.amb.slice(), lut: lutOf(b) };
}
const _lc = new THREE.Color();
function applyLook(L) {
  LT.hemi.color.setRGB(L.hs[0], L.hs[1], L.hs[2]); LT.hemi.groundColor.setRGB(L.hg[0], L.hg[1], L.hg[2]); LT.hemi.intensity = L.hi[0];
  LT.moon.color.setRGB(L.mc[0], L.mc[1], L.mc[2]); LT.moon.intensity = L.mi[0]; LT.fill.color.setRGB(L.fc[0], L.fc[1], L.fc[2]); LT.fill.intensity = L.fi[0];
  R.renderer.setClearColor(_lc.setRGB(L.clear[0], L.clear[1], L.clear[2]), 1);
  const a = R.mats.atmo.uniforms, c = R.mats.comp.uniforms;
  a.uMistAmb.value.set(L.mAmb[0], L.mAmb[1], L.mAmb[2]); a.uMist.value.set(L.mist[0], L.mist[1], L.mist[2], L.mist[3]);
  SH.uSky.value.setRGB(L.sky[0], L.sky[1], L.sky[2]); c.uLift.value.set(L.lift[0], L.lift[1], L.lift[2]); c.uGrade.value.y = L.grade[0]; R.exposure = L.grade[1];
  setLut(L.lut);   // T13-11: LUT màu theo biome (20-post)
  FX.alpha.mesh.material.uniforms.uAmb.value.set(L.amb[0], L.amb[1], L.amb[2]); WX.u.uAmb.value.set(L.wamb[0], L.wamb[1], L.wamb[2]);
}
function setBiomeLook(B, instant) {
  const b = B.bio; LOOK.bio = b; LOOK.to = lookOf(b);
  if (instant || !LOOK.cur) LOOK.cur = lookOf(b);
  SH.uCover.value.fromArray(b.cover); SH.uCoverCol.value.fromArray(b.coverCol); SH.uCoverP.value.fromArray(b.coverP);
  SH.uWat.value.fromArray(b.wat); SH.uWatA.value.fromArray(b.watA); SH.uWatB.value.fromArray(b.watB); SH.uWind.value = b.sway;
  const f = MAT.fall.uniforms; f.uFP.value.fromArray(b.fall); f.uFA.value.fromArray(b.fallA); f.uFB.value.fromArray(b.fallB);
  const [r, g, blue] = b.horizon || [0, 0, 0];
  R.mats.atmo.uniforms.uHorizon.value.set(r, g, blue, b.horizon ? 1 : 0);
  SH.uMoonTrail.value = b.moonTrail || 0;
  R.mats.up.uniforms.uGrain.value = b.grain ?? .035;
  setWeather(b.wx, instant);
  const m = B.mirrored, p = b.moonPos; LT.moon.position.set(m ? p[2] : p[0], p[1], m ? p[0] : p[2]); LT.moon.target.position.set(0, 0, 0);
  applyLook(LOOK.cur);
  ensureCanhXa(B);   // cảnh xa sau bàn cờ (31-canh-xa, chỉ Ch.2)
}
function updateBiomeLook(dt) {
  if (!LOOK.cur) return;
  const k = 1 - Math.exp(-dt * 1.6), a = LOOK.cur, b = LOOK.to;
  for (const key in a) { const x = a[key], y = b[key]; for (let i = 0; i < x.length; i++) x[i] += (y[i] - x[i]) * k; }
  updateCanhXa(); applyLook(a); WX.fade = Math.min(1, WX.fade + dt * .5); WX.u.uFade.value = WX.fade;
}
