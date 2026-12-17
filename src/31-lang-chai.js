// Nhà mái tranh và thuyền nan của Làng Chài. Gộp vào lưới tĩnh của bàn cờ.
function coastalHut(mesh, x, y, z, angle, tone) {
  const cs = Math.cos(angle), sn = Math.sin(angle);
  const at = (a, b, c) => [x + a * cs + c * sn, y + b, z - a * sn + c * cs];
  const box = (w, h, d, a, b, c, color, layer = L_WOOD, emis = 0) =>
    mesh.box(w, h, d, ...at(a, b, c), color, { l: layer, r: [0, angle, 0], jit: 0, emis });
  const frame = C(0x613d26), wall = C(0xbd8b51), thatch = mulC(C(0xc29a58), tone);
  const ridge = C(0x805133);
  box(1.5, .12, 1.23, 0, .06, 0, C(0x786552), L_MASON);
  box(1.41, .76, 1.16, 0, .5, 0, wall, L_THATCH);
  for (const a of [-.68, .68]) for (const c of [-.56, .56]) box(.10, .81, .10, a, .52, c, frame);
  box(.42, .63, .045, -.28, .43, .595, frame);
  box(.3, .54, .025, -.28, .39, .62, C(0x342520));
  box(.33, .29, .055, .31, .54, .6, frame);
  box(.24, .2, .035, .31, .54, .63, C(0xb87736), L_PLAIN, .28);
  box(.03, .24, .04, .31, .54, .65, frame);
  box(1.46, .065, .065, 0, .31, -.585, frame);
  box(1.46, .065, .065, 0, .67, .596, frame);
  const gable = C(0x916b45);
  mesh.tri(at(-.72, .83, .59), at(.72, .83, .59), at(0, 1.5, .59), gable, L_THATCH, .94);
  mesh.tri(at(.72, .83, -.59), at(-.72, .83, -.59), at(0, 1.5, -.59), gable, L_THATCH, .94);
  // Mái dày ở đỉnh, hơi võng và xòe xuống hiên.
  const roof = [[0, 1.55], [.32, 1.25], [.62, 1.01], [.89, .87]];
  for (const side of [-1, 1]) for (let j = 1; j < roof.length; j++) {
    const [a, b] = roof[j - 1], [c, d] = roof[j];
    const corners = [at(side * a, b, -.81), at(side * a, b, .81), at(side * c, d, .81), at(side * c, d, -.81)];
    if (side < 0) corners.reverse();
    mesh.quad(...corners, mulC(thatch, 1 - j * .075), L_THATCH, .92, { uvs: .95 });
  }
  mesh.seg(at(0, 1.54, -.85), at(0, 1.54, .85), .052, .052, ridge, { n: 5, l: L_WOOD, jit: 0 });
  // Diềm mái là dải gỗ phẳng, không cần mỗi đoạn một thanh trụ.
  for (const zSide of [-1, 1]) for (const xSide of [-1, 1]) {
    const zEdge = zSide * .812;
    for (let j = 1; j < roof.length; j++) {
      const [a, b] = roof[j - 1], [d, h] = roof[j];
      const trim = [at(xSide * a, b, zEdge), at(xSide * a, b - .066, zEdge),
        at(xSide * d, h - .066, zEdge), at(xSide * d, h, zEdge)];
      if (xSide !== zSide) trim.reverse();
      mesh.quad(...trim, ridge, L_WOOD, .92);
    }
  }
}

function coastalBoat(mesh, x, y, z, redSail) {
  const ring = [[0, -1.05], [.43, -.64], [.51, 0], [.43, .64], [0, 1.05], [-.43, .64], [-.51, 0], [-.43, -.64]];
  const hull = C(0x66402d), trim = C(0xc08851), deck = C(0x855a39);
  const keel = ([a, b]) => [x + a * .55, y - .18, z + b * .84];
  const rim = ([a, b]) => [x + a, y + .22 + .12 * Math.abs(b), z + b];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], p = rim(a), q = rim(b);
    mesh.quad(keel(b), keel(a), p, q, hull, L_WOOD, .85);
    mesh.tri([x, y + .18, z], q, p, deck, L_WOOD, .9);
    mesh.seg(p, q, .036, .036, trim, { n: 5, l: L_WOOD, jit: 0 });
  }
  for (const c of [-.46, .18, .58]) mesh.box(.72, .055, .14, x, y + .265, z + c, trim, { l: L_WOOD, jit: 0 });
  const top = [x, y + 1.73, z - .5], mast = [x, y + .16, z - .5];
  mesh.seg(mast, top, .043, .029, hull, { n: 5, l: L_WOOD, jit: 0 });
  const sheet = redSail ? C(0x9b492f) : C(0xd5b782);
  // Cánh buồm lệch trục một chút để thấy mặt vải từ cả camera dọc lẫn ngang.
  const a = [x, y + 1.64, z - .49], b = [x + .05, y + .53, z - .47], c = [x + .48, y + .55, z + .73], d = [x + .32, y + .94, z + .03];
  for (const order of [[a, b, d], [b, c, d], [a, d, b], [b, d, c]]) mesh.tri(...order, sheet, L_CLOTH, .95, { sway: .11, uvs: .85 });
  mesh.seg(b, c, .022, .016, hull, { n: 5, l: L_WOOD, jit: 0 });
  coastalPennant(mesh, x, top[1] - .02, top[2], redSail);
  mesh.seg(top, rim(ring[4]), .008, .008, C(0x8d7453), { n: 3, l: L_WOOD, jit: 0 });
}

// Lá cờ ở mũi thuyền đón gió. Mép cột đứng yên, mép ngoài dùng cùng shader với tán cây.
function coastalPennant(mesh, x, y, z, redSail) {
  const cloth = C(redSail ? 0xbd5239 : 0x32807e), hem = C(0xe6ba77);
  const panels = [
    [[x, y, z], [x, y - .23, z], [x + .22, y - .04, z + .055], [x + .22, y - .20, z + .055]],
    [[x + .22, y - .04, z + .055], [x + .22, y - .20, z + .055], [x + .48, y - .13, z + .1]],
  ];
  // Chia cờ thành hai dải để sóng gió truyền từ cột ra đầu lá cờ.
  for (let panel = 0; panel < panels.length; panel++) {
    const vertices = panels[panel], faces = panel ? [[0, 1, 2]] : [[0, 1, 2], [2, 1, 3]];
    for (const face of faces) for (const order of [face, [...face].reverse()]) {
      const corners = order.map(i => vertices[i]);
      const start = mesh.S.length;
      mesh.tri(...corners, panel ? hem : cloth, L_CLOTH, .94);
      for (let i = 0; i < 3; i++) mesh.S[start + i * 4 + 2] = ((corners[i][0] - x) / .48) ** 2 * 1.7;
    }
  }
}
