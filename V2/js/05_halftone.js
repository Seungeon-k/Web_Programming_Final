/* =========================================================
   05_halftone.js — 사각 망점 렌더러 (평면 3색)
   - 파랑: 바다. 점 크기로 깊이와 너울을 표현, 거품과 물결 고리는 '빈 곳'
   - 검정: 모래(규칙 배열 디더링)와 타이틀
   - 주황: 물이 빠진 젖은 모래에서 드러난 사물
   점은 격자에 고정되어 크기만 바뀜 → 파도가 쳐도 빈 공간이 생기지 않음
   ========================================================= */

TIDE.Halftone = (function () {
  var N = TIDE.Noise;
  var canvas, ctx, dpr = 1, step = 6;
  var xs = [], ys = [];
  var cols = { base: [], shore: [], wet: [], mark: [], reveal: [], rush: [], fresh: [], band: [] };

  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (n) { return (n + 0.5) / 16; });
  var COLOR = { blue: '#1f33ff', ink: '#141414', orange: '#ff5a1f' };

  function build() {
    var W = TIDE.W, H = TIDE.H;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    step = Math.max(4, W / 230);
    xs = []; ys = [];
    for (var x = step / 2; x < W; x += step) xs.push(x);
    for (var y = step / 2; y < H; y += step) ys.push(y);
    for (var k in cols) cols[k] = new Float32Array(xs.length);
  }

  function draw(now) {
    var W = TIDE.W, H = TIDE.H, t = TIDE.reduced ? 0 : now / 1000;
    var full = step * 0.86, dot = step * 0.5;
    var title = TIDE.Masks.title(), secret = TIDE.Masks.secret();
    var paths = { blue: new Path2D(), ink: new Path2D(), orange: new Path2D() };

    function put(color, x, y, sz) {
      if (!(sz >= 0.6)) return;
      var s = Math.round(sz * dpr) / dpr;
      paths[color].rect(Math.round((x - s / 2) * dpr) / dpr, Math.round((y - s / 2) * dpr) / dpr, s, s);
    }

    TIDE.Scene.columns(xs, t, now, cols);
    ctx.clearRect(0, 0, W, H);

    var i = 0;
    for (var r = 0; r < ys.length; r++) {
      var y = ys[r], ny = y / H;
      for (var c = 0; c < xs.length; c++, i++) {
        var x = xs[c], nx = x / W;
        var shore = cols.shore[c], tm = title ? title[i] : 0;

        if (y < shore) {
          /* ============ 물 ============ */
          var depth = shore - y;
          var lace = N.fbm(x * 0.024 + t * 0.12, y * 0.034 - t * 0.3);
          var bandW = step * (1.3 + 2.4 * cols.band[c] + cols.rush[c] * 4);

          if (depth < bandW) {
            // 물끝 거품 = 종이색 빈 곳. 뒤로 갈수록 레이스처럼 파란 점이 섞임
            var front = 1 - depth / bandW;
            if (lace < 0.58 - 0.6 * front) put('blue', x, y, dot);
            continue;
          }

          if (tm > 0.35) { put('blue', x, y, full * Math.min(1, tm)); continue; }  // 물에 잠긴 타이틀

          if (y > cols.base[c]) {
            // 모래 위로 밀려 올라온 얕은 물: 작은 파란 점 + 거품 줄기(빈 곳)
            if (lace > 0.6) continue;
            var sw = N.noise(x * 0.045 - t * 0.5, y * 0.045 + t * 0.8);
            put('blue', x, y, step * (0.32 + 0.26 * sw));
            continue;
          }

          // 바다: 멀수록 큰 점(짙은 물), 물가와 나란히 휘는 너울, 물결 고리는 빈 곳
          var u = depth / H, deep = Math.min(1, u * 2.2);
          var n = N.fbm(x * 0.004 + t * 0.03, y * 0.009 - t * 0.05);
          var swell = Math.sin(u * 90 - t * 2.4 + n * 6);
          var ring = TIDE.Scene.ringAt(x, y, now);
          var tone = 0.42 + 0.42 * deep + 0.16 * swell * (1 - deep * 0.5) + (n - 0.5) * 0.3 - ring * 1.3;
          put('blue', x, y, full * Math.max(0, Math.min(1, tone)));
          continue;
        }

        if (y < cols.wet[c]) {
          /* ============ 젖은 모래 ============ */
          var rv = cols.reveal[c], sm = secret ? secret[i] : 0;
          var mk = cols.mark[c];
          if (mk > 0 && Math.abs(y - mk) < step * 0.9 && rv > 0) {
            if (N.noise(x * 0.05, 3) > 0.35) put('blue', x, y, dot * rv);   // 최고 수위선에 남은 물 자국
            continue;
          }
          if (tm > 0.35) { put('ink', x, y, full * Math.min(1, tm)); continue; }
          if (sm > 0.45 && rv > 0.04) {                                        // 숨어 있던 사물
            put('orange', x, y, full * (0.5 + 0.5 * rv));
            continue;
          }
          if (BAYER[(r & 3) * 4 + (c & 3)] < 0.4) put('ink', x, y, dot * 0.95);  // 젖어서 짙은 모래
          continue;
        }

        /* ============ 마른 모래 ============ */
        if (tm > 0.35) { put('ink', x, y, full * Math.min(1, tm)); continue; }

        var away = y - shore, dry = Math.min(1, away / (H * 0.3));
        var grain = N.fbm(nx * 9, ny * 9);
        var rip = Math.sin(ny * 62 + nx * 16 + grain * 5);
        var crest = rip > 0 ? rip * rip : 0;
        var v = 0.17 - 0.09 * dry + crest * 0.22 + (grain - 0.5) * 0.14;   // 성긴 모래: 글자 뒤 잡음을 줄임
        if (v > BAYER[(r & 3) * 4 + (c & 3)]) put('ink', x, y, dot);
      }
    }

    ctx.fillStyle = COLOR.ink;    ctx.fill(paths.ink);
    ctx.fillStyle = COLOR.blue;   ctx.fill(paths.blue);
    ctx.fillStyle = COLOR.orange; ctx.fill(paths.orange);
  }

  return {
    init: function ($canvas) {
      canvas = $canvas[0];
      ctx = canvas.getContext('2d');
      build();
    },
    rebuild: build,
    grid: function () { return { xs: xs, ys: ys, step: step }; },
    draw: draw
  };
})();
