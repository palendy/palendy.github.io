/* 토큰 사이 · 공부 메모
 * 본문 문장을 드래그하면 [메모 / 물어보기 / 반영 요청] 도구 막대가 뜹니다.
 * 메모는 jh의 비공개 GitHub 레포 이슈로 저장되고, 이 브라우저에 연결 정보가 없으면 아무것도 보이지 않습니다.
 * 연결은 /memo/ 페이지에서 합니다. 토큰은 이 브라우저의 localStorage에만 저장됩니다.
 */
(function () {
  'use strict';
  var CFG_KEY = 'tn-notes-cfg', LOCAL_KEY = 'tn-notes-local', CACHE_KEY = 'tn-notes-cache';
  var API = 'https://api.github.com';
  var MARK = '<!-- tn-note';
  var LABELS = { tn: ['0f766e', '토큰 사이 블로그 메모'], memo: ['c5def5', '내 정리'], ask: ['f9d0c4', '글에 반영 요청'], done: ['bfdadc', '글에 반영 끝'] };

  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function cfg() { return store(CFG_KEY); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  /* ---------- GitHub ---------- */
  function gh(path, opt) {
    var c = cfg(); opt = opt || {};
    var h = { 'Accept': 'application/vnd.github+json', 'Authorization': 'Bearer ' + c.token };
    if (opt.body) h['Content-Type'] = 'application/json';
    return fetch(API + path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined })
      .then(function (r) {
        if (r.status === 204) return null;
        return r.json().then(function (j) { if (!r.ok) { var e = new Error(j.message || r.status); e.status = r.status; throw e; } return j; });
      });
  }
  function encodeMeta(m) { return MARK + '\n' + JSON.stringify(m).replace(/</g, '\\u003c').replace(/>/g, '\\u003e') + '\n-->'; }
  function decodeIssue(is) {
    var b = is.body || '', i = b.indexOf(MARK); if (i < 0) return null;
    var j = b.indexOf('-->', i); if (j < 0) return null;
    try { var m = JSON.parse(b.slice(i + MARK.length, j)); } catch (e) { return null; }
    var labels = (is.labels || []).map(function (l) { return l.name; });
    m.id = 'gh-' + is.number; m.number = is.number; m.html_url = is.html_url;
    m.state = is.state; m.done = labels.indexOf('done') >= 0;
    return m;
  }
  function issueBody(n) {
    var page = location.origin + n.path;
    var lines = ['> ' + n.quote.replace(/\n+/g, ' '), ''];
    if (n.note) lines.push('**' + (n.kind === 'ask' ? '막힌 점' : '메모') + '**: ' + n.note, '');
    lines.push('— [' + n.title + (n.section ? ' · ' + n.section : '') + '](' + page + ')', '');
    var meta = {}; ['v', 'path', 'title', 'section', 'quote', 'prefix', 'suffix', 'kind', 'note', 'created'].forEach(function (k) { meta[k] = n[k]; });
    lines.push(encodeMeta(meta));
    return lines.join('\n');
  }
  function issueTitle(n) { var q = n.quote.replace(/\s+/g, ' '); return (n.kind === 'ask' ? '[반영 요청] ' : '[메모] ') + (q.length > 60 ? q.slice(0, 60) + '…' : q); }
  function fetchAll() {
    var c = cfg(), out = [], page = 1;
    function next() {
      return gh('/repos/' + c.repo + '/issues?labels=tn&state=all&per_page=100&page=' + page).then(function (arr) {
        arr.forEach(function (is) { if (!is.pull_request) { var n = decodeIssue(is); if (n) out.push(n); } });
        if (arr.length === 100 && page < 20) { page++; return next(); }
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(out)); } catch (e) {}
        return out;
      });
    }
    return next();
  }
  function createIssue(n) {
    var c = cfg();
    return gh('/repos/' + c.repo + '/issues', { method: 'POST', body: { title: issueTitle(n), body: issueBody(n), labels: ['tn', n.kind] } })
      .then(decodeIssue);
  }
  function updateIssue(n) { return gh('/repos/' + cfg().repo + '/issues/' + n.number, { method: 'PATCH', body: { body: issueBody(n) } }).then(decodeIssue); }
  function closeIssue(n) { return gh('/repos/' + cfg().repo + '/issues/' + n.number, { method: 'PATCH', body: { state: 'closed', state_reason: 'not_planned' } }); }
  function ensureLabels() {
    var c = cfg();
    return Promise.all(Object.keys(LABELS).map(function (k) {
      return gh('/repos/' + c.repo + '/labels', { method: 'POST', body: { name: k, color: LABELS[k][0], description: LABELS[k][1] } }).catch(function (e) { if (e.status !== 422) throw e; });
    }));
  }

  /* ---------- 로컬 대기열 (토큰이 없거나 오프라인일 때) ---------- */
  function localNotes() { return store(LOCAL_KEY) || []; }
  function saveLocal(arr) { store(LOCAL_KEY, arr); }
  function pushLocal() {
    var arr = localNotes(); if (!arr.length || !cfg() || !cfg().token) return Promise.resolve(0);
    var done = 0;
    return arr.reduce(function (p, n) {
      return p.then(function () { return createIssue(n).then(function () { done++; saveLocal(localNotes().filter(function (x) { return x.id !== n.id; })); }); });
    }, Promise.resolve()).then(function () { return done; });
  }

  /* ---------- 노출 ---------- */
  window.TokenNotes = { cfg: cfg, setCfg: function (c) { store(CFG_KEY, c); }, gh: gh, fetchAll: fetchAll, ensureLabels: ensureLabels, pushLocal: pushLocal, localNotes: localNotes };

  var C = cfg();
  var body = document.querySelector('.post-body');
  if (!C || !body) return;           // 연결하지 않은 방문자에게는 아무것도 보이지 않음
  var online = !!C.token;
  document.documentElement.classList.add('tn-on');

  /* ---------- 본문 텍스트 색인 ---------- */
  var SKIP = '.tn-ui, .orig-block, script, style, .anchor, .series-box, button';
  function textNodes() {
    var w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, { acceptNode: function (t) {
      var p = t.parentElement; return p && !p.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
    var out = [], pos = 0, t;
    while ((t = w.nextNode())) { out.push({ node: t, start: pos }); pos += t.nodeValue.length; }
    return out;
  }
  function fullText(nodes) { return nodes.map(function (x) { return x.node.nodeValue; }).join(''); }
  function offsetOf(nodes, node, off) {
    if (node.nodeType !== 3) {               // 요소 경계: 그 안/다음의 첫 텍스트 노드로
      var kid = node.childNodes[off] || null, w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      w.currentNode = kid || node; var t = kid && kid.nodeType === 3 ? kid : w.nextNode();
      for (var i = 0; i < nodes.length; i++) if (nodes[i].node === t) return nodes[i].start;
      return null;
    }
    for (var j = 0; j < nodes.length; j++) if (nodes[j].node === node) return nodes[j].start + off;
    return null;
  }
  function sectionAt(node) {
    var hs = body.querySelectorAll('h2, h3'), last = '';
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) last = hs[i].textContent.replace(/#$/, '').trim(); else break;
    }
    var d = node.parentElement && node.parentElement.closest('details.deep');
    if (d) { var s = d.querySelector('.deep-t'); if (s) last += ' › ' + s.textContent; }
    return last;
  }
  function locate(nodes, text, n) {
    var hits = [], i = text.indexOf(n.quote);
    while (i >= 0 && hits.length < 50) { hits.push(i); i = text.indexOf(n.quote, i + 1); }
    if (!hits.length) return -1;
    function score(at) {
      var s = 0, pre = text.slice(Math.max(0, at - n.prefix.length), at), suf = text.slice(at + n.quote.length, at + n.quote.length + n.suffix.length);
      for (var k = 1; k <= pre.length && pre[pre.length - k] === n.prefix[n.prefix.length - k]; k++) s++;
      for (k = 0; k < suf.length && suf[k] === n.suffix[k]; k++) s++;
      return s;
    }
    return hits.sort(function (a, b) { return score(b) - score(a); })[0];
  }
  function wrap(nodes, s, e, n) {
    var marks = [];
    nodes.forEach(function (x) {
      var a = x.start, b = a + x.node.nodeValue.length;
      if (b <= s || a >= e) return;
      var from = Math.max(s, a) - a, to = Math.min(e, b) - a, t = x.node;
      if (!t.nodeValue.slice(from, to).trim()) return;
      var r = document.createRange(); r.setStart(t, from); r.setEnd(t, to);
      var m = el('mark', 'tn-hl tn-' + n.kind + (n.done ? ' tn-done' : '')); m.dataset.id = n.id;
      try { r.surroundContents(m); marks.push(m); } catch (err) {}
    });
    return marks;
  }

  /* ---------- 상태 ---------- */
  var notes = [];            // 이 글의 메모
  var orphans = [];
  function here(n) { return n.path === location.pathname && n.state !== 'closed' || (n.path === location.pathname && n.done); }

  function render() {
    body.querySelectorAll('mark.tn-hl').forEach(function (m) { var p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize(); });
    orphans = [];
    notes.forEach(function (n) {
      var nodes = textNodes(), text = fullText(nodes), at = locate(nodes, text, n);
      if (at < 0) { orphans.push(n); n.marks = []; return; }
      n.marks = wrap(nodes, at, at + n.quote.length, n);
      if (!n.marks.length) orphans.push(n);
    });
    renderPanel();
  }

  /* ---------- UI: 도구 막대 ---------- */
  var bar = el('div', 'tn-ui tn-bar'); bar.hidden = true;
  [['memo', '메모'], ['ask-claude', '물어보기'], ['ask', '반영 요청']].forEach(function (b) {
    var btn = el('button', 'tn-btn', b[1]); btn.type = 'button'; btn.dataset.act = b[0]; bar.appendChild(btn);
  });
  document.body.appendChild(bar);
  var pending = null;

  function captureSelection() {
    var sel = getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    var r = sel.getRangeAt(0);
    if (!body.contains(r.commonAncestorContainer)) return null;
    var anc = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement;
    if (anc.closest(SKIP)) return null;
    var nodes = textNodes(), text = fullText(nodes);
    var s = offsetOf(nodes, r.startContainer, r.startOffset), e = offsetOf(nodes, r.endContainer, r.endOffset);
    if (s == null || e == null || e <= s) return null;
    while (s < e && /\s/.test(text[s])) s++; while (e > s && /\s/.test(text[e - 1])) e--;
    var quote = text.slice(s, e); if (quote.length < 2 || quote.length > 2000) return null;
    return { rect: r.getBoundingClientRect(), quote: quote, prefix: text.slice(Math.max(0, s - 32), s), suffix: text.slice(e, e + 32), section: sectionAt(r.startContainer) };
  }
  function showBar() {
    var p = captureSelection(); pending = p;
    if (!p) { bar.hidden = true; return; }
    bar.hidden = false;
    var top = window.scrollY + p.rect.top - bar.offsetHeight - 8;
    if (p.rect.top < bar.offsetHeight + 70) top = window.scrollY + p.rect.bottom + 8;
    var left = window.scrollX + p.rect.left + p.rect.width / 2 - bar.offsetWidth / 2;
    left = Math.max(8, Math.min(left, document.documentElement.clientWidth - bar.offsetWidth - 8));
    bar.style.top = top + 'px'; bar.style.left = left + 'px';
  }
  var selTimer;
  document.addEventListener('selectionchange', function () { clearTimeout(selTimer); selTimer = setTimeout(showBar, 250); });
  bar.addEventListener('mousedown', function (e) { e.preventDefault(); });
  bar.addEventListener('click', function (e) {
    var act = e.target.dataset && e.target.dataset.act; if (!act || !pending) return;
    var p = pending; bar.hidden = true;
    if (act === 'ask-claude') return askClaude(p);
    openEditor({ kind: act, quote: p.quote, prefix: p.prefix, suffix: p.suffix, section: p.section }, true);
  });

  /* ---------- 물어보기 ---------- */
  var postTitle = (document.querySelector('.post-title') || document).textContent.trim();
  function askClaude(p) {
    var q = '블로그 글 「' + postTitle + '」' + (p.section ? '의 "' + p.section + '" 부분' : '') + '을 공부하고 있어요. 아래 문장이 잘 이해되지 않아요.\n\n> ' +
      p.quote.replace(/\n+/g, ' ') + '\n\n처음 배우는 사람도 이해할 수 있게 쉽게 풀어 설명해 주세요. 필요한 배경 개념과 구체적인 예시도 들어 주세요.\n\n(글 주소: ' + location.origin + location.pathname + ')';
    var done = function () { toast('질문을 복사했어요. 새 Claude 채팅이 열려요. 입력창이 비어 있으면 붙여 넣으세요.'); };
    (navigator.clipboard ? navigator.clipboard.writeText(q).then(done, done) : Promise.resolve(done()));
    window.open('https://claude.ai/new?q=' + encodeURIComponent(q), '_blank', 'noopener');
  }

  /* ---------- 편집 팝오버 ---------- */
  var pop = el('div', 'tn-ui tn-pop'); pop.hidden = true; document.body.appendChild(pop);
  function closePop() { pop.hidden = true; pop.innerHTML = ''; }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closePop(); bar.hidden = true; } });

  function openEditor(n, isNew, anchorEl) {
    pop.innerHTML = '';
    var head = el('div', 'tn-pop-h', n.kind === 'ask' ? '글에 반영 요청' : '내 메모');
    var q = el('blockquote', 'tn-pop-q', n.quote.length > 220 ? n.quote.slice(0, 220) + '…' : n.quote);
    var ta = el('textarea', 'tn-pop-t'); ta.rows = 4; ta.value = n.note || '';
    ta.placeholder = n.kind === 'ask' ? '어디가 막혔는지 적어 두면 더 정확하게 풀어 드릴게요 (비워 둬도 돼요)' : '내 말로 정리해 두기';
    var row = el('div', 'tn-pop-row'), status = el('span', 'tn-pop-s');
    var save = el('button', 'tn-btn tn-primary', isNew ? '저장' : '수정 저장'); save.type = 'button';
    var cancel = el('button', 'tn-btn', isNew ? '취소' : '닫기'); cancel.type = 'button';
    row.append(status, cancel);
    if (!isNew) {
      if (n.html_url) { var a = el('a', 'tn-link', 'GitHub'); a.href = n.html_url; a.target = '_blank'; a.rel = 'noopener'; row.insertBefore(a, cancel); }
      var del = el('button', 'tn-btn tn-danger', '삭제'); del.type = 'button'; row.insertBefore(del, cancel);
      del.onclick = function () { removeNote(n).then(closePop); };
    }
    row.append(save);
    pop.append(head, q, ta, row);
    if (n.done) pop.insertBefore(el('div', 'tn-pop-done', '글에 반영된 메모입니다.'), q);
    pop.hidden = false;
    var r = anchorEl ? anchorEl.getBoundingClientRect() : (pending && pending.rect) || { top: 100, bottom: 120, left: 20, width: 0 };
    var top = window.scrollY + r.bottom + 10, left = window.scrollX + r.left;
    left = Math.max(8, Math.min(left, document.documentElement.clientWidth - pop.offsetWidth - 8));
    pop.style.top = top + 'px'; pop.style.left = left + 'px';
    ta.focus();
    cancel.onclick = closePop;
    save.onclick = function () {
      n.note = ta.value.trim(); save.disabled = true; status.textContent = '저장 중…';
      (isNew ? addNote(n) : editNote(n)).then(function () { closePop(); getSelection().removeAllRanges(); },
        function (err) { save.disabled = false; status.textContent = '실패: ' + err.message; });
    };
  }

  function addNote(n) {
    n.v = 1; n.path = location.pathname; n.title = postTitle; n.created = new Date().toISOString();
    var local = function () { n.id = 'local-' + Date.now(); n.local = true; var a = localNotes(); a.push(n); saveLocal(a); notes.push(n); render(); toast('이 브라우저에 임시 저장했어요. 연결되면 GitHub로 올라가요.'); };
    if (!online) { local(); return Promise.resolve(); }
    return createIssue(n).then(function (saved) { notes.push(saved); render(); toast(n.kind === 'ask' ? '반영 요청을 남겼어요.' : '메모를 저장했어요.'); },
      function (err) { if (err.status === 401 || err.status === 403 || err.status === 404) throw err; local(); });
  }
  function editNote(n) {
    if (n.local) { saveLocal(localNotes().map(function (x) { return x.id === n.id ? n : x; })); render(); return Promise.resolve(); }
    return updateIssue(n).then(function (saved) { Object.assign(n, saved); render(); toast('수정했어요.'); });
  }
  function removeNote(n) {
    var drop = function () { notes = notes.filter(function (x) { return x !== n; }); render(); };
    if (n.local) { saveLocal(localNotes().filter(function (x) { return x.id !== n.id; })); drop(); return Promise.resolve(); }
    return closeIssue(n).then(function () { drop(); toast('메모를 지웠어요(이슈를 닫았어요).'); }, function (e) { toast('삭제 실패: ' + e.message); });
  }

  body.addEventListener('click', function (e) {
    var m = e.target.closest && e.target.closest('mark.tn-hl'); if (!m) return;
    if (!getSelection().isCollapsed) return;
    var n = notes.filter(function (x) { return x.id === m.dataset.id; })[0]; if (n) openEditor(n, false, m);
  });

  /* ---------- 패널 ---------- */
  var fab = el('button', 'tn-ui tn-fab'); fab.type = 'button'; document.body.appendChild(fab);
  var panel = el('aside', 'tn-ui tn-panel'); panel.hidden = true; document.body.appendChild(panel);
  fab.onclick = function () { panel.hidden = !panel.hidden; };
  function openTo(n) {
    var m = n.marks && n.marks[0]; if (!m) return;
    for (var d = m.parentElement; d; d = d.parentElement) if (d.tagName === 'DETAILS') d.open = true;
    var step = m.closest('.step'), box = step && step.parentElement;
    if (box && box.classList.contains('stepper')) {   // deck.js 슬라이드 넘기기: 해당 단계의 점 버튼을 눌러 줍니다
      var k = Array.prototype.indexOf.call(box.querySelectorAll('.step'), step), dot = box.querySelectorAll('.step-dots button')[k];
      if (dot) dot.click();
    }
    m.scrollIntoView({ behavior: 'smooth', block: 'center' }); n.marks.forEach(function (x) { x.classList.add('tn-flash'); setTimeout(function () { x.classList.remove('tn-flash'); }, 1600); });
  }
  function renderPanel() {
    var cnt = notes.length;
    fab.textContent = '메모 ' + cnt + (online ? '' : ' · 오프라인');
    panel.innerHTML = '';
    var h = el('div', 'tn-panel-h'); h.append(el('b', null, '이 글의 메모')); var all = el('a', 'tn-link', '전체 보기'); all.href = '/memo/'; h.append(all);
    panel.append(h);
    if (!cnt) panel.append(el('p', 'tn-empty', '본문 문장을 드래그하면 메모를 남길 수 있어요.'));
    notes.slice().sort(function (a, b) { return (a.marks && a.marks[0] ? 0 : 1) - (b.marks && b.marks[0] ? 0 : 1); }).forEach(function (n) {
      var it = el('button', 'tn-item tn-' + n.kind + (n.done ? ' tn-done' : '')); it.type = 'button';
      it.append(el('span', 'tn-tag', n.done ? '반영됨' : n.kind === 'ask' ? '반영 요청' : '메모'));
      it.append(el('span', 'tn-q', n.quote.length > 80 ? n.quote.slice(0, 80) + '…' : n.quote));
      if (n.note) it.append(el('span', 'tn-n', n.note));
      if (orphans.indexOf(n) >= 0) it.append(el('span', 'tn-orphan', '글이 바뀌어 자리를 잃은 메모'));
      if (n.local) it.append(el('span', 'tn-orphan', '아직 GitHub에 안 올라감'));
      it.onclick = function () { if (orphans.indexOf(n) >= 0) openEditor(n, false, fab); else openTo(n); };
      panel.append(it);
    });
  }

  var toastEl = el('div', 'tn-ui tn-toast'); toastEl.hidden = true; document.body.appendChild(toastEl);
  var tt; function toast(s) { toastEl.textContent = s; toastEl.hidden = false; clearTimeout(tt); tt = setTimeout(function () { toastEl.hidden = true; }, 3500); }

  /* ---------- 시작 ---------- */
  function mine(arr) { return arr.filter(function (n) { return n.path === location.pathname && (n.state !== 'closed' || n.done); }); }
  var localHere = localNotes().filter(function (n) { return n.path === location.pathname; });
  var cached = null; try { cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
  notes = (cached ? mine(cached) : []).concat(localHere); render();
  if (online) {
    pushLocal().then(function (k) { if (k) toast('임시 저장한 메모 ' + k + '개를 GitHub로 올렸어요.'); return fetchAll(); })
      .then(function (arr) { notes = mine(arr).concat(localNotes().filter(function (n) { return n.path === location.pathname; })); render(); jump(); })
      .catch(function (e) { fab.textContent = '메모 · 연결 오류'; fab.title = e.message; });
  } else jump();
  function jump() { var m = /^#tn-(\d+)$/.exec(location.hash); if (m) { var n = notes.filter(function (x) { return x.number === +m[1]; })[0]; if (n) setTimeout(function () { openTo(n); }, 300); } }
})();
