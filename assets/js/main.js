(function () {
  // 다크 모드 토글
  var root = document.documentElement;
  var btn = document.querySelector('.theme-toggle');
  if (btn) btn.addEventListener('click', function () {
    var dark = root.getAttribute('data-theme') === 'dark' ||
      (!root.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
    var next = dark ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  // 모바일 메뉴
  var nt = document.querySelector('.nav-toggle'), nav = document.querySelector('.site-nav');
  if (nt) nt.addEventListener('click', function () {
    var open = nav.classList.toggle('open'); nt.setAttribute('aria-expanded', open);
  });

  // 목차 자동 생성 + 현재 위치 강조 + 제목 앵커
  var toc = document.getElementById('toc');
  var body = document.querySelector('.post-body');
  if (toc && body) {
    var hs = body.querySelectorAll('h2[id], h3[id]');
    if (!hs.length) { var a = document.querySelector('.toc'); if (a) a.remove(); }
    var links = [];
    hs.forEach(function (h) {
      var l = document.createElement('a');
      l.href = '#' + h.id; l.textContent = h.textContent; l.className = h.tagName.toLowerCase();
      toc.appendChild(l); links.push(l);
      var an = document.createElement('a'); an.href = '#' + h.id; an.className = 'anchor'; an.textContent = '#';
      an.setAttribute('aria-hidden', 'true'); h.appendChild(an);
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) links.forEach(function (l) { l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id); });
        });
      }, { rootMargin: '-80px 0px -70% 0px' });
      hs.forEach(function (h) { io.observe(h); });
    }
  }

  // 검색
  var input = document.getElementById('search-input');
  if (input && window.SEARCH_INDEX) {
    var out = document.getElementById('search-results'), data = [];
    fetch(window.SEARCH_INDEX).then(function (r) { return r.json(); }).then(function (d) { data = d; run(); });
    function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function run() {
      var q = input.value.trim().toLowerCase();
      var res = !q ? [] : data.filter(function (p) {
        return (p.title + ' ' + p.tags.join(' ') + ' ' + p.summary + ' ' + p.body).toLowerCase().indexOf(q) > -1;
      });
      out.innerHTML = res.map(function (p) {
        return '<li><time>' + esc(p.date) + '</time><a href="' + esc(p.url) + '">' + esc(p.title) + '</a></li>';
      }).join('') || (q ? '<li class="muted">결과가 없습니다.</li>' : '');
    }
    input.addEventListener('input', run);
  }
})();
