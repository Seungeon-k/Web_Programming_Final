/* =========================================================
   03_scene.js — 위에서 내려다본 썰물의 해변
   물가선은 왼쪽 위 → 오른쪽 아래 대각선, 모래가 화면의 2/3
   열(x)마다 물가선, 젖은 모래 끝, 최고 수위선, 드러남, 밀려옴, 물기를 계산
   ========================================================= */

TIDE.Scene = (function () {
  var N = TIDE.Noise;

  /* 평소의 물가선 (px): 큰 곡선 + 노이즈로 만든 불규칙한 굴곡 + 잔물결 */
  function targetShore(nx, t) {
    var wobble = (N.fbm(nx * 6 + t * 0.12, t * 0.08) - 0.5) * 0.05;
    return TIDE.H * (
      0.15 + 0.34 * nx
      + 0.028 * Math.sin(nx * 4.2 + 0.8)
      + wobble
      + 0.011 * Math.sin(t * 1.05 + nx * 2.2)
    );
  }

  /* 인트로: 화면 전체를 덮은 바다가 빠지며 제자리로 */
  function baseShore(nx, t) {
    var target = targetShore(nx, t);
    return target + (TIDE.H * 1.08 - target) * (1 - TIDE.introK);
  }

  /* 파도 진행 0~1 → 밀려온 정도: 빠르게 밀려왔다가(22%) 천천히 빠짐 */
  function surge(a) {
    if (a < 0.22) { var k = a / 0.22; return 1 - Math.pow(1 - k, 3); }
    if (a > 0.58) return 0;
    var r = (a - 0.22) / 0.36;
    return 1 - r * r * (3 - 2 * r);
  }

  /* 물이 빠진 뒤 숨은 것이 드러나는 정도 */
  function reveal(a) {
    if (a < 0.4) return 0;
    if (a < 0.52) return (a - 0.4) / 0.12;
    return Math.pow(1 - (a - 0.52) / 0.48, 1.3);
  }

  function columns(xs, t, now, out) {
    var W = TIDE.W, H = TIDE.H, waves = TIDE.waves, LIFE = TIDE.LIFE;
    for (var c = 0; c < xs.length; c++) {
      var x = xs[c], base = baseShore(x / W, t);
      var push = 0, wet = H * 0.014, mark = 0, rev = 0, rush = 0, fresh = 0;

      for (var i = 0; i < waves.length; i++) {
        var w = waves[i], a = (now - w.t) / LIFE;
        if (a >= 1) continue;
        var wx = W * 0.06 + w.reach * 0.6;
        var g = Math.exp(-Math.pow((x - w.x) / wx, 2));
        if (g < 0.01) continue;
        // 물끝: 노이즈로 만든 자연스러운 굴곡
        var lobe = 0.9 + 0.2 * N.noise(x * 0.012 + w.seed, w.seed);
        var reachHere = w.reach * g * lobe;
        var s = surge(a);
        push = Math.max(push, reachHere * s);
        rush = Math.max(rush, g * (a < 0.22 ? 1 : s * 0.5));
        wet = Math.max(wet, reachHere * Math.pow(1 - a, 0.7));     // 가장자리부터 마름
        if (a > 0.22) mark = Math.max(mark, reachHere);             // 최고 수위선
        rev = Math.max(rev, g * reveal(a));
        fresh = Math.max(fresh, g * (1 - a));                        // 막 젖은 정도
      }

      out.base[c] = base;
      out.shore[c] = base + push;
      out.wet[c] = base + Math.max(wet, push + H * 0.014);
      out.mark[c] = mark > 0 ? base + mark : -1;
      out.reveal[c] = rev;
      out.rush[c] = rush;
      out.fresh[c] = fresh;
      out.band[c] = N.noise(x * 0.006, t * 0.35);                    // 거품 띠 두께 변화
    }
  }

  /* 바다 위 물결 고리: 물가 방향으로 눌린 타원 세 겹 */
  function ringAt(x, y, now) {
    var ring = 0, waves = TIDE.waves, W = TIDE.W;
    for (var i = 0; i < waves.length; i++) {
      var w = waves[i], a = (now - w.t) / TIDE.LIFE;
      if (a > 0.55) continue;
      var R = a / 0.55 * W * 0.15, dx = x - w.x, dy = (y - w.y) * 1.6;
      if (dx > R + 40 || dx < -R - 40 || dy > R + 40 || dy < -R - 40) continue;
      var d = Math.sqrt(dx * dx + dy * dy);
      var amp = (1 - a / 0.55) * Math.min(1.4, w.power);
      for (var k = 0; k < 3; k++) {
        var rk = R - k * 22;
        if (rk <= 0) break;
        ring = Math.max(ring, Math.exp(-Math.pow((d - rk) / 7, 2)) * amp * (1 - k * 0.3));
      }
    }
    return ring;
  }

  return { columns: columns, ringAt: ringAt, baseShore: baseShore, targetShore: targetShore };
})();
