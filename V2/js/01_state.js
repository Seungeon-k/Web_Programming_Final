/* =========================================================
   01_state.js — 공유 상태: 화면 크기, 인트로 진행도, 파도 목록
   ========================================================= */

window.TIDE = (function () {
  var state = {
    reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    W: 0, H: 0,
    introK: 0,        // 인트로: 화면을 덮은 바다가 빠지는 정도 0→1
    waves: []         // 마우스가 부른 파도 { x, y, t, power, reach, seed }
  };

  var LIFE = 3600;    // 밀려옴 → 빠짐 → 드러난 것이 마르기까지 (ms)

  state.addWave = function (x, y, power, reach) {
    state.waves.push({
      x: x, y: y, t: performance.now(), power: power, reach: reach,
      seed: Math.random() * 100                    // 파도마다 다른 물끝 모양
    });
    if (state.waves.length > 18) state.waves.shift();
  };

  state.prune = function (now) {
    while (state.waves.length && now - state.waves[0].t > LIFE) state.waves.shift();
  };

  state.LIFE = LIFE;
  return state;
})();
