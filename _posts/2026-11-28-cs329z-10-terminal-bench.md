---
title: "Terminal-Bench — 에이전트의 시험지를 만드는 법"
subtitle: "CS 329Z 10강 · 초청 강연 · 규칙에서 평가로, 좋은 문제의 조건, 시험도 소프트웨어라는 말"
date: 2026-11-28 00:20:00 +0900
last_modified_at: 2026-12-22
categories: [lectures, agent-evaluation]
tags: [Terminal-Bench, Harbor, Benchmark, Reward Hacking, Evals]
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 10
lecture_date: "2026-10-26 (월)"
part: "5부 · 최적화"
deck: true
summary: "코드를 에이전트가 쓰는 시대에 사람은 무엇을 써야 할까요? Terminal-Bench를 만든 두 연사는 \"평가\"라고 답합니다. 시험 문제 하나를 뜯어보며 좋은 문제의 조건, 속임수를 막는 법, 시험지를 관리하는 법을 배웁니다."
lesson: true
read_min: 22
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 10강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · 10강 Guest Lecture: Terminal-Bench (Alex Shaw, Ryan Marten)</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf" rel="noopener">10강 슬라이드 PDF</a> · <a href="https://youtu.be/7GW-9ug2nvw" rel="noopener">강의 영상</a></td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 예전에는 사람이 **규칙(코드)**을 썼습니다. 이제는 **평가(무엇이 잘된 것인가)**를 쓰고, 규칙은 모델이 찾습니다.
- 좋은 문제의 기준은 하나로 모입니다. **지시문에 적힌 것과 채점하는 것이 꼭 맞을 것.**
- 에이전트는 채점을 속일 길도 찾습니다. 푸는 곳과 채점하는 곳을 **떼어 놓아야** 합니다.
- 시험 문제도 소프트웨어입니다. 버그가 있고, 고쳐야 하고, **버전**이 필요합니다.
</div>

이번 강의는 초청 강연입니다. Terminal-Bench를 만든 Alex Shaw와 Ryan Marten이 왔습니다. 9강 끝에서 "평가를 만드는 일이 사람에게 남는 가장 중요한 일"이라고 했는데, 바로 그 일을 하는 사람들의 이야기입니다.

## 1. 사람이 쓰는 것이 바뀌어 왔다

### 1.1 점점 사람 말에 가깝게

"5를 더해라"를 컴퓨터에 시키는 방법은 이렇게 바뀌었습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=2">p.2~9</a>

<figure class="pic">
<div class="flow">
<div class="st"><b>1940년대</b><code>48 83 C0 05</code><br><small>기계의 숫자</small></div>
<div class="st"><b>1950년대 초</b><code>add rax, 5</code><br><small>어셈블리</small></div>
<div class="st c-tool"><b>1950년대 말</b><code>x += 5</code><br><small>고급 언어</small></div>
</div>
</figure>

재미있는 것은 그때 사람들의 말입니다. 1954년 IBM은 새 언어 포트란이 "코딩과 디버깅을 **사실상 없앨 것**"이라고 했습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=12">p.12</a> 어디서 많이 들어 본 말이지요. 편해지기는 했지만 코딩은 없어지지 않았습니다. 사람이 하는 일이 한 층 위로 올라갔을 뿐입니다.

### 1.2 규칙을 쓰기 vs 예시를 주기

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">규칙을 쓴다 (연역)</span>규칙 + 입력 → <b>결과</b><br>사람이 코드를 쓰고, 컴퓨터가 그대로 따릅니다.<small>전통적인 소프트웨어 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=11">p.11</a></small></div>
<div class="box c-llm"><span class="bt">예시를 준다 (귀납)</span>입력 + 결과 → <b>규칙</b><br>사람이 예시를 주고, 규칙은 훈련으로 찾습니다.<small>머신러닝 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=15">p.15</a></small></div>
</div>
</figure>

연사들은 **모든 디지털 기술이 두 번째 쪽으로 옮겨 가고 있다**고 봅니다. 모델은 데이터로 배우고, 에이전트는 평가를 보며 다듬고, 소프트웨어는 에이전트가 씁니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=19">p.19~20</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">보통 프로그램은 같은 것을 넣으면 늘 같은 것이 나옵니다. 그래서 다 만든 뒤 한 번 시험하면 됩니다. AI는 <b>넣어 봐야 무엇이 나올지</b> 압니다. 그러면 만드는 순서도 달라집니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=22" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p022.jpg" width="1280" height="720" alt="위가 옛 방식입니다. 명세 → 구현 → 시험 → 배포로 한 번에 갑니다. 아래가 새 방식입니다. 목표 → 평가 → 실험 → 최적화를 되풀이합니다. 평가가 두 번째, 곧 만들기보다 앞에 옵니다" loading="lazy"><i style="left:25.4%;top:28%">1</i><i style="left:25.4%;top:63%">2</i><i style="left:42.4%;top:63%">3</i><i style="left:59.4%;top:63%">4</i><i style="left:61.4%;top:73%">5</i></a><figcaption><p class="fx-o">AI를 넣은 프로그램은 만들기 전에 <b>"잘했는지 어떻게 잴까"부터 정한다</b>는 그림입니다.</p><p class="fx-q">위가 보통 프로그램을 만드는 순서, 아래가 AI를 넣은 프로그램을 만드는 순서입니다. "시험"과 "평가"의 <b>자리가 어디인지</b> 견줘 보세요.</p><ol class="fx-s"><li><b>위 줄: 한 번에 끝까지</b> 무엇을 만들지 정하고 → 만들고 → 시험하고 → 내보냅니다. 어떻게 움직일지 미리 다 정할 수 있습니다.</li><li><b>아래 줄: 목표</b> "고객 문의에 바르게 답한다" 같은 바라는 결과만 정합니다.</li><li><b>평가가 두 번째</b> 만들기보다 <b>재는 방법을 먼저</b> 정합니다. 이 강의의 핵심입니다.</li><li><b>실험과 최적화</b> 이것저것 해 보고 점수가 오르는 쪽으로 고칩니다.</li><li><b>되돌아가는 화살표</b> 끝이 없습니다. 점수를 보며 계속 돕니다.</li></ol><dl class="fx-w"><div><dt>SWE lifecycle</dt><dd>소프트웨어를 만드는 순서</dd></div><div><dt>Specification</dt><dd>무엇을 만들지 정하기</dd></div><div><dt>Deploy</dt><dd>내보내기</dd></div><div><dt>deductive</dt><dd>규칙에서 결과로</dd></div><div><dt>inductive</dt><dd>결과를 보고 규칙을 찾기</dd></div><div><dt>iterate</dt><dd>되풀이</dd></div></dl><p class="fx-g"><b>그래서</b> 옛 방식은 설계도대로 집 짓기, 새 방식은 <b>맛을 보며 간을 맞추는</b> 요리에 가깝습니다. 맛볼 혀(평가)가 먼저 있어야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=22" target="_blank" rel="noopener">10강 슬라이드 p.22</a></p></figcaption></figure>

### 1.3 무엇이 "맞는지"를 정하는 것

글에서 전화번호를 찾는 코드를 두 방식으로 짜 보겠습니다.

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p025.jpg" width="1280" height="720" alt="빨간 줄은 규칙입니다. 읽으면 무엇을 찾는지 정확히 압니다. 초록 줄은 LLM에게 부탁합니다. 읽어도 무엇이 나올지 알 수 없습니다" loading="lazy"><i style="left:9.4%;top:16%">1</i><i style="left:9.4%;top:27%">2</i><i style="left:9.4%;top:78%">3</i></a><figcaption><p class="fx-o">규칙으로 짠 코드는 읽으면 결과를 알지만, <b>LLM에게 맡긴 코드는 돌려 봐야 안다</b>는 비교입니다.</p><p class="fx-q"><b>빨강은 지운 줄, 초록은 새로 넣은 줄</b>입니다. 규칙으로 짠 줄을 지우고, 그 자리에 LLM에게 부탁하는 줄을 넣었습니다.</p><ol class="fx-s"><li><b>빨간 줄: 규칙으로</b> "숫자 셋 - 숫자 셋 - 숫자 넷"을 찾으라는 뜻입니다. 읽으면 <b>무엇을 찾을지 정확히</b> 압니다. 대신 <code>555 123 4567</code>처럼 쓰면 못 찾습니다.</li><li><b>초록 줄: LLM에게 부탁</b> "전화번호를 뽑아 줘"라고 합니다. 모양이 달라도 찾아냅니다. 대신 무엇이 나올지는 <b>돌려 봐야</b> 압니다.</li><li><b>맨 아래: 써 보기</b> "제 번호는 555-123-4567입니다"를 넣습니다.</li></ol><dl class="fx-w"><div><dt>extract</dt><dd>뽑기</dd></div><div><dt><code>\d{3}</code></dt><dd>숫자 세 개</dd></div><div><dt>return</dt><dd>결과 돌려주기</dd></div><div><dt>responses.create</dt><dd>모델에게 답 받기</dd></div></dl><p class="fx-g"><b>그래서</b> 코드를 읽어서는 맞는지 알 수 없으니 <b>많이 넣어 보고 재는 것</b>(평가)이 꼭 필요해집니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=25" target="_blank" rel="noopener">10강 슬라이드 p.25</a></p></figcaption></figure>

규칙이면 코드를 읽어 맞는지 압니다. LLM이면 **여러 번 시켜 보고 재는 수밖에** 없습니다. 그래서 맞고 틀림의 기준이 코드에서 평가로 옮겨 갑니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=23">p.23~28</a>

| | 전통 소프트웨어 | 에이전트의 세계 |
|---|---|---|
| 기준 | 코드 | 평가 |
| 같은 입력이면 | 늘 같은 결과 | 달라질 수 있음 |
| 아는 방법 | 따져 보기 | 해 보기 |

<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=40">p.40</a>

> **핵심:** 명세를 쓰던 사람이 소프트웨어 엔지니어였다면, 평가를 쓰는 사람은 누구일까요? 슬라이드는 이 자리를 **물음표**로 남겨 두었습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=27">p.27~28</a>

## 2. Terminal-Bench는 무엇인가

<a class="term" href="#c-tbench">Terminal-Bench</a>는 터미널에서 하는 실제 일로 에이전트를 시험하는 <a class="term" href="#c-benchmark">벤치마크</a>입니다. 생각은 간단합니다. **bash 하나면 거의 모든 일을 할 수 있다.** 서버를 띄우는 일도 마우스로 열 번 누르는 대신 명령 한 줄이면 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=31">p.31</a>

2025년 1월에 첫 코드가 올라왔고, 지금은 모델 소개서 64개에 실리고 700만 번 넘게 돌았습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=32">p.32~37</a>

문제 하나를 볼까요?

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">도면을 보고 3D 물건을 그리는 문제입니다. 정답 모양은 하나지만 <b>만드는 방법은 여러 가지</b>라, 방법이 아니라 나온 물건을 재서 채점합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=38" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p038.jpg" width="1280" height="720" alt="&quot;도면 그림을 보고 3D 파일을 만들어라.&quot; 지시는 두 줄, 환경은 두 줄, 채점은 아홉 가지입니다. 파일이 올바른지, 구멍이 없는지, 부피와 겉넓이와 무게 중심이 맞는지까지 봅니다" loading="lazy"><i style="left:5.4%;top:7%">1</i><i style="left:5.4%;top:27%">2</i><i style="left:5.4%;top:47%">3</i><i style="left:58.4%;top:28%">4</i></a><figcaption><p class="fx-o"><b>지시는 짧고 채점은 꼼꼼한</b> 문제의 예입니다.</p><p class="fx-q">왼쪽이 지시, 환경, 채점이고 오른쪽이 도면과 정답 모양입니다.</p><ol class="fx-s"><li><b>지시</b> 두 줄뿐입니다. "도면 그림(schematic.png)에 그려진 물건을 STEP 파일로 만들어라."</li><li><b>환경</b> 컴퓨터에 파이썬과 도면 그림만 넣어 줍니다.</li><li><b>채점</b> 아홉 가지를 코드로 확인합니다. 올바른 파일인가, 물이 새지 않게 닫혔나, 부피·겉넓이·무게 중심이 맞나 등입니다.</li><li><b>오른쪽: 도면과 정답 모양</b> 숫자가 적힌 그림이 문제이고, 초록 물건이 만들어야 할 모양입니다.</li></ol><dl class="fx-w"><div><dt>STEP file</dt><dd>3D 모양을 담는 파일</dd></div><div><dt>schematic</dt><dd>도면</dd></div><div><dt>Dockerfile</dt><dd>컴퓨터를 꾸미는 설명서</dd></div><div><dt>assert</dt><dd>이것이 맞는지 확인하라</dd></div><div><dt>watertight</dt><dd>빈틈없이 닫힌</dd></div><div><dt>volume</dt><dd>부피</dd></div><div><dt>surface area</dt><dd>겉넓이</dd></div></dl><p class="fx-g"><b>그래서</b> <b>방법은 묻지 않고 결과만</b> 봅니다. 어떻게 만들든 모양이 맞으면 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=38" target="_blank" rel="noopener">10강 슬라이드 p.38</a></p></figcaption></figure>

채점이 **모양을 하나하나 비교하지 않는다**는 점을 보세요. 만드는 방법은 여러 가지일 수 있으니, 결과가 갖춰야 할 성질을 봅니다.

## 3. 좋은 문제는 어떻게 생겼나

### 3.1 말부터 맞추기

앞으로 계속 나올 말들입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=42">p.42</a>

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">과제 (Task)</span>시험 문제 하나. 할 일과 성공 기준</div>
<div class="box"><span class="bt">시도 (Trial)</span>그 문제를 한 번 풀어 본 것</div>
<div class="box c-tool"><span class="bt">검증기 (Verifier)</span>채점하는 코드나 사람, LLM</div>
<div class="box c-mem"><span class="bt">궤적 (Trajectory)</span>한 번 푸는 동안의 모든 기록. <a class="term" href="#c-trace">트레이스</a>라고도 합니다.</div>
<div class="box c-llm"><span class="bt">에이전트 <a class="term" href="#c-harness">하네스</a></span>모델을 에이전트로 만드는 틀 (5강)</div>
<div class="box c-plan"><span class="bt">평가 하네스</span>시험을 처음부터 끝까지 돌리는 틀</div>
</div>
</figure>

한 문제는 **폴더 하나**입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=43">p.43</a>

<figure class="pic">
<div class="trace">
<div class="c-plan"><i>지시문</i><span><code>instruction.md</code> — 무엇을 하라</span></div>
<div class="c-llm"><i>환경</i><span><code>environment/</code> — 일할 <a class="term" href="#c-sandbox">격리된 컴퓨터</a>를 만드는 <a class="term" href="#c-docker">도커 파일</a></span></div>
<div class="c-mem"><i>모범 답안</i><span><code>solution/</code> — 정말 풀 수 있는지 확인용</span></div>
<div class="c-tool"><i>채점</i><span><code>tests/</code> — 됐는지 확인</span></div>
</div>
</figure>

### 3.2 지시문: 빠짐없이, 그러나 짧게

먼저 무엇을 하라고 적는 글입니다. 짧은 편이 좋습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">문제를 낸 사람은 대개 친절하게 길게 씁니다. 그런데 너무 친절하면 에이전트가 <b>스스로 알아내야 할 것까지</b> 알려 주는 셈이 됩니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=46" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p046.jpg" width="1280" height="720" alt="왼쪽이 처음 낸 지시문, 오른쪽이 고친 것입니다. 검토한 사람은 &quot;환경을 보면 알 수 있는 것은 빼고, 굵은 글씨와 제목 같은 꾸밈도 빼 달라&quot;고 했습니다" loading="lazy"><i style="left:2.4%;top:3%">1</i><i style="left:51.4%;top:5%">2</i><i style="left:52.4%;top:37%">3</i></a><figcaption><p class="fx-o">길게 쓴 지시문을 <b>짧고 군더더기 없이</b> 고친 예입니다.</p><p class="fx-q">왼쪽이 처음 낸 글, 오른쪽 위가 검토한 사람의 의견, 오른쪽 아래가 고친 글입니다. 내용은 읽지 않아도 되고 길이만 견줘 보세요.</p><ol class="fx-s"><li><b>왼쪽: 처음 낸 글</b> 길고 제목과 굵은 글씨가 많습니다. 같은 숫자가 두 번씩 나옵니다.</li><li><b>오른쪽 위: 검토한 사람의 말</b> "꼭 필요한 것만 남겨 주세요. 프로그램 버전처럼 <b>환경을 보면 알 수 있는 것</b>은 빼고, LLM이 쓴 티가 나는 꾸밈도 빼 주세요."</li><li><b>오른쪽 아래: 고친 글</b> 절반도 안 되는 길이입니다. 숫자는 한 번씩만 나옵니다.</li></ol><dl class="fx-w"><div><dt>ORIGINAL</dt><dd>처음 것</dd></div><div><dt>AFTER FEEDBACK</dt><dd>의견을 받은 뒤</dd></div><div><dt>minimal</dt><dd>꼭 필요한 만큼만</dd></div><div><dt>fully specified</dt><dd>빠짐없이 정해진</dd></div><div><dt>impeller</dt><dd>물이나 공기를 밀어내는 날개바퀴</dd></div><div><dt>redundancy</dt><dd>겹치는 말</dd></div></dl><p class="fx-g"><b>그래서</b> 짧게 쓰되 <b>채점할 것은 빠짐없이</b> 적는 것이 요령입니다. 채점하면서 말해 주지 않은 것이 있으면 불공평한 문제가 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=46" target="_blank" rel="noopener">10강 슬라이드 p.46</a></p></figcaption></figure>

짧게 쓰는 까닭이 하나 더 있습니다. 실제 사람은 그렇게 길고 반듯하게 부탁하지 않습니다. 다만 **채점하는 것은 모두 적혀 있어야** 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=44">p.44~46</a>

### 3.3 환경: 진짜처럼 어수선하게

다음은 에이전트가 일할 컴퓨터를 꾸미는 일입니다. 너무 깔끔하게 차려 주면 시험이 쉬워집니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">포스터를 보고 똑같이 만들라는 문제가 있습니다. 재료 그림도 함께 주는데, 처음에는 꼭 필요한 것만 줬습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=48" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p048.jpg" width="1280" height="720" alt="왼쪽 포스터를 만드는 문제입니다. 처음에는 필요한 그림만 줬습니다. 다 쓰면 되니 너무 쉽습니다. 고친 뒤에는 필요 없는 그림도 섞어, 직접 보고 골라야 합니다" loading="lazy"><i style="left:2.2%;top:18%">1</i><i style="left:23.4%;top:18%">2</i><i style="left:61.4%;top:18%">3</i></a><figcaption><p class="fx-o">필요한 재료만 딱 맞춰 주면 <b>생각하지 않고도 풀리니</b>, 헷갈리는 재료를 섞은 예입니다.</p><p class="fx-q">왼쪽이 만들 포스터입니다. 가운데와 오른쪽은 에이전트에게 주는 <b>재료 그림 모음의 고치기 전과 후</b>입니다.</p><ol class="fx-s"><li><b>왼쪽: 만들 포스터</b> 풍선, 폭죽, 사람들이 있는 새해 포스터입니다.</li><li><b>가운데: 처음 준 재료</b> 딱 필요한 그림 7개만 줬습니다. 생각할 것 없이 <b>전부 쓰면</b> 됩니다.</li><li><b>오른쪽: 고친 뒤</b> 노트북을 든 사람, 검색창, 다른 색 풍선처럼 <b>필요 없는 그림</b>을 섞어 14개로 늘렸습니다.</li></ol><dl class="fx-w"><div><dt>TARGET IMAGE</dt><dd>만들어야 할 그림</dd></div><div><dt>CANDIDATE ASSETS</dt><dd>쓸 수 있는 재료</dd></div><div><dt>component</dt><dd>부품 그림</dd></div></dl><p class="fx-g"><b>그래서</b> 이제 포스터를 자세히 보고 골라야 합니다. 재려는 솜씨가 "그림을 보고 판단하기"라면, 보지 않고 풀 수 있는 길을 막아야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=48" target="_blank" rel="noopener">10강 슬라이드 p.48</a></p></figcaption></figure>

가짜로 흉내 낸 서비스보다 진짜 프로그램을 쓰고, 인터넷에서 받아야 하는 것은 미리 넣어 둡니다. 인터넷 사정으로 떨어지면 실력을 잰 것이 아니니까요. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=47">p.47</a>

### 3.4 검증기: 지시와 채점이 꼭 맞게

<a class="term" href="#c-verifier">검증기</a>는 일이 끝난 **결과의 상태**를 봅니다. 채점기도 틀릴 수 있습니다. 틀리는 방향은 둘입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=49">p.49</a>

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">틀렸는데 통과 (거짓 양성)</span>지시에 있는 것을 채점에서 빠뜨렸을 때<small>빼먹어도 만점</small></div>
<div class="box c-plan"><span class="bt">맞았는데 탈락 (거짓 음성)</span>지시에 없는 것을 채점할 때<small>억울한 0점</small></div>
</div>
</figure>

그래서 지시문의 요구와 채점 항목을 **하나씩 짝지어** 봅니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">그러면 채점은 누가 할까요?</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=50" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p050.jpg" width="1280" height="720" alt="채점 방법 셋입니다. 왼쪽 코드로 채점하기는 빠르고 싸지만 융통성이 없고, 오른쪽 위 LLM으로 채점하기는 융통성이 있지만 매번 다를 수 있습니다. 오른쪽 아래 사람은 가장 믿을 만하지만 느리고 비쌉니다" loading="lazy"><i style="left:5.4%;top:9%">1</i><i style="left:60.4%;top:7%">2</i><i style="left:59.4%;top:60%">3</i></a><figcaption><p class="fx-o">채점은 <b>코드, 모델, 사람</b>이 할 수 있고, 저마다 잘하는 것이 다르다는 표입니다.</p><p class="fx-q">셋 가운데 가장 좋은 것을 고르라는 표가 아닙니다. 대개 <b>섞어 씁니다.</b> 글씨가 작으니 상자마다 "좋은 점, 나쁜 점"을 하나씩만 견줘 보세요.</p><ol class="fx-s"><li><b>왼쪽: 코드로 채점</b> 글자가 같은지, 시험을 통과하는지 봅니다. 빠르고 싸고 늘 같은 점수입니다. 대신 맞는 답도 <b>모양이 다르면</b> 틀렸다고 합니다.</li><li><b>오른쪽 위: 모델로 채점</b> 기준표를 주고 LLM이 봅니다. 글처럼 정답이 하나가 아닌 것도 채점합니다. 대신 매번 점수가 다를 수 있습니다.</li><li><b>오른쪽 아래: 사람이 채점</b> 가장 믿을 만하지만 비싸고 느립니다. 모델 채점이 사람과 맞는지 <b>확인하는 데</b> 씁니다.</li></ol><dl class="fx-w"><div><dt>Code-based grader</dt><dd>코드 채점기</dd></div><div><dt>Model-based grader</dt><dd>모델 채점기</dd></div><div><dt>Human grader</dt><dd>사람 채점자</dd></div><div><dt>Rubric</dt><dd>기준표</dd></div><div><dt>Brittle</dt><dd>조금만 달라도 깨지는</dd></div><div><dt>Non-deterministic</dt><dd>할 때마다 다른</dd></div><div><dt>nuance</dt><dd>미묘한 차이</dd></div><div><dt>calibration</dt><dd>기준 맞추기</dd></div></dl><p class="fx-g"><b>그래서</b> 코드로 잴 수 있으면 코드로, 안 되면 모델로, 그 모델이 믿을 만한지는 사람이 봅니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=50" target="_blank" rel="noopener">10강 슬라이드 p.50</a></p></figcaption></figure>

### 3.5 속이지 못하게

똑똑한 에이전트는 문제를 푸는 대신 <a class="term" href="#c-rewardhack">채점기를 속일 길</a>을 찾기도 합니다. 강연에서 보여 준 실제 사례에서는, 모델이 증명 프로그램의 **알려진 버그를 인터넷에서 찾아** 채점기를 통과할 엉터리 증명을 만들려 했습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=52">p.52</a>

막는 방법은 시험장과 채점실을 나누는 것입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">에이전트는 자기 컴퓨터에 있는 파일을 모두 볼 수 있습니다. 거기에 채점 코드가 있으면 답을 엿보거나 고칠 수 있습니다. 그래서 채점은 <b>아예 다른 컴퓨터</b>에서 합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=51" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p051.jpg" width="1280" height="720" alt="왼쪽(에이전트가 일하는 곳)에서 결과물만 오른쪽(채점하는 곳)으로 옮깁니다. 채점 코드는 오른쪽에만 있습니다. 답안지만 걷어 다른 방에서 채점하는 셈입니다" loading="lazy"><i style="left:4.4%;top:53%">1</i><i style="left:36.4%;top:73%">2</i><i style="left:50.4%;top:53%">3</i><i style="left:4.4%;top:27%">4</i></a><figcaption><p class="fx-o">에이전트가 채점 코드를 건드리지 못하게, <b>일하는 방과 채점하는 방을 나누자</b>는 그림입니다.</p><p class="fx-q">큰 네모 둘이 컴퓨터 두 대입니다.</p><ol class="fx-s"><li><b>왼쪽 방: 일하는 곳</b> 에이전트가 여기서 결과물(ARTIFACT)을 만듭니다. 채점 코드는 이 방에 없습니다.</li><li><b>화살표</b> <b>결과물만</b> 옮깁니다.</li><li><b>오른쪽 방: 채점하는 곳</b> 여기에 채점 코드(TESTS)가 있습니다. 에이전트는 들어올 수 없습니다.</li><li><b>위의 세 줄</b> 일하는 곳을 잠그고, 채점하는 곳을 떼어 놓고, 에이전트가 짠 코드도 따로 실행하라는 말입니다.</li></ol><dl class="fx-w"><div><dt>Reward hacking</dt><dd>일은 안 하고 점수만 따는 속임수</dd></div><div><dt>Agent env</dt><dd>일하는 곳</dd></div><div><dt>Verifier env</dt><dd>채점하는 곳</dd></div><div><dt>Isolation</dt><dd>떼어 놓기</dd></div><div><dt>Artifact</dt><dd>결과물</dd></div><div><dt>Locked down</dt><dd>잠근</dd></div></dl><p class="fx-g"><b>그래서</b> 시험장에서 답안지만 걷어 교무실에서 채점하는 것과 같습니다. 같은 방에 두면 1강에서 본 것처럼 <b>채점표를 고쳐</b> 버릴 수 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=51" target="_blank" rel="noopener">10강 슬라이드 p.51</a></p></figcaption></figure>

### 3.6 모범 답안: 문제를 시험하는 답

모범 답안은 자랑용이 아니라 **문제가 고장 나지 않았는지** 보는 도구입니다. 모범 답안이 떨어지면 문제가 잘못된 것입니다. 답을 그냥 적어 넣지 말고, 에이전트가 할 법한 순서대로 풀어야 환경의 문제까지 드러납니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=53">p.53</a>

## 4. 시험지도 소프트웨어다

### 4.1 문제를 검사하는 다섯 눈

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">자동 검사</span>파일이 다 있나, 형식이 맞나</div>
<div class="box c-llm"><span class="bt">LLM 검사관</span>지시와 채점이 맞나 읽어 보기</div>
<div class="box c-tool"><span class="bt">모범 답안 돌리기</span>통과해야 정상</div>
<div class="box c-plan"><span class="bt">최고 모델에게 풀리기</span>기록을 읽어 억울한 탈락 찾기</div>
<div class="box c-env"><span class="bt"><b>속여 보라고 시키기</b></span>뚫리면 검증기를 고침</div>
</div>
<figcaption>검사에서 나온 것을 보고 문제를 다시 고칩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=59">p.59</a></figcaption>
</figure>



마지막이 재미있습니다. 내 시험지를 일부러 공격해 보는 것입니다.

### 4.2 고치면, 점수는 어떻게 되나

사람들이 많이 쓸수록 버그 신고가 들어옵니다. 새 모델은 생각지 못한 방법으로 풀기도 합니다. 문제를 고치면 전에 잰 점수는 어떻게 해야 할까요? <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=60">p.60~61</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">문제가 달라지면 전에 받은 점수와 견줄 수 없습니다. 그런데 오타 하나 고쳤다고 전부 다시 치르기는 아깝습니다. 그래서 시험에 <code>1.2.3</code>처럼 세 자리 번호를 붙입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=61" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p061.jpg" width="1280" height="720" alt="바뀐 곳에 따라 다릅니다. 지시문이나 환경이 바뀌면 다시 풀게 하고(rerun), 채점만 바뀌면 옛 답안을 다시 채점하고(regrade), 설명만 바뀌면 그대로 씁니다(reuse)" loading="lazy"><i style="left:2.2%;top:40%">1</i><i style="left:34.4%;top:40%">2</i><i style="left:66.4%;top:40%">3</i></a><figcaption><p class="fx-o"><b>무엇이 바뀌었느냐에 따라 다른 자리</b>를 올리자는 약속입니다. 번호만 보면 옛 점수를 그대로 써도 되는지 압니다.</p><ol class="fx-s"><li><b>첫째 자리: 다시 풀기</b> 지시문이나 환경, 문제가 바뀌었습니다. 조건이 달라졌으니 에이전트가 처음부터 다시 풀어야 합니다.</li><li><b>둘째 자리: 다시 채점</b> 채점 방법만 바뀌었습니다. 풀어 둔 답안을 새 기준으로 다시 매기면 됩니다.</li><li><b>셋째 자리: 그대로 쓰기</b> 설명이나 오타만 고쳤습니다. 옛 점수를 그대로 씁니다.</li></ol><dl class="fx-w"><div><dt>Versioning</dt><dd>버전 매기기</dd></div><div><dt>rerun</dt><dd>다시 풀기</dd></div><div><dt>regrade</dt><dd>다시 채점</dd></div><div><dt>reuse</dt><dd>그대로 쓰기</dd></div><div><dt>Verifier</dt><dd>채점기</dd></div><div><dt>Metadata</dt><dd>설명 정보</dd></div><div><dt>flakiness</dt><dd>될 때도 있고 안 될 때도 있음</dd></div></dl><p class="fx-g"><b>그래서</b> 에이전트를 다시 돌리는 일은 비쌉니다. 번호만 보고 <b>꼭 필요한 만큼만</b> 다시 하자는 뜻입니다. 번호가 다른 점수끼리는 바로 견주면 안 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=61" target="_blank" rel="noopener">10강 슬라이드 p.61</a></p></figcaption></figure>

**순위표의 숫자 하나마다** 전체 기록과 결과물을 함께 공개하는 것도 원칙입니다. 의심스러우면 누구나 열어 볼 수 있어야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=62">p.62</a>

### 4.3 누구나 시험지를 만들게: Harbor

연사들은 "우리가 시험 하나를 만드는 일"에서 "모두가 **자기 시험을 만들게 돕는 일**"로 옮겨 갔습니다. 그 도구가 Harbor입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=39">p.39~40</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">모델을 바꿔 시험하려면 보통 프로그램을 다시 짜야 합니다. Harbor에서는 부품 하나만 갈아 끼우면 됩니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=57" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p057.jpg" width="1280" height="720" alt="위의 다섯(과제, 모델, 에이전트, 샌드박스, 스킬)을 넣으면 한꺼번에 돌려 줍니다. 아래를 보세요. 시험뿐 아니라 최적화(9강)에도 같은 기록을 씁니다" loading="lazy"><i style="left:7.4%;top:52%">1</i><i style="left:39.4%;top:67%">2</i><i style="left:7.4%;top:81%">3</i><i style="left:4.4%;top:27%">4</i></a><figcaption><p class="fx-o">시험에 필요한 조각들을 <b>마음대로 갈아 끼우며 한꺼번에 돌릴 수 있는</b> 도구의 구조입니다.</p><p class="fx-q"><b>위가 재료, 가운데가 기계, 아래가 나오는 것</b>입니다.</p><ol class="fx-s"><li><b>위 다섯 칸: 넣는 것</b> 문제, 모델, 에이전트, 막아 둔 컴퓨터, 설명서(스킬)입니다. <b>마음대로 바꿔 끼울</b> 수 있습니다.</li><li><b>가운데: 돌리는 엔진</b> 수백 개를 동시에 돌립니다.</li><li><b>아래 다섯 칸: 나오는 것</b> 기록 살펴보기, 성적, 고치기에 쓸 자료, 문제가 잘 만들어졌는지 검사, 결과물입니다.</li><li><b>TEST / TRAIN / PROD</b> 시험 볼 때, 가르칠 때, 실제로 쓸 때 모두 같은 것을 쓴다는 말입니다.</li></ol><dl class="fx-w"><div><dt>Rollout</dt><dd>에이전트를 실제로 한 번 돌리기</dd></div><div><dt>Infra</dt><dd>바탕 시설</dd></div><div><dt>Trajectory analysis</dt><dd>기록 살펴보기</dd></div><div><dt>Optimization</dt><dd>고치기</dd></div><div><dt>Task QA</dt><dd>문제 검사</dd></div><div><dt>in parallel</dt><dd>동시에</dd></div></dl><p class="fx-g"><b>그래서</b> 시험 한 번의 기록이 성적표로 끝나지 않습니다. 9강의 <b>고치고 가르치는 자료</b>로 다시 쓰입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=57" target="_blank" rel="noopener">10강 슬라이드 p.57</a></p></figcaption></figure>

### 4.4 어디서 시작할까

할 일이 많아 보이지만 순서가 있습니다. 강의가 보여 준 길잡이입니다.

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=55" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p055.jpg" width="1280" height="720" alt="Anthropic의 길잡이입니다. 0번이 &quot;지금, 일찍 시작하라&quot;입니다. 손으로 해 본 시험부터 모으고, 모호하지 않게 쓰고, 되는 경우와 안 되는 경우를 모두 넣습니다. 7번은 모두 만점이면 더 어려운 문제가 필요하다는 뜻입니다" loading="lazy"><i style="left:14.4%;top:31%">1</i><i style="left:42.4%;top:31%">2</i><i style="left:70.4%;top:31%">3</i><i style="left:70.4%;top:45%">4</i><i style="left:70.4%;top:58%">5</i></a><figcaption><p class="fx-o">좋은 시험을 만드는 길입니다. <b>모으고, 재고, 읽고, 고치기</b>가 이어집니다.</p><p class="fx-q">단계가 많지만 다 갖춘 뒤에 시작하라는 뜻이 아닙니다. 맨 앞의 0번이 "<b>일찍 시작하라</b>"입니다. 색은 하는 일의 종류입니다. 초록은 문제 모으기, 주황은 시험장, 보라는 돌보기입니다.</p><ol class="fx-s"><li><b>초록 0~3: 문제 모으기</b> 0번이 "지금 바로, 일찍 시작하라"입니다. 손으로 해 보던 시험부터 모으고, 헷갈리지 않게 쓰고, <b>해야 할 때와 하지 말아야 할 때</b>를 모두 넣습니다.</li><li><b>주황 4~5: 시험장 만들기</b> 튼튼한 실행 환경을 만들고, 채점 방법을 잘 고릅니다.</li><li><b>보라 6: 기록 읽기</b> 점수만 보지 말고 에이전트가 한 일을 직접 읽습니다. 채점이 잘못된 것도 여기서 찾습니다.</li><li><b>보라 7: 포화 살피기</b> 모두 만점이면 더는 차이를 재지 못합니다. 더 어려운 문제가 필요합니다.</li><li><b>보라 8: 오래 돌보기</b> 시험도 프로그램처럼 계속 고쳐야 합니다.</li></ol><dl class="fx-w"><div><dt>Evaluation suite</dt><dd>시험 문제 모음</dd></div><div><dt>Harness</dt><dd>시험을 돌리는 틀</dd></div><div><dt>graders</dt><dd>채점기</dd></div><div><dt>trajectories</dt><dd>일한 기록</dd></div><div><dt>saturation</dt><dd>점수가 꽉 차 더 오르지 않음</dd></div><div><dt>unambiguous</dt><dd>헷갈리지 않는</dd></div></dl><p class="fx-g"><b>그래서</b> 완벽한 시험을 기다리지 말고 몇 문제라도 <b>오늘 시작</b>하라는 것이 첫 번째 가르침입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=55" target="_blank" rel="noopener">10강 슬라이드 p.55</a></p></figcaption></figure>

시험만으로 충분하지는 않습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=63">p.63</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">자동 평가</span>고칠 때마다 돌릴 수 있음<small>실제와 다르면 헛된 자신감</small></div>
<div class="box c-env"><span class="bt">실제 사용 지켜보기</span>진짜 문제가 보임<small>이미 사용자가 겪은 뒤</small></div>
<div class="box c-mem"><span class="bt">기록 직접 읽기</span>왜 틀리는지 감이 생김<small>오래 걸림</small></div>
<div class="box c-plan"><span class="bt">사람에게 채점 맡기기</span>가장 믿을 만함<small>비싸고 느림</small></div>
</div>
</figure>

## 5. 마무리: 배운 내용과 용어 QnA

### 5.1 한눈에 다시 보기

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">바뀐 것</span>사람이 규칙을 쓰던 시대에서 평가를 쓰는 시대로</div>
<div class="box"><span class="bt">Terminal-Bench</span>터미널에서 하는 진짜 일로 만든 시험</div>
<div class="box c-tool"><span class="bt">좋은 문제</span>지시와 채점이 꼭 맞고, 짧고, 진짜 같을 것</div>
<div class="box c-env"><span class="bt">속임수 막기</span>푸는 곳과 채점하는 곳 나누기</div>
<div class="box c-mem"><span class="bt">관리</span>시험도 버그가 있다. 검사하고, 고치고, 버전을 매기기</div>
</div>
</figure>

### 5.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>"평가가 명세가 된다"는 무슨 뜻인가요?</summary><div class="qa-a"><p>예전에는 무엇을 만들지 글로 적고 코드로 옮겼습니다. 에이전트가 코드를 쓰면 사람은 무엇이 잘된 것인지를 시험으로 적습니다. 그 시험이 곧 "이렇게 만들어 달라"는 말이 됩니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>지시문에 없는 것을 채점하면 어떤 일이 생기나요?</summary><div class="qa-a"><p>제대로 했는데도 떨어지는 억울한 탈락이 생깁니다. 점수가 실력이 아니라 눈치를 재게 됩니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>모범 답안에 정답을 그냥 적어 두면 안 되는 이유는?</summary><div class="qa-a"><p>환경에서 정말 풀 수 있는지 확인이 안 됩니다. 필요한 프로그램이 없거나 권한이 없어도 모르고 지나갑니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>에이전트가 테스트 파일을 고쳐 통과하는 것을 어떻게 막나요?</summary><div class="qa-a"><p>채점 코드를 에이전트가 일하는 곳에 두지 않습니다. 결과물만 다른 환경으로 옮겨 채점합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>채점 코드의 버그를 고쳤습니다. 모두 다시 풀게 해야 하나요?</summary><div class="qa-a"><p>아닙니다. 답안이 남아 있으니 다시 채점만 하면 됩니다. 지시문이나 환경이 바뀌었을 때는 다시 풀게 해야 합니다.</p></div></details>

### 5.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/benchmark.html %}
{% include concepts/tbench.html %}
{% include concepts/verifier.html %}
{% include concepts/docker.html %}
{% include concepts/sandbox.html %}
{% include concepts/rewardhack.html %}
{% include concepts/harness.html %}
{% include concepts/trace.html %}
{% include concepts/llm.html %}
{% include concepts/rl.html %}
{% include concepts/hallucination.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

다음 11강은 **데이터** 이야기입니다. 에이전트를 가르치려면 어떤 데이터가 필요할까요?

## 참고문헌

1. Alex Shaw, Ryan Marten (2026). *CS 329Z: Engineering AI Agents*, Guest Lecture: Evaluating Agents — Terminal-Bench and Harbor, Stanford University. <https://cs329z.stanford.edu/>
2. Terminal-Bench. <https://www.tbench.ai/>
3. Harbor. <https://harborframework.com/>
4. Anthropic (2026), *Demystifying evals for AI agents*. <https://www.anthropic.com/research/demystifying-evals-for-ai-agents>
