---
title: 공부 메모
permalink: /memo/
lead: 글을 읽다가 드래그해서 남긴 내 메모와 질문을 모아 보는 곳입니다. 이 브라우저에서 연결한 사람에게만 보입니다.
memo: true
noindex: true
sitemap: false
---

<form class="memo-form" id="memo-form" autocomplete="off" onsubmit="return false">
  <label>메모를 저장할 비공개 레포
    <input id="memo-repo" value="palendy/study-notes" spellcheck="false">
  </label>
  <label>GitHub 토큰 (fine-grained, 이 레포의 Issues 읽기·쓰기만)
    <input id="memo-token" type="password" placeholder="github_pat_…" spellcheck="false">
  </label>
  <div class="row">
    <button class="tn-btn tn-primary" type="button" id="memo-connect">연결 확인하고 저장</button>
    <button class="tn-btn" type="button" id="memo-local">토큰 없이 이 브라우저에만</button>
    <button class="tn-btn tn-danger" type="button" id="memo-off">연결 끊기</button>
  </div>
  <div class="memo-status" id="memo-status">아직 연결하지 않았어요.</div>
</form>

<div id="memo-list"></div>

## 쓰는 법

1. 글 본문에서 문장을 드래그하면 작은 막대가 뜹니다.
   - **메모**: 내 말로 정리해 둡니다. 비공개 레포에 이슈 하나로 저장됩니다.
   - **물어보기**: 그 문장과 글 정보를 담은 질문을 복사하고 새 Claude 채팅을 엽니다.
   - **반영 요청**: 글 자체가 헷갈리게 쓰였다고 표시합니다. 나중에 Claude에게 "반영 요청 정리해 줘"라고 하면 모아서 글을 고칩니다. 고친 메모는 초록색 "반영됨"으로 바뀝니다.
2. 남긴 문장은 형광펜으로 칠해지고, 누르면 다시 고치거나 지울 수 있습니다. 오른쪽 아래 **메모 N** 버튼에 그 글의 메모 목록이 있습니다.
3. 글이 바뀌어 원래 문장을 못 찾으면 목록에 "자리를 잃은 메모"로 남습니다. 지워지지는 않습니다.

## 토큰 만들기

[GitHub의 새 fine-grained 토큰 페이지](https://github.com/settings/personal-access-tokens/new)에서 이렇게 고릅니다.

- **Repository access**: *Only select repositories* → `study-notes` 하나만
- **Permissions → Repository permissions → Issues**: *Read and write* (Metadata 읽기는 자동으로 붙습니다)
- 만료일은 편한 대로 정하되, 만료되면 여기서 새 토큰으로 다시 연결하면 됩니다.

토큰은 이 브라우저의 저장소(localStorage)에만 들어가고 블로그 코드나 레포에는 올라가지 않습니다. 다른 기기에서도 쓰려면 그 기기에서 이 페이지를 열어 한 번 더 연결하세요. 권한을 레포 하나의 이슈로만 좁혀 두면, 혹시 토큰이 새더라도 그 메모 레포 말고는 건드릴 수 없습니다.

<script>
document.addEventListener('DOMContentLoaded', function () {
  var T = window.TokenNotes; if (!T) return;
  var $ = function (id) { return document.getElementById(id); };
  var st = $('memo-status'), list = $('memo-list');
  function say(s) { st.textContent = s; }
  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : s; return d.innerHTML; }
  var c = T.cfg();
  if (c) { $('memo-repo').value = c.repo || 'palendy/study-notes'; say(c.token ? '연결됨: ' + c.repo : '토큰 없이 이 브라우저에만 저장하는 중이에요.'); }

  $('memo-connect').onclick = function () {
    var repo = $('memo-repo').value.trim(), token = $('memo-token').value.trim() || (T.cfg() || {}).token;
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return say('레포 이름은 owner/name 모양이어야 해요.');
    if (!token) return say('토큰을 넣어 주세요.');
    var prev = T.cfg(); T.setCfg({ repo: repo, token: token }); say('확인 중…');
    T.gh('/repos/' + repo).then(function (r) {
      if (!r.private) say('주의: ' + repo + ' 는 공개 레포예요. 메모가 모두에게 보입니다. 비공개로 바꾸는 걸 권해요.');
      return T.ensureLabels();
    }).then(function () { return T.pushLocal(); }).then(function (k) {
      $('memo-token').value = '';
      if (!/주의/.test(st.textContent)) say('연결됨: ' + repo + (k ? ' · 임시 메모 ' + k + '개를 올렸어요.' : ''));
      load();
    }).catch(function (e) {
      T.setCfg(prev);
      say('연결 실패 (' + (e.status || '') + ' ' + e.message + '). ' + (e.status === 404 ? '레포 이름과 토큰의 레포 선택을 확인해 주세요.' : e.status === 401 ? '토큰이 틀렸거나 만료됐어요.' : e.status === 403 ? '토큰에 Issues 읽기·쓰기 권한이 있는지 확인해 주세요.' : ''));
    });
  };
  $('memo-local').onclick = function () { T.setCfg({ repo: $('memo-repo').value.trim(), token: '' }); say('토큰 없이 이 브라우저에만 저장해요. 나중에 토큰을 넣으면 그때 GitHub로 올라가요.'); load(); };
  $('memo-off').onclick = function () { T.setCfg(null); try { sessionStorage.removeItem('tn-notes-cache'); } catch (e) {} say('연결을 끊었어요. 이 브라우저에 남은 임시 메모는 그대로 있어요.'); list.innerHTML = ''; };

  function draw(arr) {
    if (!arr.length) { list.innerHTML = '<p class="muted">아직 남긴 메모가 없어요.</p>'; return; }
    var groups = {}, order = [];
    arr.forEach(function (n) { if (!groups[n.path]) { groups[n.path] = []; order.push(n.path); } groups[n.path].push(n); });
    list.innerHTML = '<h2>내 메모 ' + arr.length + '개</h2>' + order.map(function (p) {
      var g = groups[p];
      return '<section class="memo-group"><h3><a href="' + esc(p) + '">' + esc(g[0].title || p) + '</a></h3><ul class="memo-list">' + g.map(function (n) {
        var tag = n.done ? '반영됨' : n.kind === 'ask' ? '반영 요청' : '메모';
        var href = esc(p) + (n.number ? '#tn-' + n.number : '');
        return '<li><div class="q">“' + esc(n.quote.length > 160 ? n.quote.slice(0, 160) + '…' : n.quote) + '”</div>' + (n.note ? '<div class="n">' + esc(n.note) + '</div>' : '') +
          '<div class="meta"><span>' + tag + '</span>' + (n.section ? '<span>' + esc(n.section) + '</span>' : '') + '<span>' + esc((n.created || '').slice(0, 10)) + '</span>' +
          '<a class="tn-link" href="' + href + '">글에서 보기</a>' + (n.html_url ? '<a class="tn-link" href="' + esc(n.html_url) + '" target="_blank" rel="noopener">GitHub</a>' : '<span>이 브라우저에만 있음</span>') + '</div></li>';
      }).join('') + '</ul></section>';
    }).join('');
  }
  function load() {
    var c = T.cfg(); if (!c) return;
    var local = T.localNotes();
    if (!c.token) return draw(local);
    list.innerHTML = '<p class="muted">불러오는 중…</p>';
    T.fetchAll().then(function (arr) {
      draw(arr.filter(function (n) { return n.state !== 'closed' || n.done; }).sort(function (a, b) { return (b.created || '').localeCompare(a.created || ''); }).concat(local));
    }, function (e) { list.innerHTML = '<p class="muted">불러오기 실패: ' + esc(e.message) + '</p>'; });
  }
  load();
});
</script>
