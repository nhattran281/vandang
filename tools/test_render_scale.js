// Độ phân giải cảnh có thể hạ, HUD và tọa độ chạm phải giữ nguyên.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../src/20-post.js'), 'utf8');
const canvas = {}, hud = {}, window = { innerWidth: 390, innerHeight: 844, devicePixelRatio: 3 };
const R = { maxPix: 690000, maxIH: 620, rt: {}, renderer: {
  domElement: canvas, setSize(width, height) { Object.assign(canvas, { width, height }); }
} };
const resize = vm.runInNewContext(src.slice(src.indexOf('function resizeRenderer'), src.indexOf('function fsPass')) + '\nresizeRenderer', {
  R, window, document: { getElementById: id => id === 'hud' ? hud : null },
  THREE: { WebGLRenderTarget: class { dispose() {} }, DepthTexture: class { dispose() {} } }
});
for (const [quality, dpr] of [[1, 3], [.85, 3], [.70, 2], [.55, 1.5], [.55 + .15, 2], [.85, 3]]) {
  R.quality = quality;
  resize();
  assert.deepEqual([canvas.width, canvas.height], [390 * dpr, 844 * dpr]);
  assert.deepEqual([hud.width, hud.height, R.dw, R.dh], [1170, 2532, 1170, 2532]);
  assert.deepEqual([R.cssW, R.cssH], [390, 844]);
  const rt = R.rt.scene;
  resize();
  assert.equal(R.rt.scene, rt);
}
Object.assign(window, { innerWidth: 844, innerHeight: 390, devicePixelRatio: 1 });
R.quality = .55;
resize();
assert.deepEqual([canvas.width, canvas.height, hud.width, hud.height], [844, 390, 844, 390]);
console.log('OK: hạ, nâng chất lượng, xoay máy, giữ kích thước HUD và vùng chạm');
