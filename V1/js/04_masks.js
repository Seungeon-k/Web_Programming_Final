/* =========================================================
   04_masks.js — 망점으로 그릴 '숨은 그림'
   1) 타이틀: 화면 폭을 꽉 채운 LOW TIDE
   2) 비밀: 모래에 묻힌 사물 — 파도가 빠진 젖은 모래에서만 드러남
   ========================================================= */

TIDE.Masks = (function () {
  var title = null, secret = null, titleBox = null;

  function offscreen() {
    var c = document.createElement('canvas');
    c.width = Math.ceil(TIDE.W);
    c.height = Math.ceil(TIDE.H);
    return c;
  }

  /* 격자 칸 중심 주변 5점 평균 (dx, dy만큼 밀어서 읽으면 그림자) */
  function sample(canvas, xs, ys, step, dx, dy) {
    var data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data;
    var w = canvas.width, h = canvas.height, q = step * 0.3;
    var out = new Float32Array(xs.length * ys.length), i = 0;
    var off = [[0, 0], [-q, -q], [q, -q], [-q, q], [q, q]];
    dx = dx || 0; dy = dy || 0;
    for (var r = 0; r < ys.length; r++) {
      for (var c = 0; c < xs.length; c++, i++) {
        var sum = 0;
        for (var k = 0; k < 5; k++) {
          var px = Math.round(xs[c] + off[k][0] - dx), py = Math.round(ys[r] + off[k][1] - dy);
          if (px < 0 || py < 0 || px >= w || py >= h) continue;
          sum += data[(py * w + px) * 4 + 3];
        }
        out[i] = sum / (5 * 255);
      }
    }
    return out;
  }

  /* ---------- 1) 타이틀: 화면 폭을 꽉 채운 한 줄, 아래 가장자리에서 잘림 ---------- */
  function drawTitle() {
    var cv = offscreen(), ctx = cv.getContext('2d', { willReadFrequently: true });
    var W = TIDE.W, H = TIDE.H, text = 'LOW TIDE';
    var family = '"Big Shoulders Display", "Pretendard", sans-serif';
    ctx.font = '900 100px ' + family;
    var fs = 100 * (W * 0.955) / ctx.measureText(text).width;   // 폭에 맞춘 글자 크기
    ctx.font = '900 ' + fs + 'px ' + family;
    var m = ctx.measureText(text);
    var cap = m.actualBoundingBoxAscent || fs * 0.72;
    var left = (W - m.width) / 2;
    var base = H + cap * 0.08;                                   // 아래쪽 8%는 화면 밖으로
    ctx.fillStyle = '#000';
    ctx.fillText(text, left, base);
    titleBox = { x1: left, x2: left + m.width, y1: base - cap, y2: H };
    return cv;
  }

  /* ---------- 2) 모래에 묻힌 사물 ---------- */
  function rng(seed) {
    return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }

  var SHAPES = {
    scallop: function (ctx, s) {                    // 가리비: 물결 테두리 + 방사형 골 + 귀
      ctx.beginPath();
      for (var i = 0; i <= 60; i++) {
        var a = Math.PI * (1.12 + 0.76 * i / 60), r = s * (1 + 0.05 * Math.cos(i * 1.05));
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * 0.95 + s * 0.55);
      }
      ctx.lineTo(s * 0.18, s * 0.62); ctx.lineTo(s * 0.32, s * 0.85); ctx.lineTo(-s * 0.32, s * 0.85);
      ctx.lineTo(-s * 0.18, s * 0.62); ctx.closePath(); ctx.stroke();
      for (i = 1; i < 7; i++) {
        var b = Math.PI * (1.12 + 0.76 * i / 7);
        ctx.beginPath(); ctx.moveTo(0, s * 0.6);
        ctx.lineTo(Math.cos(b) * s * 0.9, Math.sin(b) * s * 0.86 + s * 0.55); ctx.stroke();
      }
    },
    star: function (ctx, s) {                       // 불가사리: 둥근 팔
      ctx.beginPath();
      for (var i = 0; i <= 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.36 : s;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      for (i = 0; i < 5; i++) {
        var b = -Math.PI / 2 + i * Math.PI * 2 / 5;
        ctx.beginPath(); ctx.arc(Math.cos(b) * s * 0.55, Math.sin(b) * s * 0.55, s * 0.07, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
    conch: function (ctx, s) {                      // 소라: 나선 + 돌기
      ctx.beginPath();
      for (var i = 0; i <= 90; i++) {
        var a = i / 90 * Math.PI * 4.5, r = s * (0.1 + 0.9 * i / 90);
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * 0.8);
      }
      ctx.stroke();
      for (i = 0; i < 6; i++) {
        var c = i / 6 * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(c) * s * 0.9, Math.sin(c) * s * 0.72);
        ctx.lineTo(Math.cos(c) * s * 1.15, Math.sin(c) * s * 0.92); ctx.stroke();
      }
    },
    feet: function (ctx, s) {                       // 발자국 한 쌍: 발바닥 + 발가락
      for (var k = 0; k < 2; k++) {
        ctx.save(); ctx.translate(k ? s * 0.42 : -s * 0.42, k ? -s * 0.55 : s * 0.55);
        ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.22, s * 0.42, 0, 0, Math.PI * 2); ctx.fill();
        for (var t = 0; t < 4; t++) {
          ctx.beginPath(); ctx.arc(-s * 0.15 + t * s * 0.1, -s * 0.42 + Math.abs(t - 1.2) * s * 0.04, s * 0.06, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    },
    bottle: function (ctx, s) {                     // 유리병 + 안에 말린 쪽지
      ctx.beginPath();
      ctx.moveTo(-s * 0.32, s); ctx.lineTo(-s * 0.32, -s * 0.15); ctx.quadraticCurveTo(-s * 0.32, -s * 0.42, -s * 0.12, -s * 0.5);
      ctx.lineTo(-s * 0.12, -s); ctx.lineTo(s * 0.12, -s); ctx.lineTo(s * 0.12, -s * 0.5);
      ctx.quadraticCurveTo(s * 0.32, -s * 0.42, s * 0.32, -s * 0.15); ctx.lineTo(s * 0.32, s); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.12, -s * 0.05); ctx.lineTo(s * 0.12, -s * 0.05);
      ctx.lineTo(s * 0.12, s * 0.65); ctx.lineTo(-s * 0.12, s * 0.65); ctx.closePath(); ctx.stroke();
    },
    sanddollar: function (ctx, s) {                 // 모래 달러(성게 껍질): 원 + 꽃잎 무늬
      ctx.beginPath(); ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2); ctx.stroke();
      for (var i = 0; i < 5; i++) {
        ctx.save(); ctx.rotate(i * Math.PI * 2 / 5);
        ctx.beginPath(); ctx.ellipse(0, -s * 0.36, s * 0.1, s * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    },
    crab: function (ctx, s) {                       // 게: 등딱지 + 집게 + 다리
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.55, s * 0.38, 0, 0, Math.PI * 2); ctx.fill();
      for (var k = -1; k <= 1; k += 2) {
        for (var l = 0; l < 3; l++) {
          ctx.beginPath(); ctx.moveTo(k * s * 0.45, s * (0.05 + l * 0.13));
          ctx.lineTo(k * s * 0.85, s * (0.2 + l * 0.2)); ctx.lineTo(k * s * 1.0, s * (0.45 + l * 0.18)); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(k * s * 0.35, -s * 0.25); ctx.lineTo(k * s * 0.6, -s * 0.65); ctx.stroke();
        ctx.beginPath(); ctx.arc(k * s * 0.62, -s * 0.78, s * 0.17, 0, Math.PI * 2); ctx.fill();
      }
    }
  };
  var NAMES = ['scallop', 'star', 'conch', 'feet', 'bottle', 'sanddollar', 'crab'];

  function drawSecret(step, avoid) {
    var cv = offscreen(), ctx = cv.getContext('2d', { willReadFrequently: true });
    var W = TIDE.W, H = TIDE.H, rand = rng(20261218);
    ctx.fillStyle = ctx.strokeStyle = '#000';
    ctx.lineWidth = step * 1.05;
    ctx.lineCap = ctx.lineJoin = 'round';

    var placed = [], tries = 0, pad = step * 2;
    while (placed.length < 9 && tries++ < 2000) {
      var x = W * (0.03 + rand() * 0.94);
      var shoreY = TIDE.Scene.targetShore(x / W, 0);
      var y = shoreY + H * 0.06 + rand() * (H * 0.92 - shoreY - H * 0.06);
      var s = W * (0.03 + rand() * 0.012);
      var ok = avoid.every(function (b) {
        return x + s < b.x1 - pad || x - s > b.x2 + pad || y + s < b.y1 - pad || y - s > b.y2 + pad;
      }) && placed.every(function (p) { return Math.hypot(p.x - x, p.y - y) > W * 0.1; });
      if (!ok) continue;
      placed.push({ x: x, y: y });
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rand() - 0.5) * 1.8);
      SHAPES[NAMES[placed.length % NAMES.length]](ctx, s);
      ctx.restore();
    }
    return cv;
  }

  return {
    build: function (xs, ys, step, $avoid) {
      var tc = drawTitle();
      title = sample(tc, xs, ys, step, 0, 0);
      var stage = $('#stage')[0].getBoundingClientRect();
      var avoid = [titleBox];
      $avoid.each(function () {
        var r = this.getBoundingClientRect();
        avoid.push({ x1: r.left - stage.left, x2: r.right - stage.left, y1: r.top - stage.top, y2: r.bottom - stage.top });
      });
      secret = sample(drawSecret(step, avoid), xs, ys, step, 0, 0);
    },
    title: function () { return title; },
    secret: function () { return secret; },
    titleBox: function () { return titleBox; }
  };
})();
