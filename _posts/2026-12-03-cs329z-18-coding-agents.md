---
title: "코딩 에이전트 — 자동 완성에서 스스로 고치는 개발자까지"
subtitle: "CS 329Z 18강 · 코드 쓰는 기계 70년, 채점이 바뀐 세 번의 깨달음, 도구가 두꺼워졌다 다시 얇아지기까지"
date: 2026-12-03 09:00:00 +0900
last_modified_at: 2026-12-22
categories: [lectures, coding-agents]
tags: [Coding Agents, SWE-agent, SWE-bench, HumanEval, InterCode, ACI, Terminal-Bench]
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 18
lecture_date: "2026-11-30 (월)"
part: "9부 · 코딩 에이전트와 능동형 에이전트"
deck: true
summary: "코딩 에이전트는 지금 가장 널리 쓰이는 에이전트입니다. 컴파일러에서 시작한 70년 역사를 짧게 훑고, 시험과 에이전트가 서로를 끌어올리며 여기까지 온 길을 따라갑니다."
lesson: true
read_min: 25
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 18강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · 18강 Coding & Software Agents</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf" rel="noopener">18강 슬라이드 PDF</a></td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 코딩 에이전트는 어려운 말이 아닙니다. **<a class="term" href="#c-react">ReAct</a> + 터미널**입니다. 명령을 쓰고, 결과를 읽고, 다시 씁니다.
- 채점은 "정답 코드와 비슷한가"에서 **"돌려 보니 되는가"**로 바뀌었습니다.
- 모델이 쓰기 좋은 도구를 쥐여 주자, 같은 모델의 점수가 약 10배가 됐습니다.
- 모델이 더 똑똑해지자 그 도구들은 덜 필요해졌습니다. 이제 **코드 100줄**짜리 에이전트로도 됩니다.
</div>

이 수업의 거의 모든 것이 여기 모입니다. 도구(4강), 하네스(5강), 설계(6강), 훈련(11강), 시험(13강)이 모두 나옵니다.

## 1. 코딩 에이전트란

컴퓨터에 명령을 내리고 그 결과를 읽으며 코드를 만드는 에이전트입니다.

컴퓨터에 명령을 내리고 그 결과를 읽으며 코드를 만드는 에이전트입니다.

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=6" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p006.jpg" width="1280" height="720" alt="1강에서 본 고리입니다. 모델이 행동하고, 세상이 답하고, 다시 행동합니다. 여기서 세상이 터미널이고 행동이 명령어이면 코딩 에이전트입니다" loading="lazy"><i style="left:40.4%;top:44%">1</i><i style="left:63.4%;top:59%">2</i><i style="left:44.4%;top:66%">3</i><i style="left:27.4%;top:59%">4</i></a><figcaption><p class="fx-o">1강에서 본 에이전트의 고리입니다. <b>세상 자리에 컴퓨터</b>를, <b>행동 자리에 명령어</b>를 넣으면 코딩 에이전트가 됩니다.</p><p class="fx-q">위의 모델에서 시작해 오른쪽 화살표로 내려갔다가 왼쪽 화살표로 올라옵니다. 이 바퀴가 되풀이됩니다.</p><ol class="fx-s"><li><b>위: 언어 모델</b> 지금까지 본 것을 읽고 다음에 할 일을 정합니다.</li><li><b>오른쪽 화살표: 행동</b> 파일 열기, 코드 고치기, 시험 돌리기 같은 명령입니다.</li><li><b>아래: 세상</b> 여기서는 터미널과 파일들입니다.</li><li><b>왼쪽 화살표: 관찰</b> 명령의 결과입니다. "시험 3개 실패"처럼 글로 돌아옵니다.</li></ol><dl class="fx-w"><div><dt>Language Agent</dt><dd>언어 모델로 움직이는 에이전트</dd></div><div><dt>Actions</dt><dd>행동</dd></div><div><dt>Observations</dt><dd>관찰</dd></div><div><dt>Environment</dt><dd>세상, 환경</dd></div></dl><p class="fx-g"><b>그래서</b> 코딩이 특히 잘 맞는 까닭은 결과가 <b>글로, 곧바로</b> 돌아오기 때문입니다. 틀리면 컴퓨터가 바로 알려 줍니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=6" target="_blank" rel="noopener">18강 슬라이드 p.6</a></p></figcaption></figure>

<figure class="pic">
<div class="trace">
<div class="c-llm"><i>명령</i><span><code>ls -la</code></span></div>
<div class="c-tool"><i>결과</i><span>폴더에 README.md, assets, executable이 있다</span></div>
<div class="c-llm"><i>명령</i><span><code>cat README.md</code></span></div>
<div class="c-tool"><i>결과</i><span>이 프로그램은 …</span></div>
<div class="c-llm"><i>명령</i><span>코드를 고치고 테스트를 돌린다</span></div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=7">p.7~11</a></figcaption>
</figure>


## 2. 코드를 쓰는 기계 70년

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">컴퓨터에게 일을 시키려면 원래 할 일을 한 줄 한 줄 써야 했습니다. 더 쉽게 시키려는 노력이 70년 동안 이어졌습니다. 그 방법들을 한 장에 모았습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=13" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p013.jpg" width="1280" height="720" alt="아래에서 위로 갈수록 사람이 편해집니다. 어떻게 할지 다 쓰기(코드) → 무엇인지 증명식으로 쓰기 → 예시 보여 주기 → 그냥 말하기" loading="lazy"><i style="left:9.4%;top:75%">1</i><i style="left:9.4%;top:62%">2</i><i style="left:9.4%;top:48%">3</i><i style="left:9.4%;top:34%">4</i><i style="left:68.4%;top:32%">5</i></a><figcaption><p class="fx-o">컴퓨터에게 부탁하는 방법이 "<b>어떻게</b> 할지 쓰기"에서 "<b>무엇을</b> 바라는지 말하기"로 옮겨 왔습니다.</p><p class="fx-q">가로는 연도입니다. 맨 아래가 가장 품이 드는 방법이고, 위로 갈수록 부탁이 쉬워집니다. 아래에서 위로 읽으세요.</p><ol class="fx-s"><li><b>맨 아래: 코드로 시키기</b> "<b>어떻게</b> 할지"를 한 줄 한 줄 다 씁니다. 1957년 포트란이 시작입니다.</li><li><b>그 위: 수학식으로 시키기</b> 바라는 것을 엄밀한 식으로 적으면 기계가 증명하며 프로그램을 만듭니다.</li><li><b>그 위: 예시로 시키기</b> "이걸 넣으면 이게 나와야 해"를 보여 줍니다. 엑셀의 빠른 채우기(FlashFill)가 그 예입니다.</li><li><b>맨 위: 말로 시키기</b> "짝수 자리의 홀수를 더해 줘." 2021년 HumanEval이 빨간 점입니다.</li><li><b>점선: 2012년</b> "코드도 사람의 말처럼 뻔한 데가 많다"는 발견입니다. 언어 모델로 코드를 쓸 길이 열렸습니다.</li></ol><dl class="fx-w"><div><dt>Natural language</dt><dd>사람의 말</dd></div><div><dt>Examples & tests</dt><dd>예시와 시험</dd></div><div><dt>Formal spec</dt><dd>엄밀한 식</dd></div><div><dt>you write the how</dt><dd>방법을 씀</dd></div><div><dt>you say the what</dt><dd>바라는 것을 말함</dd></div><div><dt>symbolic / neural</dt><dd>규칙으로 / 신경망으로</dd></div></dl><p class="fx-g"><b>그래서</b> 맨 위의 "말로 시키기"가 오늘의 코딩 에이전트로 이어집니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=13" target="_blank" rel="noopener">18강 슬라이드 p.13</a></p></figcaption></figure>

<ul class="timeline">
  <li class="era"><span class="when">1950년대</span><span class="era-name">컴파일러</span><span class="why">사람이 쓴 식을 기계어로 바꿔 줌. 그때는 이것이 "자동 프로그래밍"이었습니다<br><b>막힌 곳:</b> 사람이 순서를 다 써야 함</span></li>
  <li class="era"><span class="when">1960년대~</span><span class="era-name">예시로 만들기</span><span class="why">입력과 출력 짝을 주면 맞는 프로그램을 찾아 줌<br><b>막힌 곳:</b> 찾을 곳이 너무 넓음</span></li>
  <li class="era"><span class="when">1980년대</span><span class="era-name">증명으로 만들기</span><span class="why">엄밀한 조건에서 한 걸음씩 이끌어 냄. 틀릴 수 없음<br><b>막힌 곳:</b> 조건 쓰기가 코드 쓰기만큼 어려움</span></li>
  <li class="era"><span class="when">2010년대</span><span class="era-name">말처럼 배우기</span><span class="why">코드도 사람 말처럼 되풀이되니 통계로 배우자<br><b>막힌 곳:</b> 짧은 조각만 됨</span></li>
  <li class="era"><span class="when">2020년~</span><span class="era-name">큰 언어 모델</span><span class="why">말로 부탁하면 코드를 씀<br><b>막힌 곳:</b> 맞는지 어떻게 재지?</span></li>
</ul>

## 3. 세 번의 깨달음: 채점이 바뀌다

### 3.1 비슷한 코드가 맞는 코드는 아니다

예전에는 정답 코드와 **글자가 얼마나 겹치는지**로 채점했습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">그렇게 재면 무엇이 잘못될까요? 1부터 n까지 곱하는 함수를 두 모델이 썼다고 해 봅시다. 정답 코드와 견줘 <b>비슷한 정도</b>를 재고, <b>실제로 돌려도</b> 봅니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=29" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p029.jpg" width="1280" height="720" alt="왼쪽이 정답입니다. 가운데는 모양이 달라 비슷함 23점이지만 돌리면 맞고, 오른쪽은 한 글자만 달라 86점이지만 돌리면 틀립니다" loading="lazy"><i style="left:10.4%;top:32%">1</i><i style="left:35.4%;top:32%">2</i><i style="left:60.4%;top:32%">3</i><i style="left:35.4%;top:68%">4</i><i style="left:35.4%;top:83%">5</i></a><figcaption><p class="fx-o">정답과 덜 비슷한 코드가 맞고, <b>더 비슷한 코드가 틀렸습니다.</b></p><p class="fx-q">왼쪽이 정답, 나머지 둘이 후보입니다. 후보마다 아래의 비슷함 점수와 돌린 결과를 함께 보세요.</p><ol class="fx-s"><li><b>왼쪽: 정답 코드</b> 차례대로 곱해 나갑니다.</li><li><b>가운데: 후보 A</b> 자기를 다시 부르는 방식이라 모양이 전혀 다릅니다.</li><li><b>오른쪽: 후보 B</b> 정답과 거의 같은데 붉은 줄에서 "+1"이 빠졌습니다. 마지막 수를 곱하지 않습니다.</li><li><b>비슷함 점수(파란 막대)</b> A는 23점, B는 86점입니다. 이 점수라면 B가 이깁니다.</li><li><b>실제로 돌린 결과</b> 5를 넣으면 120이 나와야 합니다. <b>A는 맞고 B는 24가 나와 틀립니다.</b></li></ol><dl class="fx-w"><div><dt>Reference</dt><dd>정답 코드</dd></div><div><dt>Candidate</dt><dd>후보</dd></div><div><dt>BLEU</dt><dd>글이 얼마나 비슷한지 재는 점수</dd></div><div><dt>Run tests</dt><dd>시험 돌리기</dd></div><div><dt>PASS / FAIL</dt><dd>합격 / 불합격</dd></div><div><dt>off-by-one</dt><dd>하나 차이로 틀림</dd></div><div><dt>factorial</dt><dd>1부터 n까지 곱하기</dd></div></dl><p class="fx-g"><b>그래서</b> 영어 번역은 비슷하면 대체로 맞지만, 코드는 <b>한 글자</b>로 틀립니다. 그래서 돌려 봐야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=29" target="_blank" rel="noopener">18강 슬라이드 p.29</a></p></figcaption></figure>

그래서 2021년 <a class="term" href="#c-humaneval">HumanEval</a>은 코드를 **실행해서** 채점했습니다. 문제 164개와 테스트입니다. 한 번에 맞힌 비율은 28.8%, 백 번 중 한 번이라도 맞힌 비율은 72.3%였습니다. <a class="term" href="#c-passk">pass@k</a>가 여기서 나왔습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=30">p.30~33</a>

### 3.2 코딩은 주고받는 일이다

사람은 코드를 한 번에 완성하지 않습니다. 쓰고, 돌리고, 고칩니다. 모델에게도 그렇게 하게 했습니다(InterCode, 2023).

<figure class="pic">
<p class="lab">터미널 과제를 풀어낸 비율, GPT-4</p>
<div class="bars">
<div><span>한 번에 답하기</span><span class="tr"><span style="width:56.7%"></span></span><span class="v">34.0%</span></div>
<div class="hot"><span>돌려 보며 다시 하기</span><span class="tr"><span style="width:80.8%"></span></span><span class="v">48.5%</span></div>
</div>
<figcaption>시험한 모델이 모두 좋아졌습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=40">p.40</a></figcaption>
</figure>

### 3.3 진짜 일은 훨씬 어렵다

HumanEval은 개발자의 일이라기보다 **면접 문제**였습니다.

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">면접 문제</span>함수 하나, 답도 짧음</div>
<div class="box c-hot"><span class="bt">진짜 일</span>파일 수천 개<br>어디가 문제인지 모름<br>함수끼리 얽혀 있음<br>고치는 방법이 여럿</div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=43">p.43~44</a></figcaption>
</figure>

그래서 진짜 버그로 만든 시험이 **SWE-bench**입니다. 16강에서 자세히 봤습니다. 처음 점수는 4%도 안 됐습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=45">p.45~49</a>

| | 2020년 | 2024년 |
|---|---|---|
| 일하는 법 | 말을 듣고 바로 코드를 씀 | 터미널에서 돌려 보며 만듦 |
| 채점 | 정답과 비슷한가 | 숨긴 테스트를 통과하나 |

<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=50">p.50</a>

## 4. 에이전트가 자라 온 길

### 4.1 왜 터미널만 주면 안 됐나

처음 방법은 <a class="term" href="#c-rag">RAG</a>였습니다. 관련 파일을 찾아 주고 고치게 했습니다. 다음으로 터미널을 줬는데 모델이 헤맸습니다. 터미널은 사람에게 맞춘 도구이기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=53">p.53~55</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">어디서 헤맸을까요? PVSystem이라는 코드 덩어리가 어느 파일에 있는지 찾는 일을 보겠습니다. 찾는 도구를 세 가지로 바꿔 가며 시켰습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=59" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p059.jpg" width="1280" height="720" alt="같은 버그를 세 가지 도구로 찾는 모습입니다. 왼쪽(터미널만)은 폴더를 하나씩 뒤지며 헤매고, 가운데는 결과를 끝도 없이 넘깁니다. 오른쪽은 &quot;딱 하나 나왔습니다&quot;라고 짧게 알려 주니 바로 찾아갑니다" loading="lazy"><i style="left:5.4%;top:38%">1</i><i style="left:34.4%;top:38%">2</i><i style="left:63.4%;top:38%">3</i></a><figcaption><p class="fx-o">같은 것을 찾는데도 <b>결과를 어떻게 보여 주느냐</b>에 따라 걸음 수가 크게 달라집니다.</p><p class="fx-q">세 칸이 도구 세 가지입니다. 칸마다 원하는 파일을 열기까지 <b>몇 번이나 명령했는지</b> 견줘 보세요.</p><ol class="fx-s"><li><b>왼쪽 빨강: 터미널만</b> 폴더를 열고, 들어가고, 또 엽니다. 같은 일을 되풀이합니다.</li><li><b>가운데 주황: 찾기 1판</b> "15개 중 1번째"를 보여 줍니다. 다음, 다음을 누르며 <b>끝까지 다 넘겨 봅니다.</b></li><li><b>오른쪽 초록: 찾기 2판</b> "<b>하나 찾았습니다</b>, 여기입니다." 곧바로 파일을 엽니다. 너무 많으면 더 좁혀 찾으라고 알려 줍니다.</li></ol><dl class="fx-w"><div><dt>Search V1 / V2</dt><dd>찾기 도구 1판 / 2판</dd></div><div><dt>matches</dt><dd>찾은 것</dd></div><div><dt>next</dt><dd>다음</dd></div><div><dt>exhausted</dt><dd>다 볼 때까지</dd></div><div><dt>retry</dt><dd>다시 해 보기</dd></div><div><dt>class</dt><dd>관련 기능을 묶은 코드 덩어리</dd></div></dl><p class="fx-g"><b>그래서</b> 사람은 결과 15개를 훑어 넘기지만 모델은 하나하나 다 읽습니다. 그래서 <b>한 번에 짧게</b> 보여 주는 편이 낫습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=59" target="_blank" rel="noopener">18강 슬라이드 p.59</a></p></figcaption></figure>

사람과 모델은 불편한 곳이 다릅니다.

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">모델이 힘든 것</span>긴 출력에 파묻힘<br>마우스와 화면을 못 씀<br>한번 실수하면 줄줄이 틀림</div>
<div class="box c-tool"><span class="bt">그래서 해 준 것</span>짧게 간추린 검색 결과<br>한 번에 100줄씩 보기<br>문법이 틀리면 저장을 막음<br>지난 실수는 기록에서 지움</div>
</div>
</figure>

이것이 2024년의 **SWE-agent**이고, 이런 층을 <a class="term" href="#c-aci">에이전트-컴퓨터 인터페이스</a>라고 합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">이번에는 고치는 도구입니다. 그리스 문자를 읽지 못하는 같은 버그를 세 가지 환경에서 고치게 했습니다. <b>터미널만</b> 준 경우, <b>고치기 명령</b>을 준 경우, 거기에 <b>형식 검사</b>까지 붙인 경우입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p058.jpg" width="1280" height="720" alt="왼쪽은 터미널로 고치다 여러 줄이 어긋난 줄 모릅니다. 가운데는 틀린 채 저장돼 되돌리기 어렵습니다. 오른쪽은 저장 전에 &quot;들여쓰기 오류입니다&quot;라고 알려 줍니다" loading="lazy"><i style="left:7.4%;top:38%">1</i><i style="left:52.4%;top:38%">2</i><i style="left:52.4%;top:53%">3</i><i style="left:73.4%;top:53%">4</i></a><figcaption><p class="fx-o">실수를 <b>저장하기 전에 알려 주는</b> 도구가 있을 때 에이전트가 빠져나오지 못하는 일이 줄어듭니다.</p><p class="fx-q">왼쪽이 터미널만 준 경우이고, 오른쪽이 고치기 명령을 준 경우입니다. 오른쪽은 다시 검사가 없는 것과 있는 것으로 나뉩니다.</p><ol class="fx-s"><li><b>왼쪽 빨강: 터미널만</b> 파일을 통째로 펼쳐 1,000줄 넘게 쏟아지고, 고친 뒤에는 아무 말이 없습니다. 됐는지 알 수 없어 헤맵니다.</li><li><b>위 회색: 고치기 전용 명령</b> "1055~1058줄을 이것으로 바꿔라"처럼 간단히 시킵니다.</li><li><b>주황: 검사 없음</b> 괄호가 어긋난 채 저장됩니다. 스스로 만든 실수에서 빠져나오기 어렵습니다.</li><li><b>초록: 검사 있음</b> "들여쓰기가 틀렸습니다. <b>바꾸지 않았으니</b> 다시 해 보세요." 저장하기 전에 막습니다.</li></ol><dl class="fx-w"><div><dt>Bash-Only</dt><dd>터미널만</dd></div><div><dt>Edit Function</dt><dd>고치기 도구</dd></div><div><dt>Linting</dt><dd>코드의 형식 실수를 찾는 검사</dd></div><div><dt>Failure Modes</dt><dd>실패하는 모습</dd></div><div><dt>Recovery</dt><dd>되돌리기</dd></div><div><dt>floods context</dt><dd>읽을 것이 넘침</dd></div></dl><p class="fx-g"><b>그래서</b> 맞춤법 검사기처럼 <b>실수한 그 자리에서</b> 알려 주는 것이 핵심입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=58" target="_blank" rel="noopener">18강 슬라이드 p.58</a></p></figcaption></figure>

<figure class="pic">
<p class="lab">SWE-bench를 풀어낸 비율, 같은 GPT-4 Turbo</p>
<div class="bars">
<div><span>파일 찾아 주기(RAG)</span><span class="tr"><span style="width:6.5%"></span></span><span class="v">1.3%</span></div>
<div class="hot"><span>SWE-agent</span><span class="tr"><span style="width:62.4%"></span></span><span class="v">12.5%</span></div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=61">p.61</a></figcaption>
</figure>

### 4.2 도구 하나하나의 값

점수가 열 배로 뛴 까닭은 어느 도구 덕분일까요?

점수가 열 배로 뛴 까닭은 어느 도구 덕분일까요?

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">도구마다 정말 도움이 되는지 확인하려고 <b>하나씩만 빼거나 바꿔</b> 다시 시험을 봤습니다. 모델은 그대로입니다. 다 갖췄을 때의 점수가 18.0입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=62" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p062.jpg" width="1280" height="720" alt="도구를 하나씩 바꾸면 점수가 어떻게 되는지 봤습니다. 노란 얼굴이 고른 설계(18.0)입니다. 가운데 Search를 보세요. 나쁜 검색(12.0)은 검색이 없는 것(15.7)보다 못합니다" loading="lazy"><i style="left:7.4%;top:59%">1</i><i style="left:30.4%;top:59%">2</i><i style="left:52.4%;top:59%">3</i><i style="left:73.4%;top:59%">4</i></a><figcaption><p class="fx-o">도구는 있기만 하면 좋은 것이 아니라 <b>알맞게 만들어야</b> 점수가 오릅니다.</p><p class="fx-q">묶음 하나가 도구 하나입니다. <b>노란 얼굴</b>이 실제로 고른 설계이고, 빨간 숫자는 바꿨을 때 떨어진 점수입니다.</p><ol class="fx-s"><li><b>고치기 도구</b> 검사까지 있으면 18.0, 검사가 없으면 15.0, 도구 자체가 없으면 10.3입니다.</li><li><b>찾기 도구</b> 한 번에 요약하면 18.0입니다. 하나씩 넘기는 방식은 12.0으로 <b>아예 없는 것(15.7)보다 못합니다.</b></li><li><b>파일 보기</b> 100줄씩이 18.0입니다. 30줄은 좁고(14.3) 전체는 넘칩니다(12.7).</li><li><b>기억하는 양</b> 최근 결과 5개만 남기면 18.0, 전부 남기면 15.0입니다.</li></ol><dl class="fx-w"><div><dt>ablation</dt><dd>하나씩 빼거나 바꿔 보는 실험</dd></div><div><dt>Editor</dt><dd>고치기 도구</dd></div><div><dt>Iterative</dt><dd>하나씩 넘기기</dd></div><div><dt>File Viewer</dt><dd>파일 보기</dd></div><div><dt>Last 5 Obs.</dt><dd>최근 결과 5개</dd></div><div><dt>Full history</dt><dd>전부</dd></div><div><dt>w/o demo.</dt><dd>예시 없이</dd></div></dl><p class="fx-g"><b>그래서</b> 모델은 똑같은데 도구만으로 10점대와 18점이 갈립니다. "많이 보여 주기"가 답이 아니라 <b>알맞게 보여 주기</b>가 답입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=62" target="_blank" rel="noopener">18강 슬라이드 p.62</a></p></figcaption></figure>

도구는 많이 줄수록 좋은 것이 아닙니다. 4강에서 배운 것이 숫자로 나왔습니다.

### 4.3 여러 갈래

그 뒤로 버그를 고치는 방법이 여러 갈래로 나뉘었습니다.

그 뒤로 버그를 고치는 방법이 여러 갈래로 나뉘었습니다.

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">SWE-agent</span>모델이 매 걸음을 정함</div>
<div class="box c-plan"><span class="bt">Agentless</span>정하지 않음. 찾기 → 고치기 → 확인, 늘 같은 순서<small>훨씬 싼데 꽤 잘함</small></div>
<div class="box c-mem"><span class="bt">SWE-search</span>여러 길을 가 보고, 막히면 되돌아옴<small>더 비싸고 더 잘함</small></div>
<div class="box c-llm"><span class="bt">OpenHands</span>도구를 넓혀 웹도 쓰게<small>코딩 에이전트가 곧 만능 에이전트?</small></div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=66">p.66~69</a></figcaption>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">위에서 본 Agentless를 자세히 보겠습니다. 버그를 고치는 순서는 대개 비슷합니다. 그렇다면 모델이 매번 다음 할 일을 정하게 하지 말고, <b>순서를 사람이 정해 두자</b>는 생각입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=68" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p068.jpg" width="1280" height="720" alt="Agentless입니다. 위 파란 칸에서 고칠 곳을 좁히고, 아래에서 고친 코드 여럿을 만들어 테스트로 고릅니다. 에이전트 없이 순서만으로 겨룬 워크플로입니다" loading="lazy"><i style="left:55.4%;top:41%">1</i><i style="left:71.4%;top:62%">2</i><i style="left:55.4%;top:62%">3</i><i style="left:47.4%;top:70%">4</i></a><figcaption><p class="fx-o"><b>찾고, 고치고, 확인하는</b> 순서를 정해 두고 모델은 칸마다 일만 합니다.</p><p class="fx-q">오른쪽 그림의 색깔 칸을 번호대로 따라갑니다.</p><ol class="fx-s"><li><b>파랑: 고칠 곳 좁히기</b> 저장소에서 파일로, 파일에서 함수로, 함수에서 줄로 점점 좁힙니다.</li><li><b>보라: 고친 코드 만들기</b> 하나가 아니라 여러 개를 만듭니다.</li><li><b>초록: 골라내기</b> 버그를 일부러 일으키는 시험을 만들어 돌리고, 통과한 것 가운데 가장 나은 것을 고릅니다.</li><li><b>제출</b> 뽑힌 하나를 냅니다.</li></ol><dl class="fx-w"><div><dt>localize</dt><dd>고칠 곳 찾기</dd></div><div><dt>repair</dt><dd>고치기</dd></div><div><dt>validate</dt><dd>확인하기</dd></div><div><dt>Patch</dt><dd>고친 코드</dd></div><div><dt>Generate Reprod. Tests</dt><dd>버그를 다시 일으키는 시험 만들기</dd></div><div><dt>Filter & Rank</dt><dd>거르고 순위 매기기</dd></div><div><dt>at a fraction of the cost</dt><dd>훨씬 적은 돈으로</dd></div></dl><p class="fx-g"><b>그래서</b> 모델이 매번 "다음에 뭘 할까"를 고민하지 않습니다. 길이 뻔한 일이라면 <b>순서를 정해 두는 편</b>이 싸고 튼튼합니다. 1강의 워크플로입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=68" target="_blank" rel="noopener">18강 슬라이드 p.68</a></p></figcaption></figure>

그런데 2025년 중반이 되자 거의 모두 **에이전트 쪽**으로 모였습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=65">p.65</a>

### 4.4 다시 얇아지다

모델이 좋아지자, 정성 들여 만든 도구를 걷어 내도 되는지 다시 묻게 됐습니다.

모델이 좋아지자, 정성 들여 만든 도구를 걷어 내도 되는지 다시 묻게 됐습니다.

<figure class="pic">
<div class="flow">
<div class="st"><b>2023 InterCode</b>터미널만<br><small>헤맴</small></div>
<div class="st c-plan"><b>2024 SWE-agent</b>맞춤 도구<br><small>약 10배</small></div>
<div class="st c-tool"><b>2025 mini-SWE-agent</b>다시 터미널만<br><small><b>100줄</b>, 74% 넘음</small></div>
<div class="st hot"><b>2025 live-SWE-agent</b>필요한 도구를 스스로 만듦</div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">위에서 본 mini-SWE-agent를 만든 팀의 소개 화면입니다. 도구를 거의 다 걷어 내고 터미널 하나만 남겼습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=70" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p070.jpg" width="1280" height="720" alt="&quot;에이전트가 100배 단순해도 거의 똑같이 잘하면 어떨까?&quot; 파이썬 100줄짜리 에이전트가 SWE-bench Verified에서 74%를 넘었습니다" loading="lazy"><i style="left:7.9%;top:57%">1</i><i style="left:3.4%;top:81%">2</i><i style="left:49.9%;top:53.5%">3</i><i style="left:49.9%;top:60%">4</i></a><figcaption><p class="fx-o">파이썬 <b>100줄</b>짜리 단순한 에이전트가 두꺼운 에이전트와 비슷하게 잘합니다.</p><p class="fx-q">왼쪽에서는 던지는 질문을, 오른쪽에서는 크기와 성적을 보세요.</p><ol class="fx-s"><li><b>왼쪽 제목</b> "정말 쓸모 있는 100줄짜리 AI 에이전트"입니다.</li><li><b>왼쪽 맨 아래 물음</b> "에이전트가 <b>100배 단순해도</b> 거의 똑같이 잘하면 어떨까?"</li><li><b>오른쪽: 크기</b> 파이썬 100줄입니다. 특별한 도구 없이 터미널 명령만 씁니다.</li><li><b>오른쪽: 성적</b> SWE-bench Verified에서 74%가 넘습니다.</li></ol><dl class="fx-w"><div><dt>Widely adopted</dt><dd>널리 쓰임</dd></div><div><dt>Minimal</dt><dd>아주 작음</dd></div><div><dt>Performant</dt><dd>잘함</dd></div><div><dt>Deployable</dt><dd>어디서나 돌릴 수 있음</dd></div><div><dt>no fancy dependencies</dt><dd>딸린 것이 없음</dd></div><div><dt>scaffold</dt><dd>모델을 감싸는 프로그램</dd></div></dl><p class="fx-g"><b>그래서</b> 2024년에는 전용 도구가 점수를 크게 올렸습니다. 모델이 충분히 똑똑해지자 <b>그 도움이 덜 필요해졌습니다.</b> 도구의 값어치는 모델의 실력에 따라 달라집니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=70" target="_blank" rel="noopener">18강 슬라이드 p.70</a></p></figcaption></figure>

처음으로 돌아온 것 같지만 이유가 다릅니다. 두꺼운 도구로 일한 기록이 **훈련 자료가 되어** 모델 안으로 들어갔습니다. 돌봐 줄 일이 줄어든 것입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=73">p.73</a>

> **핵심:** 도구가 필요한 까닭은 모델의 약점입니다. 모델이 바뀌면 도구도 다시 봐야 합니다. 어제의 도움이 오늘의 짐이 될 수 있습니다.

## 5. 시험과 에이전트가 서로를 키운다

<figure class="pic">
<div class="flow">
<div class="st c-env"><b>어려운 시험</b>못하는 일을 찾음</div>
<div class="st c-plan"><b>비슷한 문제 대량으로</b>훈련장을 만듦</div>
<div class="st c-llm"><b>훈련</b>모델이 잘하게 됨</div>
<div class="st hot"><b>시험이 쉬워짐</b>더 어려운 시험으로</div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=75">p.75</a></figcaption>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">회사들은 새 모델을 발표할 때 시험 점수를 내세웁니다. Claude가 나올 때마다 <b>어떤 코딩 시험을 내세웠는지</b> 모아 보면 시험이 바뀌어 온 모습이 보입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=76" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p076.jpg" width="1280" height="720" alt="모델을 발표할 때 쓰인 시험들입니다. 앞의 둘은 1년 넘게 쓰였는데, 새 시험은 몇 달 만에 바뀌기도 합니다" loading="lazy"><i style="left:19.4%;top:44%">1</i><i style="left:13.4%;top:50%">2</i><i style="left:13.4%;top:56%">3</i><i style="left:13.4%;top:72%">4</i></a><figcaption><p class="fx-o">자랑하는 시험이 <b>점점 더 빨리</b> 바뀝니다.</p><p class="fx-q">한 줄이 시험 하나이고, 막대가 그 시험을 쓴 기간입니다. 흰 점은 발표 하나입니다. 위에서 아래로 갈수록 나중에 나온 시험입니다.</p><ol class="fx-s"><li><b>HumanEval</b> 2023년 중반부터 2024년 말까지 쓰였습니다. 모두 높은 점수를 받게 되자 물러났습니다.</li><li><b>SWE-bench Verified</b> 바로 그 자리를 이어받았습니다. 가장 긴 막대입니다.</li><li><b>터미널 벤치 1.0</b> 반년도 안 되어 2.0으로 바뀌었습니다.</li><li><b>아래쪽 짧은 막대들</b> 2026년에는 새 시험이 잇달아 나옵니다.</li></ol><dl class="fx-w"><div><dt>Verified</dt><dd>사람이 문제를 확인한</dd></div><div><dt>Multilingual</dt><dd>여러 프로그래밍 언어</dd></div><div><dt>Multimodal</dt><dd>그림도 보는</dd></div><div><dt>Pro</dt><dd>더 어려운</dd></div><div><dt>Claude, Sonnet, Opus</dt><dd>모델 이름</dd></div></dl><p class="fx-g"><b>그래서</b> 모델이 빨리 좋아질수록 <b>시험도 빨리 늙습니다.</b> 13강에서 본 '쓸모 있는 때'가 점점 짧아지는 셈입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=76" target="_blank" rel="noopener">18강 슬라이드 p.76</a></p></figcaption></figure>

지금의 시험은 **아직 못 재던 일**을 찾아갑니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=77">p.77~82</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">터미널 전체</span>Terminal-Bench: 저장소 밖의 온갖 일</div>
<div class="box c-llm"><span class="bt">모델이 모델을 훈련</span>MLE-bench, PaperBench, PostTrainBench</div>
<div class="box c-plan"><span class="bt">맨바닥에서 다 만들기</span>Commit0, NL2Repo, ProgramBench</div>
<div class="box c-env"><span class="bt">보안 구멍 찾기</span>CyBench, CyberGym</div>
<div class="box c-mem"><span class="bt">버그 스스로 찾기</span>SWE-sweep, SWEeper-bench</div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">마지막 칸의 '버그 스스로 찾기'를 보겠습니다. 지금까지의 시험은 "여기가 고장 났다"는 신고 글을 줬습니다. 이제는 <b>신고 없이 코드만</b> 줍니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=82" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p082.jpg" width="1280" height="720" alt="지금까지는 &quot;여기가 이상해요&quot;라는 신고가 있었습니다. 이제는 코드만 주고 무엇이 잘못됐는지부터 찾게 합니다. 16강의 시험에서 신고 글이 사라진 셈입니다" loading="lazy"><i style="left:43.4%;top:31%">1</i><i style="left:61.4%;top:31%">2</i><i style="left:78.4%;top:31%">3</i><i style="left:50.4%;top:68%">4</i><i style="left:70.4%;top:68%">5</i></a><figcaption><p class="fx-o">고치기만 하던 에이전트에게 <b>무엇이 고장 났는지 찾는 일</b>까지 맡기는 시험입니다.</p><p class="fx-q">위쪽 그림이 시험이 돌아가는 순서입니다. 아래의 두 고리는 그것이 왜 필요한지, 지금까지와 앞으로를 견준 것입니다.</p><ol class="fx-s"><li><b>코드만 줌</b> 신고 글이 없습니다.</li><li><b>돌아다니며 찾음</b> 빨간 벌레 표시가 버그입니다. 여러 파일에 흩어져 있습니다.</li><li><b>여러 곳을 고침</b> 찾은 만큼 고쳐서 냅니다. 숨긴 시험으로 채점합니다.</li><li><b>아래 왼쪽 고리: 지금까지</b> 내보낸 뒤 사용자가 화를 내며 신고해야 고치기 시작합니다. 느리고 비쌉니다.</li><li><b>아래 오른쪽 고리: 앞으로</b> 사용자가 겪기 <b>전에</b> 에이전트가 먼저 찾아 고칩니다.</li></ol><dl class="fx-w"><div><dt>sweep</dt><dd>싹 쓸기</dd></div><div><dt>codebase</dt><dd>코드 전체</dd></div><div><dt>hidden tests</dt><dd>숨긴 시험</dd></div><div><dt>Deploy</dt><dd>내보내기</dd></div><div><dt>Frustrated User</dt><dd>화난 사용자</dd></div><div><dt>Diagnose</dt><dd>까닭 찾기</dd></div><div><dt>Autonomous Sweep</dt><dd>스스로 훑기</dd></div><div><dt>Problem Discovery</dt><dd>문제 찾아내기</dd></div></dl><p class="fx-g"><b>그래서</b> 불이 나면 끄는 소방관에서 <b>불이 나기 전에 돌아보는</b> 사람으로 바뀌는 셈입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=82" target="_blank" rel="noopener">18강 슬라이드 p.82</a></p></figcaption></figure>

## 6. 마무리: 배운 내용과 용어 QnA

### 6.1 한눈에 다시 보기

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">뜻</span>ReAct + 터미널</div>
<div class="box c-plan"><span class="bt">채점</span>비슷한가 → 돌아가나 → 진짜 저장소에서 되나</div>
<div class="box c-tool"><span class="bt">도구</span>모델에게 맞춘 화면이 점수를 약 10배로</div>
<div class="box c-llm"><span class="bt">되돌아옴</span>모델이 세지자 100줄로 충분</div>
<div class="box c-env"><span class="bt">함께 자람</span>시험이 모델을, 모델이 시험을 키움</div>
</div>
</figure>

### 6.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>정답 코드와 비슷한 정도로 채점하면 왜 안 되나요?</summary><div class="qa-a"><p>같은 일을 하는 코드가 여러 모양이고, 한 글자만 달라도 틀릴 수 있기 때문입니다. 돌려 봐야 압니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>SWE-agent는 모델을 바꾸지 않고 어떻게 점수를 올렸나요?</summary><div class="qa-a"><p>검색 결과를 간추리고, 파일을 조금씩 보여 주고, 틀린 고침은 저장 전에 막는 등 모델이 쓰기 좋은 도구를 줬습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>나쁜 검색 도구가 없는 것보다 못했던 까닭은?</summary><div class="qa-a"><p>결과를 끝까지 넘겨 보느라 걸음과 컨텍스트를 써 버렸기 때문입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>2025년에 100줄짜리 에이전트로 충분해진 까닭은?</summary><div class="qa-a"><p>그동안 쌓인 에이전트의 기록으로 모델을 훈련해, 도구가 대신해 주던 일을 모델이 스스로 하게 됐기 때문입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>SWE-sweep은 SWE-bench보다 무엇이 더 어렵나요?</summary><div class="qa-a"><p>무엇이 잘못됐는지 알려 주지 않습니다. 고치기 전에 찾는 일부터 해야 합니다.</p></div></details>

### 6.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/react.html %}
{% include concepts/humaneval.html %}
{% include concepts/passk.html %}
{% include concepts/aci.html %}
{% include concepts/harness.html %}
{% include concepts/wfagent.html %}
{% include concepts/swebv.html %}
{% include concepts/llm.html %}
{% include concepts/rag.html %}
{% include concepts/cot.html %}
{% include concepts/hallucination.html %}

다음은 마지막 19강입니다. 지금까지의 에이전트는 시켜야 움직였습니다. **먼저 다가오는 에이전트**를 봅니다.

## 참고문헌

1. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L18: Coding & Software Agents, Stanford University. <https://cs329z.stanford.edu/>
2. Chen et al. (2021), *Evaluating Large Language Models Trained on Code* (HumanEval). arXiv:2107.03374
3. Yang et al. (2023), *InterCode*. arXiv:2306.14898
4. Jimenez et al. (2023), *SWE-bench*. arXiv:2310.06770
5. Yang et al. (2024), *SWE-agent*. arXiv:2405.15793
6. Zhang et al. (2024), *AutoCodeRover*. arXiv:2404.05427
7. Wang et al. (2024), *OpenHands*. arXiv:2407.16741
8. Xia et al. (2024), *Agentless*. arXiv:2407.01489
9. Antoniades et al. (2024), *SWE-Search*. arXiv:2410.20285
10. mini-SWE-agent. <https://github.com/SWE-agent/mini-swe-agent>
