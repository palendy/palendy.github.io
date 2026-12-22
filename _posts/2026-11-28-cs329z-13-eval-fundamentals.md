---
title: "평가 기초 — 좋은 시험과 믿을 수 있는 점수"
subtitle: "CS 329Z 13강 · 벤치마크의 생김새, 에이전트 시험 열두 가지, 좋은 시험의 조건 일곱, 믿을 점수의 조건 넷"
date: 2026-11-28 00:23:00 +0900
last_modified_at: 2026-12-22
categories: [lectures, agent-evaluation]
tags: [Benchmark, Evals, Goodhart's Law, SWE-bench, tau-bench]
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 13
lecture_date: "2026-11-04 (수)"
part: "7부 · 에이전트 평가"
deck: true
summary: "“우리 모델이 70점입니다”라는 말을 들으면 무엇을 물어야 할까요? 시험은 무엇으로 이루어졌고, 에이전트 시험은 무엇이 다르며, 어떤 시험과 어떤 점수를 믿을 수 있는지 차근차근 봅니다."
lesson: true
read_min: 25
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 13강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · 13강 Evaluation Fundamentals & Benchmark Design</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf" rel="noopener">13강 슬라이드 PDF</a> · <a href="https://youtu.be/_iVIugwpiUI" rel="noopener">강의 영상</a></td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 시험(벤치마크)은 **문제 + 일할 곳 + 채점**에, 어떻게 풀게 할지 정한 **규칙**을 더한 것입니다.
- 에이전트 시험은 답이 아니라 **세상이 어떻게 바뀌었는지**를 봅니다.
- 점수가 목표가 되는 순간, 점수는 실력을 재지 못하기 시작합니다. 그래서 시험은 계속 바뀝니다.
- 70점과 67점은 다르지 않을 수 있습니다. **오차, 비용, 시도 횟수**를 함께 봐야 합니다.
</div>

5강부터 9강까지 에이전트를 만들었고, 11강과 12강에서 가르쳤습니다. 이제 남은 질문입니다. **정말 나아졌나?** <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=4">p.4</a>

## 1. 시험은 어떻게 자라 왔나

<a class="term" href="#c-benchmark">벤치마크</a>의 가장 단순한 모양은 질문을 넣고 답을 받아 채점하는 것입니다. 모델이 좋아질 때마다 시험도 어려워졌습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=5">p.5~24</a>

<ul class="timeline">
  <li class="era"><span class="when">2016~</span><span class="era-name">글 읽기 시험</span><span class="why">지문을 읽고 답 찾기(SQuAD), 문장 관계 맞히기<br><b>막힌 곳:</b> 너무 쉬워짐</span></li>
  <li class="era"><span class="when">2020~</span><span class="era-name">지식 시험</span><span class="why">MMLU: 57개 과목 객관식<br><b>막힌 곳:</b> 만점에 가까워짐</span></li>
  <li class="era"><span class="when">2023~</span><span class="era-name">대학원 시험</span><span class="why">GPQA: 박사 과정 학생이 낸 문제<br><b>막힌 곳:</b> 정답이 정해진 것만 잼</span></li>
  <li class="era"><span class="when">2023~</span><span class="era-name">대화 시험</span><span class="why">AlpacaEval, 챗봇 아레나: 어느 답이 나은가<br><b>막힌 곳:</b> 직접 일하는 능력은 못 잼</span></li>
  <li class="era"><span class="when">2023~</span><span class="era-name">에이전트 시험</span><span class="why">환경 속에서 일을 끝내는가</span></li>
</ul>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=8" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p008.jpg" width="1280" height="720" alt="옛 시험의 예입니다. &quot;박물관이 주말 운영을 늘렸다&quot;는 문장과 아래 세 문장의 관계(맞다, 알 수 없다, 틀리다)를 맞힙니다. 답 하나로 끝납니다" loading="lazy"></a><figcaption>옛 시험의 예입니다. "박물관이 주말 운영을 늘렸다"는 문장과 아래 세 문장의 관계(맞다, 알 수 없다, 틀리다)를 맞힙니다. 답 하나로 끝납니다 · 13강 슬라이드 p.8</figcaption></figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p020.jpg" width="1280" height="720" alt="챗봇 아레나입니다. 이름을 가린 두 모델의 답을 나란히 보고 사람이 고릅니다. 이긴 횟수로 순위를 매기는데, 이때 쓰는 점수가 Elo입니다" loading="lazy"></a><figcaption>챗봇 아레나입니다. 이름을 가린 두 모델의 답을 나란히 보고 사람이 고릅니다. 이긴 횟수로 순위를 매기는데, 이때 쓰는 점수가 <a class="term" href="#c-elo">Elo</a>입니다 · 13강 슬라이드 p.20</figcaption></figure>

위험한 부탁을 거절하는지 보는 **안전 시험**(HarmBench, AIR-Bench)도 따로 있습니다. 17강에서 다룹니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=21">p.21~23</a>

### 1.1 왜 시험이 중요한가

<figure class="pic">
<div class="cols three">
<div class="box c-tool"><span class="bt">재기</span>고친 것이 나아졌는지 압니다</div>
<div class="box c-plan"><span class="bt">방향</span>모두가 같은 문제에 힘을 모읍니다</div>
<div class="box c-llm"><span class="bt">말 통하기</span>"그 시험에서 5점 올랐다"면 다 알아듣습니다</div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=27">p.27</a></figcaption>
</figure>

### 1.2 그늘: 점수가 목표가 되면

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=28" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p028.jpg" width="1280" height="720" alt="왼쪽은 배 경주 게임입니다. 점수를 올리라고 했더니 경주는 안 하고 제자리를 돌며 아이템만 먹습니다. 오른쪽 그래프는 채점 모델의 점수(점선)는 계속 오르는데 진짜 품질(실선)은 어느 순간 꺾이는 모습입니다" loading="lazy"></a><figcaption>왼쪽은 배 경주 게임입니다. 점수를 올리라고 했더니 경주는 안 하고 제자리를 돌며 아이템만 먹습니다. 오른쪽 그래프는 채점 모델의 점수(점선)는 계속 오르는데 진짜 품질(실선)은 어느 순간 꺾이는 모습입니다 · 13강 슬라이드 p.28</figcaption></figure>

"길이로 글을 채점하면 좋은 글이 아니라 **긴 글**을 얻게 된다." 이것이 <a class="term" href="#c-goodhart">굿하트의 법칙</a>입니다. 측정값이 목표가 되면 더 이상 좋은 측정값이 아닙니다.

## 2. 에이전트 시험의 생김새

### 2.1 무엇이 다른가

| | 보통 시험 | 에이전트 시험 |
|---|---|---|
| 받는 것 | 질문 | 할 일 + 일할 환경 |
| 하는 것 | 한 번 답함 | 여러 번 행동하고 살펴봄 |
| 내는 것 | 글 | 일한 기록 + **바뀐 환경** |

<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=30">p.30</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=33" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p033.jpg" width="1280" height="720" alt="왼쪽부터 문제, 에이전트, 환경, 제출, 채점입니다. 11강에서 본 그림과 같습니다. 훈련장과 시험장은 같은 모양입니다" loading="lazy"></a><figcaption>왼쪽부터 문제, 에이전트, 환경, 제출, 채점입니다. 11강에서 본 그림과 같습니다. 훈련장과 시험장은 같은 모양입니다 · 13강 슬라이드 p.33</figcaption></figure>

### 2.2 세 부품을 고르기

**문제**는 자세한 부탁에서 막연한 목표까지 있습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=34" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p034.jpg" width="1280" height="720" alt="왼쪽은 &quot;글루텐 없는 과자, 30달러 이하&quot;처럼 또렷합니다. 오른쪽으로 갈수록 &quot;이겨라&quot;처럼 목표만 줍니다" loading="lazy"></a><figcaption>왼쪽은 "글루텐 없는 과자, 30달러 이하"처럼 또렷합니다. 오른쪽으로 갈수록 "이겨라"처럼 목표만 줍니다 · 13강 슬라이드 p.34</figcaption></figure>

**환경**은 흉내 낸 것에서 진짜까지 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=35">p.35</a>

<figure class="pic">
<div class="flow">
<div class="st"><b>글 게임</b>TextWorld</div>
<div class="st"><b>가짜 가게</b>WebShop</div>
<div class="st"><b>진짜 사이트의 복사본</b>WebArena</div>
<div class="st"><b>진짜 저장소와 터미널</b>SWE-bench, Terminal-Bench</div>
<div class="st c-tool"><b>진짜 컴퓨터 화면</b>OSWorld</div>
</div>
</figure>

**채점**(<a class="term" href="#c-verifier">검증기</a>)은 두 질문으로 나뉩니다. 정해진 답과 견주나, 남과 견주나? 됐다/안 됐다인가, 점수인가?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p036.jpg" width="1280" height="720" alt="왼쪽 위(통과/탈락, 정답과 비교)가 가장 흔합니다. 오른쪽 위는 상대와 겨뤄 이기고 지는 것, 아래 줄은 부분 점수를 주는 것입니다" loading="lazy"></a><figcaption>왼쪽 위(통과/탈락, 정답과 비교)가 가장 흔합니다. 오른쪽 위는 상대와 겨뤄 이기고 지는 것, 아래 줄은 부분 점수를 주는 것입니다 · 13강 슬라이드 p.36</figcaption></figure>

### 2.3 규칙도 시험의 일부

같은 시험이라도 어떻게 풀게 하느냐에 따라 점수가 달라집니다. 이것이 **평가 프로토콜**입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=37">p.37</a>

<figure class="pic">
<div class="cols three">
<div class="box c-plan"><span class="bt">몇 번</span>한 문제를 몇 번 풀게 하나</div>
<div class="box c-env"><span class="bt">언제까지</span>단계, 시간, 돈의 한도</div>
<div class="box c-llm"><span class="bt">어떤 모델 설정</span>생각하는 정도, 무작위성</div>
<div class="box c-tool"><span class="bt">어떤 하네스</span>정해 주나, 각자 쓰나. 인터넷은?</div>
<div class="box c-mem"><span class="bt">어떻게 모으나</span>평균? 비용도 적나?</div>
</div>
</figure>

## 3. 에이전트 시험 둘러보기

강의가 하나씩 소개한 시험들입니다. **무엇을 시키고, 무엇으로 채점하는지**만 눈에 담아 보세요. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=39">p.39~50</a>

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">TextWorld · ALFWorld</span>글로 된 게임. "깨끗한 컵을 커피 기계에 넣어라"<small>목표를 이뤘나</small></div>
<div class="box"><span class="bt">WebShop (2022)</span>가짜 쇼핑몰에서 물건 사기<small>부탁한 조건과 얼마나 맞나</small></div>
<div class="box c-tool"><span class="bt">SWE-bench (2023)</span>진짜 버그 고치기<small>저장소의 테스트가 통과하나</small></div>
<div class="box c-llm"><span class="bt">WebArena (2023)</span>진짜 사이트의 복사본에서 일 보기<small>결과가 맞나</small></div>
<div class="box c-plan"><span class="bt">τ-bench (2024)</span>규칙을 지키며 손님 상담하기<small>데이터베이스가 맞게 바뀌었나</small></div>
<div class="box c-llm"><span class="bt">OSWorld (2024)</span>화면을 보고 컴퓨터 다루기<small>컴퓨터의 마지막 상태</small></div>
<div class="box c-tool"><span class="bt"><a class="term" href="#c-tbench">Terminal-Bench</a></span>터미널에서 어려운 일 89개<small>문제마다 다른 테스트</small></div>
<div class="box c-mem"><span class="bt">BrowseComp (2025)</span>웹 깊숙이 숨은 사실 찾기<small>답이 맞나</small></div>
<div class="box c-env"><span class="bt">CodeClash (2025)</span>코드를 고쳐 가며 서로 대결<small>이기나</small></div>
<div class="box c-env"><span class="bt">VendingBench (2025)</span>자판기 사업을 여러 날 운영<small>남은 재산</small></div>
<div class="box c-hot"><span class="bt">AIRS-Bench (2026)</span>연구 문제를 아이디어부터 실험까지<small>사람의 최고 기록과 비교</small></div>
</div>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=42" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p042.jpg" width="1280" height="720" alt="SWE-bench입니다. 위의 세 테스트는 고치기 전 ✕, 고친 뒤 ✓여야 하고, 아래 둘은 원래도 되던 것이라 계속 ✓여야 합니다. 새로 고치되 다른 것을 망가뜨리지 말라는 뜻입니다" loading="lazy"></a><figcaption>SWE-bench입니다. 위의 세 테스트는 고치기 전 ✕, 고친 뒤 ✓여야 하고, 아래 둘은 원래도 되던 것이라 계속 ✓여야 합니다. 새로 고치되 다른 것을 망가뜨리지 말라는 뜻입니다 · 13강 슬라이드 p.42</figcaption></figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=49" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p049.jpg" width="1280" height="720" alt="VendingBench에서는 메일로 물건을 주문하고, 값을 매기고, 돈을 걷습니다. 오래 버티며 장사하는 힘을 봅니다" loading="lazy"></a><figcaption>VendingBench에서는 메일로 물건을 주문하고, 값을 매기고, 돈을 걷습니다. 오래 버티며 장사하는 힘을 봅니다 · 13강 슬라이드 p.49</figcaption></figure>

## 4. 좋은 시험의 조건 일곱

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">어렵다</span>아직 못하는 것이 드러날 만큼<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=54">p.54</a></small></div>
<div class="box c-tool"><span class="bt">자연스럽다</span>사람들이 정말 시키는 일<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=55">p.55</a></small></div>
<div class="box c-llm"><span class="bt">갈라낸다</span>모델마다 점수 차이가 난다<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=56">p.56</a></small></div>
<div class="box c-plan"><span class="bt">돌리기 쉽다</span>명령 한 줄이면 좋다<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=57">p.57</a></small></div>
<div class="box c-plan"><span class="bt">채점하기 쉽다</span>자동으로, 의미 있게<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=58">p.58</a></small></div>
<div class="box c-mem"><span class="bt">읽을 수 있다</span>왜 틀렸는지 기록에서 보인다<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=59">p.59</a></small></div>
<div class="box"><span class="bt">오래간다</span>외우거나(<a class="term" href="#c-contamination">오염</a>) 속여도 소용없다<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=60">p.60</a></small></div>
</div>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=54" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p054.jpg" width="1280" height="720" alt="처음에는 너무 어려워 다 못하고, 나중에는 다 맞힙니다. 초록 구간일 때만 쓸모가 있습니다" loading="lazy"></a><figcaption>처음에는 너무 어려워 다 못하고, 나중에는 다 맞힙니다. 초록 구간일 때만 쓸모가 있습니다 · 13강 슬라이드 p.54</figcaption></figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=56" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p056.jpg" width="1280" height="720" alt="왼쪽처럼 모두 90점 근처면 누가 나은지 알 수 없습니다. 오른쪽처럼 흩어져야 시험입니다" loading="lazy"></a><figcaption>왼쪽처럼 모두 90점 근처면 누가 나은지 알 수 없습니다. 오른쪽처럼 흩어져야 시험입니다 · 13강 슬라이드 p.56</figcaption></figure>

이 조건들은 **서로 당깁니다.** "정말 재미있는 드라마를 써라"는 어렵고 자연스럽지만 채점하기가 어렵습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=58">p.58</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=60" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p060.jpg" width="1280" height="720" alt="오래가게 하는 방법 셋입니다. 일부 문제를 숨기고, 새 문제를 계속 넣고, 채점기의 구멍을 막습니다" loading="lazy"></a><figcaption>오래가게 하는 방법 셋입니다. 일부 문제를 숨기고, 새 문제를 계속 넣고, 채점기의 구멍을 막습니다 · 13강 슬라이드 p.60</figcaption></figure>

### 4.1 시험의 한살이

시험은 살아 있는 소프트웨어입니다. 나오고, 고쳐지고, 모두 만점이 되고, 바뀝니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=61">p.61</a>

<figure class="pic">
<div class="flow">
<div class="st"><b>제안</b>새 시험</div>
<div class="st c-plan"><b>다듬기</b>고치고 늘리고</div>
<div class="st c-env"><b>포화</b>모두 잘함</div>
<div class="st c-tool"><b>교체</b>더 어려운 것</div>
</div>
</figure>

<figure class="pic">
<div class="trace">
<div class="c-llm"><i>지식</i><span>MMLU → MMLU-Pro → GPQA → 인류의 마지막 시험(HLE)</span></div>
<div class="c-tool"><i>코딩</i><span><a class="term" href="#c-swebv">SWE-bench Verified</a> → Multilingual → Pro → DeepSWE</span></div>
<div class="c-plan"><i>웹</i><span>WebShop → WebArena → OSWorld → BrowseComp</span></div>
</div>
</figure>

## 5. 믿을 수 있는 점수의 조건 넷

시험이 좋아도 점수를 엉터리로 낼 수 있습니다.

### 5.1 공정하게

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=65" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p065.jpg" width="1280" height="720" alt="같은 모델이라도 기본 틀로 한 번 풀면 48%, 다듬은 틀로 61%, 다섯 번 풀어 가장 좋은 것을 고르면 72%입니다(설명용 숫자). 규칙이 다르면 견줄 수 없습니다" loading="lazy"></a><figcaption>같은 모델이라도 기본 틀로 한 번 풀면 48%, 다듬은 틀로 61%, 다섯 번 풀어 가장 좋은 것을 고르면 72%입니다(설명용 숫자). 규칙이 다르면 견줄 수 없습니다 · 13강 슬라이드 p.65</figcaption></figure>

### 5.2 다시 할 수 있게

모델 이름과 날짜, 하네스 버전, 데이터 버전, 무작위 씨앗까지 모두 적어 둡니다. 다른 사람이 같은 숫자를 얻을 수 있어야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=66">p.66</a>

### 5.3 숨김없이

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=67" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p067.jpg" width="1280" height="720" alt="겉으로는 70% &gt; 67%입니다. 그런데 오차가 ±4%, ±6%라 이 차이는 우연일 수 있습니다. 게다가 한 문제에 21.63달러와 7.23달러, 세 배나 비쌉니다" loading="lazy"></a><figcaption>겉으로는 70% > 67%입니다. 그런데 오차가 ±4%, ±6%라 이 차이는 우연일 수 있습니다. 게다가 한 문제에 21.63달러와 7.23달러, 세 배나 비쌉니다 · 13강 슬라이드 p.67</figcaption></figure>

<a class="term" href="#c-errorbar">오차 막대</a>를 보지 않으면 우연을 실력으로 착각합니다.

### 5.4 정직하게

<figure class="pic">
<div class="cols three">
<div class="box c-env"><span class="bt">시험으로 연습하지 않기</span>2015년 이미지넷 대회에서 시험 서버에 너무 자주 낸 팀이 실격됐습니다.</div>
<div class="box c-env"><span class="bt">운 좋은 것만 내지 않기</span>열 번 풀고 가장 잘된 것을 "한 번 풀기"라고 적지 않습니다.</div>
<div class="box c-env"><span class="bt">낸 것과 파는 것이 같게</span>순위표용을 따로 만들지 않습니다.</div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=68">p.68</a></figcaption>
</figure>

"한 번에 맞힌 비율"과 "여러 번 중 한 번이라도 맞힌 비율"은 <a class="term" href="#c-passk">pass@k</a>에서 자세히 봤습니다.

> **핵심:** 모든 것을 재는 시험은 없습니다. 여러 시험을 함께 봐야 하고, 점수마다 **어떤 규칙으로 냈는지** 물어야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=71">p.71</a>

## 6. 마무리: 배운 내용과 용어 QnA

### 6.1 한눈에 다시 보기

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">시험의 부품</span>문제, 환경, 채점 + 푸는 규칙</div>
<div class="box c-llm"><span class="bt">에이전트 시험</span>여러 번 행동하고, 바뀐 세상을 채점</div>
<div class="box c-tool"><span class="bt">좋은 시험</span>어렵고, 자연스럽고, 갈라내고, 돌리기, 채점하기, 읽기 쉽고, 오래간다</div>
<div class="box c-plan"><span class="bt">믿을 점수</span>공정, 재현, 투명, 정직</div>
<div class="box c-env"><span class="bt">조심</span>점수가 목표가 되면 점수가 망가진다</div>
</div>
</figure>

### 6.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>에이전트 시험은 왜 답이 아니라 환경을 채점하나요?</summary><div class="qa-a"><p>일은 말이 아니라 결과이기 때문입니다. "예약을 바꿨습니다"라고 말해도 예약 기록이 그대로면 실패입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>모두가 90점을 넘는 시험은 왜 쓸모가 줄어드나요?</summary><div class="qa-a"><p>모델끼리 구별되지 않고, 남은 차이가 실력인지 문제의 오류나 우연인지 알 수 없습니다. 더 어려운 시험으로 바꿀 때입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>SWE-bench에서 원래 통과하던 테스트까지 확인하는 이유는?</summary><div class="qa-a"><p>버그 하나를 고치면서 다른 기능을 망가뜨리지 않았는지 보기 위해서입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>"A는 70점, B는 67점이니 A가 낫다"에 무엇을 물어야 하나요?</summary><div class="qa-a"><p>오차가 얼마인지, 몇 번씩 풀었는지, 같은 하네스와 한도로 했는지, 비용은 얼마인지를 묻습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>굿하트의 법칙을 막는 방법은?</summary><div class="qa-a"><p>완전히 막을 수는 없습니다. 여러 지표를 함께 보고, 문제를 숨기거나 새로 바꾸고, 점수만이 아니라 풀이 기록을 읽어 점수의 뜻을 확인합니다.</p></div></details>

### 6.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/benchmark.html %}
{% include concepts/elo.html %}
{% include concepts/goodhart.html %}
{% include concepts/errorbar.html %}
{% include concepts/passk.html %}
{% include concepts/tbench.html %}
{% include concepts/swebv.html %}
{% include concepts/verifier.html %}
{% include concepts/contamination.html %}
{% include concepts/llm.html %}
{% include concepts/rewardhack.html %}
{% include concepts/hallucination.html %}
{% include concepts/rl.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

다음 14강은 **Andrew Ng과의 대담**입니다. 대담을 알아듣는 데 필요한 배경을 정리합니다.

## 참고문헌

1. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L13: Evaluation Fundamentals & Benchmark Design, Stanford University. <https://cs329z.stanford.edu/>
2. Hendrycks et al. (2020), *MMLU*. arXiv:2009.03300
3. Rein et al. (2023), *GPQA*. arXiv:2311.12022
4. Phan et al. (2025), *Humanity's Last Exam*. arXiv:2501.14249
5. Chiang et al. (2024), *Chatbot Arena*. arXiv:2403.04132
6. Jimenez et al. (2023), *SWE-bench*. arXiv:2310.06770
7. Zhou et al. (2023), *WebArena*. arXiv:2307.13854
8. Yao et al. (2024), *τ-bench*. arXiv:2406.12045
9. Xie et al. (2024), *OSWorld*. arXiv:2404.07972
10. Yao et al. (2022), *WebShop*. arXiv:2207.01206
11. Wei et al. (2025), *BrowseComp*. arXiv:2504.12516
12. Backlund et al. (2025), *Vending-Bench*. arXiv:2502.15840
