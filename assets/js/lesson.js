// 본문의 용어(a.term)를 누르면 글 끝 용어 QnA의 설명을 창으로 띄웁니다. 읽던 자리는 그대로 남습니다.
(function () {
  if (!window.HTMLDialogElement) return;
  var dlg = document.createElement('dialog');
  dlg.className = 'concept-dlg';
  dlg.innerHTML = '<div class="cd-bar"><button type="button" class="cd-back">← 이전 용어</button><button type="button" class="cd-close">닫기 ✕</button></div><div class="cd-body prose" tabindex="-1"></div>';
  document.body.appendChild(dlg);
  var body = dlg.querySelector('.cd-body'), back = dlg.querySelector('.cd-back'), trail = [];
  function draw() {
    var src = document.getElementById(trail[trail.length - 1]);
    body.innerHTML = '';
    var t = document.createElement('p');
    t.className = 'cd-title'; t.textContent = src.querySelector('.cq').textContent;
    body.appendChild(t); body.appendChild(src.querySelector('.concept-b').cloneNode(true));
    dlg.setAttribute('aria-label', t.textContent);
    back.hidden = trail.length < 2; dlg.scrollTop = 0;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.term');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!document.getElementById(id)) return;
    e.preventDefault();
    if (!dlg.open) trail = [];
    if (trail[trail.length - 1] !== id) trail.push(id);
    draw();
    if (!dlg.open) dlg.showModal();
    body.focus({ preventScroll: true });
  });
  back.addEventListener('click', function () { trail.pop(); draw(); });
  dlg.querySelector('.cd-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
})();

// 강의 그림을 누르면 크게 봅니다. 작은 화면에서는 옆으로 밀어 가며 볼 수 있습니다.
(function () {
  if (!window.HTMLDialogElement) return;
  var dlg = document.createElement('dialog');
  dlg.className = 'fig-dlg';
  dlg.setAttribute('aria-label', '강의 그림 크게 보기');
  dlg.innerHTML = '<button type="button" class="fig-close">닫기 ✕</button><div class="fig-pan"><div class="fx-i"></div></div>';
  document.body.appendChild(dlg);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.fx-i');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    dlg.querySelector('.fx-i').innerHTML = a.innerHTML;
    dlg.showModal();
  });
  dlg.addEventListener('click', function (e) { if (!e.target.closest('.fx-i')) dlg.close(); });
})();
