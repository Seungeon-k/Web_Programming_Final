/* =========================================================
   06_main.js — 초기화, 인트로, 루프, 마우스·터치 입력, 커서
   ========================================================= */

$(function () {
  var $stage = $('#stage'), $body = $('body');
  var $info = $stage.find('.info, .series');
  var $cursor = $stage.find('.cursor');

  function syncSize() {
    TIDE.W = $stage.width();
    TIDE.H = $stage.height();
  }

  /* 마스크(망점 타이틀·그림자·숨은 사물)를 만들고, 세로 한글 제목을 타이틀 옆에 붙임 */
  function buildMasks() {
    var g = TIDE.Halftone.grid();
    TIDE.Masks.build(g.xs, g.ys, g.step, $info);
  }

  syncSize();
  TIDE.Halftone.init($('#sea'));

  // 캔버스 타이틀에 쓰는 굵기(900)는 페이지 글자에 없어서 직접 불러와야 함
  var fontsReady = document.fonts
    ? Promise.all([document.fonts.load('900 100px "Big Shoulders Display"'), document.fonts.ready]).catch(function () {})
    : $.Deferred().resolve();
  function safeMasks() {
    try { buildMasks(); }
    catch (e) { report(e); }
  }
  $.when(fontsReady).then(safeMasks);
  setTimeout(function () { if (!TIDE.Masks.title()) safeMasks(); }, 3000);   // 폰트 대기가 끝나지 않는 환경 대비

  /* ---------- 인트로: 화면을 덮은 바다가 빠지며 타이틀이 드러남 ---------- */
  $.easing.ebb = function (p) {
    var c = 1.2;
    return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2);
  };
  $({ k: 0 }).delay(300).animate({ k: 1 }, {
    duration: TIDE.reduced ? 0 : 3000,
    easing: 'ebb',
    step: function (k) { TIDE.introK = k; },
    complete: function () { TIDE.introK = 1; }
  });
  setTimeout(function () { $body.addClass('is-ready'); }, TIDE.reduced ? 0 : 2300);

  /* ---------- 루프 ---------- */
  var errorShown = false;
  function report(e) {
    if (errorShown) return;
    errorShown = true;
    $('<p class="debug">').text('렌더 오류: ' + (e && e.message ? e.message : e) + ' / ' + navigator.userAgent).appendTo($stage);
  }
  window.addEventListener('error', function (e) { report(e.error || e.message); });

  function frame(now) {
    try {
      now = now || performance.now();
      if (TIDE.W < 2 || TIDE.H < 2) {                   // 처음에 크기를 못 읽었으면 다시 잼
        syncSize();
        if (TIDE.W >= 2) { TIDE.Halftone.rebuild(); buildMasks(); }
      }
      TIDE.prune(now);
      TIDE.Halftone.draw(now);
    } catch (e) {
      report(e);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- 입력: 마우스를 댄 자리로 파도가 밀려옴 ---------- */
  var last = { x: -999, y: -999, t: 0 };

  function waveAt(x, y, power) {
    var base = TIDE.Scene.targetShore(x / TIDE.W, performance.now() / 1000);
    var reach = Math.max(TIDE.H * 0.06, Math.min(TIDE.H * 0.5, y - base + TIDE.H * 0.06));
    TIDE.addWave(x, y, power, reach * Math.min(1.2, 0.8 + power * 0.25));
  }

  function local(pageX, pageY) {
    var off = $stage.offset();
    return { x: pageX - off.left, y: pageY - off.top };
  }

  function pointer(p) {
    var now = performance.now();
    var dist = Math.hypot(p.x - last.x, p.y - last.y);
    $cursor.css('transform', 'translate(' + p.x + 'px,' + p.y + 'px)');
    if (dist > TIDE.W * 0.035 || now - last.t > 300) {
      var speed = dist / Math.max(16, now - last.t) * 16;
      waveAt(p.x, p.y, Math.max(0.7, Math.min(1.4, speed / 12)));
      last = { x: p.x, y: p.y, t: now };
    }
  }

  $stage.on('mousemove', function (e) { pointer(local(e.pageX, e.pageY)); });
  $stage.on('mouseenter', function () { $cursor.addClass('is-on'); });
  $stage.on('mouseleave', function () { $cursor.removeClass('is-on'); });
  $stage.on('touchmove', function (e) {
    var t = e.originalEvent.touches[0];
    if (t) pointer(local(t.pageX, t.pageY));
  });
  $stage.on('mousedown', function (e) {           // 클릭: 큰 파도 + 커서 물결
    var p = local(e.pageX, e.pageY);
    waveAt(p.x, p.y, 1.8);
    $cursor.removeClass('is-pulse');
    void $cursor[0].offsetWidth;                  // 애니메이션 다시 시작
    $cursor.addClass('is-pulse');
  });

  /* ---------- 리사이즈 ---------- */
  var timer;
  $(window).on('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      syncSize();
      TIDE.Halftone.rebuild();
      safeMasks();
    }, 150);
  });
});
