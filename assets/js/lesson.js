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
