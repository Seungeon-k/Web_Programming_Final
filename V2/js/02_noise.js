/* =========================================================
   02_noise.js — 자연스러운 질감을 위한 노이즈
   - noise(x, y): 부드러운 값 노이즈 0~1 (물결, 거품 레이스, 모래 결)
   - fbm(x, y): 두 옥타브를 겹친 노이즈 (더 유기적인 결)
   - hash(a, b, c): 칸마다 고정된 난수 0~1 (반짝임, 조약돌)
   ========================================================= */

TIDE.Noise = (function () {
  var PERM = new Uint8Array(512), VAL = new Float32Array(256);
  var seed = 1218;
  function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  var p = [];
  for (var i = 0; i < 256; i++) { p.push(i); VAL[i] = rand(); }
  for (i = 255; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), tmp = p[i]; p[i] = p[j]; p[j] = tmp; }
  for (i = 0; i < 512; i++) PERM[i] = p[i & 255];

  function noise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    xi &= 255; yi &= 255;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = VAL[PERM[PERM[xi] + yi]],     b = VAL[PERM[PERM[xi + 1] + yi]];
    var c = VAL[PERM[PERM[xi] + yi + 1]], d = VAL[PERM[PERM[xi + 1] + yi + 1]];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function fbm(x, y) {
    return noise(x, y) * 0.65 + noise(x * 2.03 + 17.3, y * 2.03 + 9.1) * 0.35;
  }

  function hash(a, b, c) {
    var h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  return { noise: noise, fbm: fbm, hash: hash };
})();
