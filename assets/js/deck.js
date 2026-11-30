// 본문 중간의 "원본 슬라이드 p.X" — 넓은 화면에선 그 자리에 펼치고, 휴대폰에선 새 탭으로 엽니다.
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('.peek-btn');
  if (!a || window.matchMedia('(max-width: 700px)').matches) return;
  e.preventDefault();
  var box = a.parentNode, f = box.querySelector('iframe');
  if (f) { box.classList.toggle('open'); f.hidden = !box.classList.contains('open'); return; }
  f = document.createElement('iframe');
  f.className = 'peek-frame'; f.src = a.getAttribute('data-src'); f.title = a.textContent;
  box.appendChild(f); box.classList.add('open');
});

// 원본 슬라이드 PDF는 크기가 커서 버튼을 누를 때만 불러옵니다.
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.orig-load');
  if (!b) return;
  var wrap = b.parentNode, f = wrap.querySelector('iframe[data-src]');
  if (f) { f.src = f.getAttribute('data-src'); wrap.classList.add('loaded'); }
});
(function () {
  var deck = document.querySelector('.deck');
  if (!deck) return;
  var slides = Array.prototype.slice.call(deck.querySelectorAll('.slide'));
  var count = document.querySelector('.deck-count');
  var gridBtn = document.querySelector('[data-act="grid"]');
  var i = 0;
  var m = location.hash.match(/^#s(\d+)$/);
  if (m) i = Math.min(slides.length - 1, Math.max(0, parseInt(m[1], 10) - 1));

  function show(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle('on', k === i); });
    if (count) count.textContent = (i + 1) + ' / ' + slides.length;
  }
  function toggleGrid() {
    var on = deck.classList.toggle('grid');
    if (gridBtn) gridBtn.textContent = on ? '한 장씩 보기' : '펼쳐 보기';
  }
  function full() {
    if (deck.classList.contains('grid')) toggleGrid();
    if (document.fullscreenElement) document.exitFullscreen();
    else if (deck.requestFullscreen) deck.requestFullscreen();
  }
  document.querySelector('.deck-ctrl').addEventListener('click', function (e) {
    var act = e.target.getAttribute('data-act');
    if (act === 'prev') show(i - 1);
    if (act === 'next') show(i + 1);
    if (act === 'grid') toggleGrid();
    if (act === 'full') full();
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.closest('input, textarea')) return;
    var inDeck = document.fullscreenElement === deck || deck.contains(document.activeElement)
      || deck.getBoundingClientRect().top < window.innerHeight * 0.6 && deck.getBoundingClientRect().bottom > 120;
    if (!inDeck || deck.classList.contains('grid')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { show(i + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { show(i - 1); e.preventDefault(); }
    if (e.key === 'f' || e.key === 'F') full();
  });
  // swipe
  var x0 = null;
  deck.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  deck.addEventListener('touchend', function (e) {
    if (x0 === null || deck.classList.contains('grid')) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(dx < 0 ? i + 1 : i - 1);
    x0 = null;
  });
  show(i);
})();

// 깊이 보기 안의 슬라이드 단계 넘기기. JS가 없으면 모든 단계가 위아래로 펼쳐져 보입니다.
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.stepper'), function (box) {
    var steps = box.querySelectorAll('.step');
    if (steps.length < 2) return;
    box.classList.add('js'); box.tabIndex = 0;
    var i = 0, ctrl = document.createElement('div');
    ctrl.className = 'step-ctrl';
    ctrl.innerHTML = '<button type="button" data-d="-1">← 이전</button><span class="step-count"></span>' +
      '<button type="button" data-d="1">다음 →</button><span class="step-dots"></span>';
    box.insertBefore(ctrl, box.firstChild);
    var count = ctrl.querySelector('.step-count'), dots = ctrl.querySelector('.step-dots');
    var prev = ctrl.querySelector('[data-d="-1"]'), next = ctrl.querySelector('[data-d="1"]');
    Array.prototype.forEach.call(steps, function (s, k) {
      var b = document.createElement('button'); b.type = 'button';
      b.title = (k + 1) + '단계'; b.setAttribute('aria-label', b.title);
      b.addEventListener('click', function () { show(k); });
      dots.appendChild(b);
    });
    function show(n) {
      i = Math.max(0, Math.min(steps.length - 1, n));
      Array.prototype.forEach.call(steps, function (s, k) { s.classList.toggle('on', k === i); dots.children[k].classList.toggle('on', k === i); });
      count.textContent = (i + 1) + ' / ' + steps.length;
      prev.disabled = i === 0; next.disabled = i === steps.length - 1;
      var nx = steps[i + 1] && steps[i + 1].querySelector('img');   // 다음 장을 미리 받아 둡니다
      if (nx) nx.loading = 'eager';
    }
    ctrl.addEventListener('click', function (e) { var d = e.target.getAttribute('data-d'); if (d) show(i + +d); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { show(i + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { show(i - 1); e.preventDefault(); }
    });
    var x0 = null;
    box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(dx < 0 ? i + 1 : i - 1); x0 = null;
    });
    show(0);
  });
  // 긴 펼침 맨 아래의 "접기" 버튼: 접고 나서 요약 줄로 돌아갑니다
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.deep-close');
    if (!b) return;
    var d = b.closest('details'); d.open = false; d.scrollIntoView({ block: 'nearest' });
  });
})();
