---
title: "설계 패턴 — 잘 만든 에이전트에서 되풀이되는 모양들"
subtitle: "CS 329Z 6강 · 워크플로 다섯 가지, 생각하고 행동하는 법, 컨텍스트를 돌보는 법"
date: 2026-11-28 00:16:00 +0900
last_modified_at: 2026-12-22
categories: [lectures, agent-design]
tags: [Design Patterns, ReAct, Reflexion, CodeAct, Context Management, Agent Harness]
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 6
lecture_date: "2026-10-12 (월)"
part: "3부 · 프레임워크와 에이전트 설계"
deck: true
summary: "건물에 자주 쓰는 구조가 있듯 에이전트에도 자주 쓰는 모양이 있습니다. 워크플로 다섯 가지, ReAct에서 CodeAct와 계획 먼저 세우기까지, 컨텍스트 관리 다섯 가지를 그림으로 익히고, 작은 하네스 Pi를 뜯어 봅니다."
lesson: true
read_min: 28
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 6강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · 6강 Agent Design Patterns & Scaffolds</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf" rel="noopener">6강 슬라이드 PDF</a> · <a href="https://youtu.be/JC_pLC5EX_w" rel="noopener">강의 영상</a></td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 워크플로에는 자주 쓰는 모양이 **다섯 가지** 있습니다. 실제 시스템은 이것들을 레고처럼 조립한 것입니다.
- 에이전트의 생각하는 방식은 **생각하고 행동하기 → 돌아보기 → 코드로 행동하기 → 계획 먼저 세우기**로 발전했습니다.
- 반성은 **바깥의 증거**(테스트, 검색 결과)가 있을 때 힘을 냅니다. 혼자 돌아보면 오히려 나빠진 실험도 있습니다.
- 컨텍스트 관리의 원칙은 둘입니다. **지금 필요한 것만 남기고, 하던 일은 끊기지 않게.**
</div>

5강이 "어떤 도구로 만드나"였다면, 6강은 "**어떤 모양으로** 만드나"입니다. 자주 쓰는 모양을 디자인 패턴이라고 합니다. 원래 건축에서 온 말로, 소프트웨어에서도 오래 써 왔습니다. 강의는 마틴 파울러의 말을 빌려 옵니다. **패턴은 반쯤 구운 빵**이라, 마무리는 늘 내 상황에 맞게 직접 해야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=3">p.3~5</a>

## 1. 먼저 복습: 길을 누가 정하나

<a class="term" href="#c-wfagent">워크플로와 에이전트</a>를 나누는 기준은 흐름을 누가 쥐고 있느냐입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=8">p.8~12</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=11" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p011.jpg" width="1280" height="720" alt="5강의 달력 프로그램을 두 방식으로 그린 것입니다. 왼쪽은 길이 미리 정해져 있고, 오른쪽은 모델이 도구를 더 쓸지 끝낼지 그때그때 고릅니다" loading="lazy"></a><figcaption>5강의 달력 프로그램을 두 방식으로 그린 것입니다. 왼쪽은 길이 미리 정해져 있고, 오른쪽은 모델이 도구를 더 쓸지 끝낼지 그때그때 고릅니다 · 6강 슬라이드 p.11</figcaption></figure>

<figure class="pic">
<div class="cols">
<div class="box c-plan"><span class="bt">워크플로</span>예측하기 쉽고, 고치기 쉽고, 다시 해도 같은 길로 갑니다.<small>예: 문의 분류 → 규정 찾기 → 답장 초안</small></div>
<div class="box c-llm"><span class="bt">에이전트</span>처음 보는 상황에 맞춰 움직입니다.<small>예: 도구를 써서 문제를 조사하고 해결</small></div>
</div>
</figure>

실제로는 둘을 섞어 씁니다.

## 2. 워크플로의 다섯 모양

Anthropic이 2024년 말에 정리한 다섯 가지입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=14">p.14~15</a>

### 2.1 이어 하기 (Prompt Chaining)

<figure class="pic">
<div class="flow">
<div class="st c-llm"><b>1단계</b>개요 쓰기</div>
<div class="st"><b>검문소</b>괜찮은가?<br><small>아니면 멈춤</small></div>
<div class="st c-llm"><b>2단계</b>본문 쓰기</div>
<div class="st c-llm"><b>3단계</b>다듬기</div>
</div>
<figcaption>큰 일을 작은 단계로 나눕니다. 느려지는 대신 정확해집니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=16">p.16</a></figcaption>
</figure>

### 2.2 갈래 나누기 (Routing)

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=17" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p017.jpg" width="1280" height="720" alt="입구의 LLM이 종류를 가려 알맞은 곳으로 보냅니다. 쉬운 질문은 싼 모델에게 보내 돈과 시간을 아낄 수도 있습니다" loading="lazy"></a><figcaption>입구의 LLM이 종류를 가려 알맞은 곳으로 보냅니다. 쉬운 질문은 싼 모델에게 보내 돈과 시간을 아낄 수도 있습니다 · 6강 슬라이드 p.17</figcaption></figure>

### 2.3 나란히 하기 (Parallelization)

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">나눠 맡기</span>서로 상관없는 일을 동시에.<small>한쪽은 질문에 답하고, 한쪽은 위험한 질문인지 검사</small></div>
<div class="box c-mem"><span class="bt">투표하기</span><b>같은 일</b>을 여러 번 시켜 결론을 모읍니다.<small>1강의 자기 일관성과 같은 생각</small></div>
</div>
</figure>
<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=18">p.18</a>

### 2.4 지휘자와 일꾼 (Orchestrator-Workers)

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=19" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p019.jpg" width="1280" height="720" alt="나란히 하기와 비슷해 보이지만 다릅니다. 일을 몇 개로, 어떻게 나눌지를 지휘자 LLM이 그 자리에서 정합니다. 그래서 화살표가 점선입니다" loading="lazy"></a><figcaption>나란히 하기와 비슷해 보이지만 다릅니다. 일을 몇 개로, 어떻게 나눌지를 지휘자 LLM이 그 자리에서 정합니다. 그래서 화살표가 점선입니다 · 6강 슬라이드 p.19</figcaption></figure>

무슨 일이 몇 개나 생길지 미리 알 수 없을 때 <a class="term" href="#c-orchworker">지휘자와 일꾼</a> 모양을 씁니다.

### 2.5 만들고 평가하기 (Evaluator-Optimizer)

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p020.jpg" width="1280" height="720" alt="한 LLM이 만들고 다른 LLM이 지적합니다. 통과할 때까지 돕니다" loading="lazy"></a><figcaption>한 LLM이 만들고 다른 LLM이 지적합니다. 통과할 때까지 돕니다 · 6강 슬라이드 p.20</figcaption></figure>

두 조건이 맞아야 쓸모가 있습니다. **무엇이 나쁜지 말로 할 수 있어야** 하고, **LLM이 그 지적을 할 줄 알아야** 합니다. 만드는 쪽이 지적을 듣고 나아질 수 있어야 하는 것도 당연합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=20">p.20</a>

### 2.6 조립하면: STORM

STORM은 주제를 주면 위키백과 같은 글을 써 주는 시스템입니다(2024, 스탠퍼드). 강의는 여기에 패턴을 겹쳐 보여 줍니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p024.jpg" width="1280" height="720" alt="빨간 테두리가 패턴입니다. 자료 조사부터 개요까지는 이어 하기, 여러 관점의 작가가 전문가에게 묻고 답하는 부분은 지휘자와 일꾼, 묻고 답하며 다듬는 고리는 만들고 평가하기에 가깝습니다" loading="lazy"></a><figcaption>빨간 테두리가 패턴입니다. 자료 조사부터 개요까지는 이어 하기, 여러 관점의 작가가 전문가에게 묻고 답하는 부분은 지휘자와 일꾼, 묻고 답하며 다듬는 고리는 만들고 평가하기에 가깝습니다 · 6강 슬라이드 p.24</figcaption></figure>

개요를 다듬는 단계를 빼면 글의 짜임새 재현 점수(ROUGE-1)가 45.82에서 26.77로 떨어졌습니다. 단계 하나하나가 일을 하고 있다는 뜻입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=25">p.25</a>

조립을 **자동으로** 찾기도 합니다. **Archon**은 만들기, 합치기, 지적하기, 순위 매기기 같은 블록을 이리저리 끼워 보며 점수가 가장 높은 구조를 찾습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=26">p.26~28</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=28" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p028.jpg" width="1280" height="720" alt="Archon이 수학 문제용으로 찾아낸 구조입니다. 서로 다른 모델 네 개가 답을 내고, 지적하고, 순위를 매기고, 합치고, 검증합니다" loading="lazy"></a><figcaption>Archon이 수학 문제용으로 찾아낸 구조입니다. 서로 다른 모델 네 개가 답을 내고, 지적하고, 순위를 매기고, 합치고, 검증합니다 · 6강 슬라이드 p.28</figcaption></figure>

## 3. 에이전트가 생각하고 행동하는 법

이번에는 길을 모델이 정하는 쪽입니다. 고리 하나로 시작해 어떻게 발전했는지 순서대로 봅니다.

<ul class="timeline">
  <li class="era"><span class="when">2022</span><span class="era-name">ReAct</span><span class="why">행동하기 전에 생각을 적는다<br><b>막힌 곳:</b> 틀리면 같은 실수를 되풀이함</span></li>
  <li class="era"><span class="when">2023</span><span class="era-name">Reflexion</span><span class="why">실패를 돌아본 글을 다음 시도에 넣는다<br><b>막힌 곳:</b> 도구를 하나씩 불러 느림</span></li>
  <li class="era"><span class="when">2024</span><span class="era-name">CodeAct</span><span class="why">행동을 코드로 쓴다. 반복문도 쓸 수 있다<br><b>막힌 곳:</b> 매번 관찰을 다 읽어 토큰이 많이 듦</span></li>
  <li class="era"><span class="when">2023~24</span><span class="era-name">ReWOO, LLMCompiler</span><span class="why">계획을 먼저 다 세우고 한꺼번에 실행한다<br><b>막힌 곳:</b> 계획이 틀리면 다시 세워야 함</span></li>
</ul>

### 3.1 ReAct: 생각하고 행동하기

1강에서 본 <a class="term" href="#c-react">ReAct</a>입니다. 생각을 한 줄 적고 행동하면, 행동만 할 때보다 나았습니다(HotpotQA 25.7 → 27.4). <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=33">p.33~36</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=35" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p035.jpg" width="1280" height="720" alt="왼쪽이 예시만 보여 준 것, 오른쪽이 따로 훈련시킨 것입니다. 빨간 막대(ReAct)를 보세요. 작은 모델은 예시만으로는 제일 못했는데, 훈련시키니 제일 잘하게 됩니다" loading="lazy"></a><figcaption>왼쪽이 예시만 보여 준 것, 오른쪽이 따로 훈련시킨 것입니다. 빨간 막대(ReAct)를 보세요. 작은 모델은 예시만으로는 제일 못했는데, 훈련시키니 제일 잘하게 됩니다 · 6강 슬라이드 p.35</figcaption></figure>

오늘날 모델이 도구를 잘 쓰는 까닭도 만들 때부터 이렇게 훈련하기 때문입니다.

### 3.2 돌아보기: 증거가 있어야 한다

<a class="term" href="#c-reflexion">Reflexion</a>은 실패한 뒤 "무엇이 잘못됐는지"를 글로 적어 다음 시도에 넣습니다. 지난 기록만 다시 보여 주는 것보다, **돌아본 글을 함께 줄 때** 더 나아졌습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=37">p.37~40</a>

그런데 "네 답을 다시 살펴봐"라고만 하면 어떨까요?

<figure class="pic">
<p class="lab">GPT-4 Turbo, CommonSenseQA 정답률</p>
<div class="bars">
<div><span>그냥 답하기</span><span class="tr"><span style="width:84.0%"></span></span><span class="v">84.0%</span></div>
<div class="hot"><span>혼자 다시 보기 1번</span><span class="tr"><span style="width:74.5%"></span></span><span class="v">74.5%</span></div>
</div>
<figcaption>맞은 답을 틀린 답으로 고치는 일이 생겼습니다(지시문 하나의 결과). <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=41">p.41</a></figcaption>
</figure>

**CRITIC**은 확인할 때 검색이나 계산기 같은 바깥 도구를 쓰게 했고, 그러자 되풀이할수록 나아졌습니다. 도구를 빼면 거의 나아지지 않았습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=42">p.42</a>

> **핵심:** 돌아보기의 힘은 반성 자체가 아니라 **새로운 정보**에서 옵니다. 다만 이 실험들은 요즘의 추론 모델이 나오기 전 것입니다. 지금 모델은 생각하는 도중에 스스로 잘 고칩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=41">p.41</a>

### 3.3 CodeAct: 행동을 코드로

"네 나라 중 어디서 휴대폰을 사는 게 가장 쌀까?"를 풀려면 환율, 세금, 가격, 배송비를 나라마다 찾아야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=43">p.43~46</a>

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">JSON으로 하나씩</span>환율 조회, 가격 조회, 세금 계산을 나라마다 따로 부릅니다. 부를 때마다 LLM이 한 번씩 돕니다.</div>
<div class="box c-tool"><span class="bt">코드로 한 번에</span><code>for 나라 in 나라들:</code> 안에 다 넣고, 끝에 <code>min()</code>으로 가장 싼 곳을 고릅니다. LLM은 한 번만 돕니다.</div>
</div>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=45" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p045.jpg" width="1280" height="720" alt="초록 표시가 코드의 이점입니다. 반복문이 되고, 이미 있는 함수(min)를 그대로 씁니다" loading="lazy"></a><figcaption>초록 표시가 코드의 이점입니다. 반복문이 되고, 이미 있는 함수(min)를 그대로 씁니다 · 6강 슬라이드 p.45</figcaption></figure>

모델 여덟 개 대부분에서 성공률이 높고 오간 횟수가 적었습니다. <a class="term" href="#c-codeact">CodeAct</a>가 말하는 것은 "코드는 행동을 적기에 좋은 모양"이라는 것입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=46">p.46</a>

### 3.4 계획 먼저 세우기

ReAct는 도구를 부를 때마다 멈추고, 지금까지의 기록을 전부 다시 읽습니다. <a class="term" href="#c-planfirst">ReWOO와 LLMCompiler</a>는 **계획을 미리 다 적어 둡니다.** 결과 자리에는 `#E1`, `$1` 같은 빈칸을 씁니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=47">p.47~52</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=51" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p051.jpg" width="1280" height="720" alt="&quot;두 사람은 국적이 같은가?&quot; 왼쪽 ReAct는 한 사람씩 찾습니다. 오른쪽은 두 사람을 찾는 일이 서로 상관없다는 것을 알고 동시에 찾습니다. 1.8배 빨라졌습니다" loading="lazy"></a><figcaption>"두 사람은 국적이 같은가?" 왼쪽 ReAct는 한 사람씩 찾습니다. 오른쪽은 두 사람을 찾는 일이 서로 상관없다는 것을 알고 동시에 찾습니다. 1.8배 빨라졌습니다 · 6강 슬라이드 p.51</figcaption></figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=49" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p049.jpg" width="1280" height="720" alt="가로가 쓴 토큰, 세로가 정확도입니다. 초록(ReAct)에서 보라(ReWOO)로 화살표를 따라가면 왼쪽 위, 곧 더 싸고 더 정확한 쪽입니다" loading="lazy"></a><figcaption>가로가 쓴 토큰, 세로가 정확도입니다. 초록(ReAct)에서 보라(ReWOO)로 화살표를 따라가면 왼쪽 위, 곧 더 싸고 더 정확한 쪽입니다 · 6강 슬라이드 p.49</figcaption></figure>

요즘은 이 생각이 **도구 여러 개를 한 번에 부르는 기능**으로 모델 안에 들어와 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=54">p.54</a>

## 4. 컨텍스트를 돌보는 법

에이전트가 오래 일하면 기록이 끝없이 쌓입니다. 2강에서 본 것처럼 컨텍스트가 길면 비싸고, 흐려집니다. 그래서 <a class="term" href="#c-ctxeng">컨텍스트 엔지니어링</a>이 필요합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=55">p.55~59</a>

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">원칙 1. 지금 일에 집중</span>필요 없는 기록은 뺍니다. 전부 들고 있을 필요가 없습니다.</div>
<div class="box c-mem"><span class="bt">원칙 2. 이어지게</span>목표, 조건, 진행 상황은 꼭 남깁니다. 앞부분을 자주 바꾸면 <a class="term" href="#c-kvcache">KV 캐시</a>도 깨집니다.</div>
</div>
</figure>

### 4.1 다섯 가지 방법

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">모두 적어 두기 (<a class="term" href="#c-eventlog">이벤트 로그</a>)</span>일어난 일을 빠짐없이 바깥에 적고, LLM에 넣을 글은 그때그때 만듭니다.<small>원본은 고치지 않음 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=62">p.62~63</a></small></div>
<div class="box c-mem"><span class="bt">밖에 내려놓기 (메모리)</span>중요한 사실을 파일에 적고 대화에서는 지웁니다.<small>MemGPT, 7강 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=64">p.64</a></small></div>
<div class="box c-plan"><span class="bt">줄여 쓰기 (<a class="term" href="#c-compaction">압축</a>)</span>지난 일을 LLM이 요약해 바꿔 끼웁니다.<small>2강의 컴팩션 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=65">p.65</a></small></div>
<div class="box c-tool"><span class="bt">가리기 (관찰 마스킹)</span>오래된 도구 결과를 지우고 자리만 남깁니다.<small>LLM을 부르지 않음 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=66">p.66~68</a></small></div>
<div class="box c-env"><span class="bt">나눠 두기 (격리)</span>따로 떨어진 컨텍스트에서 일하고 결과만 받습니다.<small>서브에이전트, 스킬 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=69">p.69~70</a></small></div>
</div>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=65" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p065.jpg" width="1280" height="720" alt="왼쪽이 원래 기록, 오른쪽이 압축한 기록입니다. 앞의 두 번(T1, T2)이 분홍색 요약 하나로 바뀌고 최근 것은 그대로 남습니다" loading="lazy"></a><figcaption>왼쪽이 원래 기록, 오른쪽이 압축한 기록입니다. 앞의 두 번(T1, T2)이 분홍색 요약 하나로 바뀌고 최근 것은 그대로 남습니다 · 6강 슬라이드 p.65</figcaption></figure>

### 4.2 지우기만 해도 될까?

코딩 에이전트의 기록을 재 보니, 토큰의 대부분이 **도구가 돌려준 결과**였습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=66">p.66</a>

<figure class="pic">
<p class="lab">에이전트 기록에서 차지하는 토큰</p>
<div class="bars">
<div class="hot"><span>관찰(도구 결과)</span><span class="tr"><span style="width:83.9%"></span></span><span class="v">83.9%</span></div>
<div><span>생각</span><span class="tr"><span style="width:9.6%"></span></span><span class="v">9.6%</span></div>
<div><span>행동</span><span class="tr"><span style="width:6.5%"></span></span><span class="v">6.5%</span></div>
</div>
</figure>

그래서 <a class="term" href="#c-obsmask">관찰 마스킹</a>이 통합니다. 오래된 결과를 "생략됨"으로 바꾸기만 하는 방법입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=68" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p068.jpg" width="1280" height="720" alt="왼쪽으로 갈수록 싸고 위로 갈수록 잘 풉니다. 파란 세모(가리기)와 분홍 네모(LLM 요약)가 검은 점(그대로)보다 훨씬 싼데, 성적은 비슷합니다. 단순한 가리기가 비싼 요약에 밀리지 않습니다" loading="lazy"></a><figcaption>왼쪽으로 갈수록 싸고 위로 갈수록 잘 풉니다. 파란 세모(가리기)와 분홍 네모(LLM 요약)가 검은 점(그대로)보다 훨씬 싼데, 성적은 비슷합니다. 단순한 가리기가 비싼 요약에 밀리지 않습니다 · 6강 슬라이드 p.68</figcaption></figure>

### 4.3 필요할 때 펼치기

도구와 설명서를 처음부터 다 넣을 필요는 없습니다. **이름과 한 줄 설명만** 먼저 보여 주고, 쓸 때 본문을 읽게 합니다. 이것을 점진적 공개라고 하고, <a class="term" href="#c-skill">스킬 파일</a>이 대표적인 예입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=70">p.70</a>

<figure class="pic">
<div class="flow">
<div class="st"><b>늘 보임</b>"pdf: PDF를 다루는 법"<br><small>한 줄</small></div>
<div class="st c-plan"><b>필요하면</b>스킬 본문 읽기<br><small>몇 쪽</small></div>
<div class="st c-tool"><b>더 필요하면</b>딸린 문서와 코드<br><small>얼마든지</small></div>
</div>
</figure>

이 방법들은 함께 쓸 수 있습니다. 크게 묶으면 네 가지입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=71">p.71~74</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=73" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p073.jpg" width="1280" height="720" alt="쓰기(밖에 적기), 고르기(필요한 것만 가져오기), 줄이기, 나누기. 네모는 LLM의 컨텍스트입니다" loading="lazy"></a><figcaption>쓰기(밖에 적기), 고르기(필요한 것만 가져오기), 줄이기, 나누기. 네모는 LLM의 컨텍스트입니다 · 6강 슬라이드 p.73</figcaption></figure>

## 5. 실제로 뜯어 보기: Pi

Pi는 일부러 작게 만든 하네스입니다. "네 일을 Pi에 맞추지 말고, Pi를 네 일에 맞춰라"가 표어입니다. 지금까지 본 패턴이 어디에 들어 있는지 찾아보겠습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=76">p.76~83</a>

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">생각하는 법</span>ReAct 고리. 도구는 JSON으로 부릅니다.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=80">p.80</a></small></div>
<div class="box c-tool"><span class="bt">도구</span>읽기, 쓰기, 고치기, bash 네 개뿐.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=79">p.79</a></small></div>
<div class="box c-mem"><span class="bt">컨텍스트</span>이벤트 로그 + 스킬 파일 + 압축.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=81">p.81</a></small></div>
<div class="box c-env"><span class="bt">안전</span>허락을 묻지 않습니다. 늘 자동으로 실행한다고 보고 조심해야 합니다.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=82">p.82</a></small></div>
</div>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=80" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p080.jpg" width="1280" height="720" alt="Pi의 기록은 한 줄이 아니라 나무 모양입니다. 잘못 들었다 싶으면 앞의 점으로 돌아가 다른 가지를 만듭니다" loading="lazy"></a><figcaption>Pi의 기록은 한 줄이 아니라 나무 모양입니다. 잘못 들었다 싶으면 앞의 점으로 돌아가 다른 가지를 만듭니다 · 6강 슬라이드 p.80</figcaption></figure>

서브에이전트, 허락 창, 계획 모드, 할 일 목록이 **없습니다.** 필요한 사람이 확장으로 붙입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=78">p.78</a>

## 6. 마무리: 배운 내용과 용어 QnA

### 6.1 한눈에 다시 보기

<figure class="pic">
<div class="cols">
<div class="box c-plan"><span class="bt">워크플로 다섯 모양</span>이어 하기, 갈래 나누기, 나란히 하기, 지휘자와 일꾼, 만들고 평가하기</div>
<div class="box c-llm"><span class="bt">생각하고 행동하기</span>ReAct로 시작해 돌아보기, 코드로 행동하기, 계획 먼저로 발전</div>
<div class="box c-tool"><span class="bt">돌아보기의 조건</span>테스트나 검색 같은 바깥 증거가 있어야 나아집니다.</div>
<div class="box c-mem"><span class="bt">컨텍스트 두 원칙</span>지금 일에 집중하게, 하던 일은 이어지게</div>
<div class="box"><span class="bt">Pi</span>최소한만 넣고 나머지는 붙여 쓰게 한 예</div>
</div>
</figure>

### 6.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>나란히 하기와 지휘자-일꾼은 무엇이 다른가요?</summary><div class="qa-a"><p>나란히 하기는 일을 어떻게 나눌지 코드가 미리 정해 둡니다. 지휘자-일꾼은 LLM이 문제를 보고 그 자리에서 몇 개로 나눌지 정합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>"만들고 평가하기"는 언제 쓰면 안 되나요?</summary><div class="qa-a"><p>무엇이 나쁜지 말로 설명하기 어렵거나, LLM이 그 지적을 정확히 할 수 없을 때입니다. 지적이 틀리면 돌 때마다 나빠질 수 있습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>혼자 답을 다시 보게 하면 왜 나빠질 수 있나요?</summary><div class="qa-a"><p>새 정보가 없으니 맞은 답도 의심해 바꿔 버리기 때문입니다. 테스트 결과나 검색처럼 바깥 증거가 있어야 합니다. 추론 모델 이전의 결과라는 점도 함께 기억해 두세요.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>코드로 행동하면 무엇이 좋아지나요?</summary><div class="qa-a"><p>반복문과 이미 있는 함수를 쓸 수 있어, 여러 번 부를 일을 한 번에 끝냅니다. LLM을 부르는 횟수가 줄어 빠르고, 대부분의 모델에서 성공률도 높았습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>오래된 도구 결과를 그냥 가려도 성적이 유지되는 이유는?</summary><div class="qa-a"><p>기록의 약 84%가 도구 결과인데, 오래된 결과는 대개 다시 볼 일이 없습니다. 필요하면 도구를 다시 부르면 됩니다.</p></div></details>

### 6.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/wfagent.html %}
{% include concepts/orchworker.html %}
{% include concepts/react.html %}
{% include concepts/reflexion.html %}
{% include concepts/codeact.html %}
{% include concepts/planfirst.html %}
{% include concepts/ctxeng.html %}
{% include concepts/obsmask.html %}
{% include concepts/compaction.html %}
{% include concepts/skill.html %}
{% include concepts/eventlog.html %}
{% include concepts/llm.html %}
{% include concepts/kvcache.html %}
{% include concepts/cot.html %}
{% include concepts/rag.html %}
{% include concepts/hallucination.html %}

다음 7강은 "밖에 내려놓기"를 깊이 봅니다. 대화가 끝나도 **기억하는** 에이전트는 어떻게 만들까요?

## 참고문헌

1. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L06: Agent Design Patterns and Scaffolds, Stanford University. <https://cs329z.stanford.edu/>
2. Anthropic (2024), *Building Effective Agents*. <https://www.anthropic.com/engineering/building-effective-agents>
3. Shao et al. (2024), *STORM*. arXiv:2402.14207
4. Saad-Falcon et al. (2024), *Archon*. arXiv:2409.15254
5. Yao et al. (2022), *ReAct*. arXiv:2210.03629
6. Shinn et al. (2023), *Reflexion*. arXiv:2303.11366
7. Huang et al. (2023), *Large Language Models Cannot Self-Correct Reasoning Yet*. arXiv:2310.01798
8. Gou et al. (2023), *CRITIC*. arXiv:2305.11738
9. Wang et al. (2024), *Executable Code Actions Elicit Better LLM Agents* (CodeAct). arXiv:2402.01030
10. Xu et al. (2023), *ReWOO*. arXiv:2305.18323
11. Kim et al. (2023), *LLMCompiler*. arXiv:2312.04511
12. Packer et al. (2023), *MemGPT*. arXiv:2310.08560
13. *The Complexity Trap* (2025), 관찰 마스킹. arXiv:2508.21433
