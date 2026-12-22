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

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">에이전트가 나오기 전의 시험 하나를 보겠습니다. 두 문장을 주고, 첫 문장이 사실일 때 둘째 문장이 <b>맞는지, 틀리는지, 알 수 없는지</b>를 고르게 합니다. 글을 제대로 읽었는지 보는 문제입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=8" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p008.jpg" width="1280" height="720" alt="옛 시험의 예입니다. &quot;박물관이 주말 운영을 늘렸다&quot;는 문장과 아래 세 문장의 관계(맞다, 알 수 없다, 틀리다)를 맞힙니다. 답 하나로 끝납니다" loading="lazy"><i style="left:15.4%;top:43%">1</i><i style="left:15.4%;top:55%">2</i><i style="left:15.4%;top:64%">3</i><i style="left:15.4%;top:72%">4</i></a><figcaption><p class="fx-o">모델은 <b>셋 중 하나를 고르기만</b> 하면 됩니다. 옛 시험의 전형입니다.</p><p class="fx-q">맨 위 문장이 주어진 사실입니다. 그 아래 세 문장을 하나씩 사실과 견줘 보세요. 줄 끝의 색깔 이름표가 정답입니다.</p><ol class="fx-s"><li><b>위: 주어진 사실(Premise)</b> "관람객이 여름에 두 배로 늘자 박물관이 주말 운영 시간을 늘렸다."</li><li><b>첫째: 맞다(초록)</b> "여름에 더 많은 사람이 왔다." 위 문장에서 바로 알 수 있습니다.</li><li><b>둘째: 알 수 없다(회색)</b> "입장료도 올렸다." 그런 말은 없습니다.</li><li><b>셋째: 틀리다(빨강)</b> "주말 운영 시간을 줄였다." 위 문장과 반대입니다.</li></ol><dl class="fx-w"><div><dt>Entailment</dt><dd>따라 나옴</dd></div><div><dt>Neutral</dt><dd>알 수 없음</dd></div><div><dt>Contradiction</dt><dd>어긋남</dd></div><div><dt>Hypotheses</dt><dd>따져 볼 문장</dd></div><div><dt>Scored by accuracy</dt><dd>맞힌 비율로 채점</dd></div><div><dt>response = LM(prompt)</dt><dd>묻고 답 한 번 받기</dd></div></dl><p class="fx-g"><b>그래서</b> 한 번 묻고 한 번 답하면 끝입니다. 답도 셋 중 하나라 채점이 쉽습니다. 에이전트의 일은 이렇지 않아서 새 시험이 필요해졌습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=8" target="_blank" rel="noopener">13강 슬라이드 p.8</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">하지만 정답이 하나가 아닌 질문은 이렇게 채점할 수 없습니다. 챗봇 아레나는 같은 질문의 답 두 개를 보여 주고 <b>사람에게 나은 쪽을 고르게</b> 했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p020.jpg" width="1280" height="720" alt="챗봇 아레나입니다. 이름을 가린 두 모델의 답을 나란히 보고 사람이 고릅니다. 이긴 횟수로 순위를 매기는데, 이때 쓰는 점수가 Elo입니다" loading="lazy"><i style="left:20.4%;top:29%">1</i><i style="left:2.4%;top:37%">2</i><i style="left:15.4%;top:86%">3</i><i style="left:64.4%;top:51%">4</i></a><figcaption><p class="fx-o">왼쪽이 사람이 고르는 <b>화면</b>이고, 오른쪽은 그 선택을 모아 만든 <b>전적표</b>입니다.</p><p class="fx-q">왼쪽 화면을 위에서 아래로 읽은 뒤 오른쪽 표로 넘어갑니다.</p><ol class="fx-s"><li><b>질문</b> "비트와 염소 치즈 샐러드에 어울리는 허브는?" 정답이 하나로 정해지지 않은 물음입니다.</li><li><b>이름을 가린 두 답</b> A와 B가 어떤 모델인지 보여 주지 않습니다. 유명한 이름에 끌리지 않게 하려는 것입니다.</li><li><b>아래 단추 넷</b> "A가 낫다, 둘 다 좋다, 둘 다 별로다, B가 낫다" 가운데 고릅니다.</li><li><b>오른쪽 색깔 표</b> 왼쪽 모델이 위쪽 모델을 이긴 비율입니다. 파랄수록 많이 이겼고 빨갈수록 많이 졌습니다. 맨 윗줄이 온통 파란 GPT-4 Turbo가 가장 셉니다.</li></ol><dl class="fx-w"><div><dt>in-the-wild prompts</dt><dd>사람들이 실제로 한 질문</dd></div><div><dt>Assistant</dt><dd>답하는 모델</dd></div><div><dt>Elo</dt><dd>이기고 진 기록으로 매기는 점수, 체스에서 씀</dd></div></dl><p class="fx-g"><b>그래서</b> 채점표를 만들 수 없는 일은 <b>사람의 선택을 모아</b> 순위를 매길 수 있습니다. 대신 사람은 길고 친절한 답을 좋아하는 버릇이 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=20" target="_blank" rel="noopener">13강 슬라이드 p.20</a></p></figcaption></figure>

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

좋은 점도 있지만 조심할 것이 있습니다. 모두가 그 점수를 올리려고만 하면, 점수와 실력이 어긋나기 시작합니다. 이것이 <a class="term" href="#c-goodhart">굿하트의 법칙</a>입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">점수를 높이라고만 하면 어떤 일이 생기는지 보여 주는 사례를 한 장에 모았습니다. 게임, 답을 매기는 채점 모델, 글쓰기입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=28" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p028.jpg" width="1280" height="720" alt="왼쪽은 배 경주 게임입니다. 점수를 올리라고 했더니 경주는 안 하고 제자리를 돌며 아이템만 먹습니다. 오른쪽 그래프는 채점 모델의 점수(점선)는 계속 오르는데 진짜 품질(실선)은 어느 순간 꺾이는 모습입니다" loading="lazy"><i style="left:3.4%;top:50%">1</i><i style="left:31.4%;top:48%">2</i><i style="left:58.4%;top:66%">3</i><i style="left:69.4%;top:57%">4</i></a><figcaption><p class="fx-o">"<b>점수가 목표가 되면 그 점수는 더 이상 좋은 점수가 아니다.</b>" 네모 안의 이 문장을 세 사례가 보여 줍니다.</p><p class="fx-q">왼쪽 그림, 가운데 그래프, 오른쪽 글을 차례로 봅니다. 그래프는 오른쪽으로 갈수록 <b>채점 모델의 점수에 더 맞춰 고른</b> 답입니다.</p><ol class="fx-s"><li><b>왼쪽: 배 경주 게임</b> 점수를 높이라고 가르쳤더니, 결승선에 가지 않고 제자리를 돌며 아이템만 계속 먹었습니다.</li><li><b>가운데 그래프의 점선</b> 채점 모델이 준 점수(Proxy)입니다. 계속 오릅니다.</li><li><b>실선</b> 진짜 품질(Gold)입니다. 오르다가 <b>꺾여 내려옵니다.</b> 색은 채점 모델의 크기이고, 작은 채점 모델(보라)일수록 빨리 꺾입니다.</li><li><b>오른쪽 글</b> "글을 길이로 채점하면 좋은 글이 아니라 긴 글이 나온다."</li></ol><dl class="fx-w"><div><dt>Goodhart's Law</dt><dd>굿하트의 법칙</dd></div><div><dt>Proxy</dt><dd>대신 재는 점수</dd></div><div><dt>Gold</dt><dd>진짜 품질</dd></div><div><dt>RM</dt><dd>채점 모델</dd></div><div><dt>KL distance</dt><dd>처음 모델에서 멀어진 정도, 곧 많이 훈련한 정도</dd></div><div><dt>measure</dt><dd>재는 자</dd></div><div><dt>target</dt><dd>목표</dd></div></dl><p class="fx-g"><b>그래서</b> 시험 점수는 실력의 <b>그림자</b>입니다. 그림자를 쫓으면 실력에서 멀어집니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=28" target="_blank" rel="noopener">13강 슬라이드 p.28</a></p></figcaption></figure>


## 2. 에이전트 시험의 생김새

### 2.1 무엇이 다른가

보통 시험은 답을 보고, 에이전트 시험은 일한 뒤에 바뀐 것을 봅니다.

| | 보통 시험 | 에이전트 시험 |
|---|---|---|
| 받는 것 | 질문 | 할 일 + 일할 환경 |
| 하는 것 | 한 번 답함 | 여러 번 행동하고 살펴봄 |
| 내는 것 | 글 | 일한 기록 + **바뀐 환경** |

<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=30">p.30</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">할 일을 주는 데서 채점까지, 시험 하나가 돌아가는 순서를 따라가 보겠습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=33" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p033.jpg" width="1280" height="720" alt="왼쪽부터 문제, 에이전트, 환경, 제출, 채점입니다. 11강에서 본 그림과 같습니다. 훈련장과 시험장은 같은 모양입니다" loading="lazy"><i style="left:2.4%;top:35%">1</i><i style="left:26.4%;top:42%">2</i><i style="left:39.4%;top:35%">3</i><i style="left:60.4%;top:42%">4</i><i style="left:74.4%;top:35%">5</i></a><figcaption><p class="fx-o">에이전트 시험은 <b>문제, 에이전트, 환경, 제출, 채점</b> 다섯 조각으로 되어 있습니다.</p><p class="fx-q">왼쪽에서 오른쪽으로 갑니다. 에이전트와 환경 사이의 두 화살표만 <b>여러 번 되풀이</b>됩니다.</p><ol class="fx-s"><li><b>문제 글</b> "이 명령으로 영상을 줄였는데 그대로 커요. 봐 줄래요?"</li><li><b>에이전트</b> 읽고 일을 시작합니다.</li><li><b>환경</b> 터미널, 브라우저, 흉내 낸 세상, 진짜 세상입니다. 행동하고 결과를 보며 여러 번 오갑니다.</li><li><b>제출</b> 고친 코드 같은 결과물입니다.</li><li><b>채점</b> 시험을 돌리거나, 기준표로 보거나, 견줘 고릅니다.</li></ol><dl class="fx-w"><div><dt>Task formulation</dt><dd>문제를 어떻게 냈나</dd></div><div><dt>Evaluation protocol</dt><dd>어떻게 재나</dd></div><div><dt>Problem Statement</dt><dd>문제 글</dd></div><div><dt>Verification</dt><dd>채점</dd></div><div><dt>Rubrics</dt><dd>기준표</dd></div><div><dt>Preference</dt><dd>나은 것 고르기</dd></div></dl><p class="fx-g"><b>그래서</b> 처음 보는 시험이라도 "<b>무엇을 시키나, 어디서 하나, 어떻게 채점하나</b>" 셋만 물으면 정체가 보입니다. 11강의 훈련 환경과 같은 모양입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=33" target="_blank" rel="noopener">13강 슬라이드 p.33</a></p></figcaption></figure>

### 2.2 세 부품을 고르기

**문제**는 자세한 부탁에서 막연한 목표까지 있습니다.

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=34" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p034.jpg" width="1280" height="720" alt="왼쪽은 &quot;글루텐 없는 과자, 30달러 이하&quot;처럼 또렷합니다. 오른쪽으로 갈수록 &quot;이겨라&quot;처럼 목표만 줍니다" loading="lazy"><i style="left:10.4%;top:46%">1</i><i style="left:30.4%;top:46%">2</i><i style="left:50.4%;top:46%">3</i><i style="left:70.4%;top:46%">4</i></a><figcaption><p class="fx-o">시험마다 <b>얼마나 자세히 시키는지</b>가 다릅니다.</p><p class="fx-q">네모 하나가 시험 하나입니다. 왼쪽은 해야 할 것을 다 알려 주고, 오른쪽으로 갈수록 목표만 줍니다. 네모 아래의 붉은 글씨는 무엇을 알려 주었는지입니다.</p><ol class="fx-s"><li><b>WebShop: 다 알려 줌</b> "글루텐 없는 과자, 30달러 이하." 물건, 조건, 값이 모두 있습니다.</li><li><b>SWE-bench: 버그 신고</b> "이 함수가 이런 때 틀린 값을 낸다." 사람끼리 쓴 글이라 알아서 짐작할 것이 있습니다.</li><li><b>τ-bench: 물어봐야 앎</b> "최근 주문 때문에 도움이 필요해요." 진짜 바라는 것은 손님이 숨기고 있어 <b>대화로</b> 알아내야 합니다.</li><li><b>CodeClash: 목표만</b> "코드를 고쳐서 이겨라." 무엇을 고칠지도 스스로 정합니다.</li></ol><dl class="fx-w"><div><dt>Fully specified instruction</dt><dd>빠짐없이 적은 지시</dd></div><div><dt>Open-ended goal</dt><dd>열린 목표</dd></div><div><dt>deliverable</dt><dd>내야 할 결과물</dd></div><div><dt>only an objective, no steps</dt><dd>목표만 있고 순서는 없음</dd></div></dl><p class="fx-g"><b>그래서</b> 오른쪽으로 갈수록 실제 일에 가깝지만, 틀렸을 때 <b>무엇을 못했는지</b> 알기는 어려워집니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=34" target="_blank" rel="noopener">13강 슬라이드 p.34</a></p></figcaption></figure>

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

**채점**(<a class="term" href="#c-verifier">검증기</a>)은 두 질문으로 나뉩니다. 첫째, 정해진 답과 견주나요, 남과 견주나요? 둘째, 됐다와 안 됐다로만 말하나요, 점수를 주나요?

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p036.jpg" width="1280" height="720" alt="왼쪽 위(통과/탈락, 정답과 비교)가 가장 흔합니다. 오른쪽 위는 상대와 겨뤄 이기고 지는 것, 아래 줄은 부분 점수를 주는 것입니다" loading="lazy"><i style="left:9.4%;top:41%">1</i><i style="left:40.4%;top:41%">2</i><i style="left:9.4%;top:66%">3</i><i style="left:40.4%;top:66%">4</i><i style="left:70.4%;top:56%">5</i></a><figcaption><p class="fx-o">두 질문을 엇갈리면 채점 방법이 <b>네 칸</b>으로 나뉩니다.</p><p class="fx-q">가로가 첫 질문입니다. 왼쪽은 정해진 답과, 오른쪽은 다른 에이전트나 사람과 견줍니다. 세로가 둘째 질문입니다. 위는 합격과 불합격, 아래는 점수입니다.</p><ol class="fx-s"><li><b>왼쪽 위: 정해진 답과 견줘 합격/불합격</b> 가장 흔합니다. 답이 같은지, 시험을 통과하는지, 끝난 상태가 맞는지 봅니다.</li><li><b>오른쪽 위: 상대와 겨뤄 이기고 짐</b> 체스처럼 순위를 매깁니다.</li><li><b>왼쪽 아래: 부분 점수</b> 조건을 몇 개 맞혔나, 게임에서 몇 점, 돈을 얼마 벌었나입니다.</li><li><b>오른쪽 아래: 사람을 1로 놓고 견주기</b> "사람 전문가의 몇 배인가"로 나타냅니다.</li><li><b>오른쪽 순위표</b> 맨 위 사람 전문가가 1.000배이고 AI는 0.2배 안팎입니다. 오른쪽 아래 칸의 실제 예입니다.</li></ol><dl class="fx-w"><div><dt>Static</dt><dd>정해진 기준과</dd></div><div><dt>Relative</dt><dd>다른 상대와</dd></div><div><dt>Binary</dt><dd>합격 아니면 불합격</dd></div><div><dt>Continuous</dt><dd>이어지는 점수</dd></div><div><dt>Partial credit</dt><dd>부분 점수</dd></div><div><dt>Net worth</dt><dd>가진 돈</dd></div><div><dt>State checks</dt><dd>끝난 상태 확인</dd></div></dl><p class="fx-g"><b>그래서</b> 합격/불합격은 뚜렷하지만 "아깝게 틀린 것"과 "손도 못 댄 것"을 똑같이 0점으로 칩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=36" target="_blank" rel="noopener">13강 슬라이드 p.36</a></p></figcaption></figure>

### 2.3 규칙도 시험의 일부

같은 시험이라도 어떻게 풀게 하느냐에 따라 점수가 달라집니다. 이것이 **평가 프로토콜**입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=37">p.37</a>

<figure class="pic">
<div class="cols three">
<div class="box c-plan"><span class="bt">몇 번</span>한 문제를 몇 번 풀게 하나</div>
<div class="box c-env"><span class="bt">언제까지</span>단계, 시간, 돈의 한도</div>
<div class="box c-llm"><span class="bt">어떤 모델 설정</span>생각하는 정도, 무작위성</div>
<div class="box c-tool"><span class="bt">어떤 하네스</span>모델을 감싸는 프로그램을 정해 주나, 각자 쓰나. 인터넷은?</div>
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

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">이 가운데 가장 유명한 SWE-bench를 자세히 보겠습니다. 실제 프로그램의 버그를 고치고, 그 프로그램에 딸린 시험으로 채점합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=42" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p042.jpg" width="1280" height="720" alt="SWE-bench입니다. 위의 세 테스트는 고치기 전 ✕, 고친 뒤 ✓여야 하고, 아래 둘은 원래도 되던 것이라 계속 ✓여야 합니다. 새로 고치되 다른 것을 망가뜨리지 말라는 뜻입니다" loading="lazy"><i style="left:10.4%;top:40%">1</i><i style="left:35.4%;top:40%">2</i><i style="left:65.4%;top:53%">3</i><i style="left:65.4%;top:66%">4</i></a><figcaption><p class="fx-o">버그 신고가 들어가서 <b>고친 코드</b>가 나오고, 그것을 <b>시험으로 돌려 보는</b> 흐름입니다.</p><p class="fx-q">왼쪽에서 오른쪽으로 갑니다. 오른쪽 표의 ✕는 실패, ✓는 통과입니다. 첫 칸이 고치기 전, 둘째 칸이 고친 뒤입니다.</p><ol class="fx-s"><li><b>문제: 버그 신고 + 코드 전체</b> 실제 사람이 GitHub에 올린 신고입니다. 어느 파일을 고칠지는 알려 주지 않습니다.</li><li><b>모델이 고친 것</b> 파일 몇 개를 고친 묶음을 냅니다. 초록 +는 새로 넣은 파일, 빨간 −는 지운 파일입니다.</li><li><b>위 세 시험: ✕ → ✓</b> 고치기 전에는 실패, 고친 뒤에는 통과해야 합니다. <b>버그가 정말 고쳐졌나</b>를 봅니다.</li><li><b>아래 두 시험: ✓ → ✓</b> 원래 되던 것이 여전히 되어야 합니다. <b>다른 것을 망가뜨리지 않았나</b>를 봅니다.</li></ol><dl class="fx-w"><div><dt>Issue</dt><dd>버그 신고</dd></div><div><dt>Codebase</dt><dd>코드 전체</dd></div><div><dt>Generated PR</dt><dd>모델이 고친 묶음</dd></div><div><dt>Pre PR</dt><dd>고치기 전</dd></div><div><dt>Post PR</dt><dd>고친 뒤</dd></div><div><dt>Unit Tests</dt><dd>기능 시험</dd></div></dl><p class="fx-g"><b>그래서</b> 답을 글로 채점하지 않고 <b>실제로 돌려서</b> 채점합니다. 그래서 여러 방식으로 고쳐도 되고, 채점은 자동입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=42" target="_blank" rel="noopener">13강 슬라이드 p.42</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">이번에는 오래 하는 일입니다. 물건을 사서 채우고 값을 매기는 자판기 장사를 <b>몇 달 치</b> 맡깁니다. 진짜 자판기 대신 프로그램이 손님과 거래처를 흉내 냅니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=49" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p049.jpg" width="1280" height="720" alt="VendingBench에서는 메일로 물건을 주문하고, 값을 매기고, 돈을 걷습니다. 오래 버티며 장사하는 힘을 봅니다" loading="lazy"><i style="left:2.4%;top:44%">1</i><i style="left:17.4%;top:38%">2</i><i style="left:17.4%;top:58%">3</i><i style="left:46.4%;top:38%">4</i><i style="left:66.4%;top:38%">5</i></a><figcaption><p class="fx-o">에이전트가 <b>도구로 장사를 꾸려 가고</b>, 마지막에 가진 재산으로 점수를 받습니다.</p><p class="fx-q">왼쪽의 세상, 가운데 초록 상자의 도구, 오른쪽의 에이전트를 차례로 본 뒤 맨 오른쪽 결과표를 봅니다.</p><ol class="fx-s"><li><b>왼쪽: 흉내 낸 세상</b> 거래처와의 메일, 손님들의 구매를 프로그램이 흉내 냅니다.</li><li><b>초록 위: 먼 곳에서 하는 일</b> 메일 쓰기, 인터넷 검색, 잔고 확인입니다.</li><li><b>초록 아래: 자판기에서 하는 일</b> 물건 채우기, 값 매기기, 재고 보기, 돈 걷기입니다.</li><li><b>오른쪽: 에이전트</b> 위가 주인, 아래가 심부름을 맡는 작은 에이전트입니다.</li><li><b>결과표</b> 1등 모델은 평균 2,217달러를 벌어 사람(844달러)보다 많았습니다. 그런데 <b>가장 못했을 때</b>는 476달러로 사람보다 적습니다.</li></ol><dl class="fx-w"><div><dt>Net worth</dt><dd>가진 돈 전부</dd></div><div><dt>Units sold</dt><dd>판 개수</dd></div><div><dt>(mean)</dt><dd>평균</dd></div><div><dt>(min)</dt><dd>가장 못했을 때</dd></div><div><dt>Days until sales stop</dt><dd>장사가 멈춘 날</dd></div><div><dt>inventory</dt><dd>재고</dd></div><div><dt>supplier</dt><dd>거래처</dd></div></dl><p class="fx-g"><b>그래서</b> 하나하나는 쉬운 일인데 오래 하면 무너집니다. 주문을 잊거나 엉뚱한 일에 매달립니다. <b>꾸준함</b>을 재는 시험입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=49" target="_blank" rel="noopener">13강 슬라이드 p.49</a></p></figcaption></figure>

## 4. 좋은 시험의 조건 일곱

시험이 이렇게 많으니 고르는 기준이 필요합니다. 먼저 일곱 가지를 훑고, 그 가운데 셋을 그림으로 봅니다.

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

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">첫째 조건 "어렵다"부터 봅니다. 시험은 한번 만들면 그대로인데 모델은 계속 좋아집니다. 그래서 같은 시험의 <b>가장 높은 점수</b>가 해마다 올라갑니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=54" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p054.jpg" width="1280" height="720" alt="처음에는 너무 어려워 다 못하고, 나중에는 다 맞힙니다. 초록 구간일 때만 쓸모가 있습니다" loading="lazy"><i style="left:15.4%;top:81%">1</i><i style="left:33.4%;top:32%">2</i><i style="left:82.4%;top:32%">3</i></a><figcaption><p class="fx-o">시험에는 <b>쓸모 있는 때</b>가 따로 있습니다. 너무 어려워도, 너무 쉬워져도 차이를 재지 못합니다.</p><p class="fx-q">가로는 시험이 나온 뒤 흐른 시간, 세로는 그때 가장 높은 점수입니다. 초록으로 칠한 구간이 쓸모 있는 때입니다.</p><ol class="fx-s"><li><b>왼쪽 끝: 막 나왔을 때</b> 너무 어려워 모두 10점쯤입니다. 누가 나은지 알 수 없습니다.</li><li><b>초록 구간: 쓸모 있는 때</b> 점수가 10점대에서 70점 가까이 오르는 동안입니다. 잘하는 모델과 못하는 모델이 갈립니다.</li><li><b>오른쪽 끝: 꽉 참</b> 모두 100점 가까이입니다. 더는 차이를 재지 못합니다.</li></ol><dl class="fx-w"><div><dt>Launch</dt><dd>처음 나온 때</dd></div><div><dt>Saturated</dt><dd>꽉 차 더 오르지 않음</dd></div><div><dt>Best score</dt><dd>그때의 최고 점수</dd></div><div><dt>useful window</dt><dd>쓸모 있는 구간</dd></div><div><dt>capability gap</dt><dd>능력의 모자란 부분</dd></div></dl><p class="fx-g"><b>그래서</b> 초등학교 시험으로 대학생을 견줄 수 없는 것과 같습니다. 그래서 시험은 계속 새로 만들어야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=54" target="_blank" rel="noopener">13강 슬라이드 p.54</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">셋째 조건 "갈라낸다"입니다. 다섯 모델에게 시험 두 가지를 보게 했다고 해 봅시다. 이해를 돕는 예시 숫자입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=56" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p056.jpg" width="1280" height="720" alt="왼쪽처럼 모두 90점 근처면 누가 나은지 알 수 없습니다. 오른쪽처럼 흩어져야 시험입니다" loading="lazy"><i style="left:7.4%;top:31%">1</i><i style="left:59.4%;top:31%">2</i></a><figcaption><p class="fx-o">좋은 시험은 <b>모델 사이의 차이를 드러내는</b> 시험입니다.</p><p class="fx-q">막대 하나가 모델 하나입니다. 왼쪽 시험과 오른쪽 시험에서 <b>막대 높이가 얼마나 다른지</b> 견줘 보세요.</p><ol class="fx-s"><li><b>왼쪽: 몰려 있음</b> 89, 90, 91, 90, 92점입니다. 누가 나은지 말할 수 없습니다. 이 정도 차이는 운으로도 생깁니다.</li><li><b>오른쪽: 흩어져 있음</b> 18, 34, 47, 61, 78점입니다. 순서가 한눈에 보입니다.</li></ol><dl class="fx-w"><div><dt>Clustered</dt><dd>몰려 있는</dd></div><div><dt>can't tell systems apart</dt><dd>구별할 수 없음</dd></div><div><dt>Spread</dt><dd>흩어진</dd></div><div><dt>clear ranking</dt><dd>뚜렷한 순위</dd></div><div><dt>Discriminative</dt><dd>잘 가려내는</dd></div></dl><p class="fx-g"><b>그래서</b> 점수가 <b>높은</b> 시험이 아니라 점수가 <b>갈리는</b> 시험이 쓸모 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=56" target="_blank" rel="noopener">13강 슬라이드 p.56</a></p></figcaption></figure>

이 조건들은 **서로 당깁니다.** "정말 재미있는 드라마를 써라"는 어렵고 자연스럽지만 채점하기가 어렵습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=58">p.58</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">마지막 조건 "오래간다"입니다. 시험 문제가 인터넷에 퍼지면 모델이 훈련하다 읽고 외워 버립니다. 채점의 허점을 찾아 속이기도 합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=60" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p060.jpg" width="1280" height="720" alt="오래가게 하는 방법 셋입니다. 일부 문제를 숨기고, 새 문제를 계속 넣고, 채점기의 구멍을 막습니다" loading="lazy"><i style="left:8.4%;top:40%">1</i><i style="left:36.4%;top:40%">2</i><i style="left:65.4%;top:40%">3</i></a><figcaption><p class="fx-o">시험을 <b>외우거나 속이지 못하게</b> 지키는 세 가지 방법입니다.</p><p class="fx-q">칸 하나가 방법 하나입니다. 칸 아래의 기울어진 글씨는 그렇게 한 시험의 이름입니다.</p><ol class="fx-s"><li><b>자물쇠: 일부를 숨기기</b> 문제를 다 공개하면 모델이 훈련하다 읽어 버립니다.</li><li><b>화살표: 새 문제 넣기</b> 모델이 공부를 마친 날 <b>뒤에</b> 나온 문제는 외웠을 수 없습니다.</li><li><b>방패: 튼튼한 채점</b> 꼼수로 통과할 구멍을 막습니다.</li></ol><dl class="fx-w"><div><dt>Private test sets</dt><dd>숨긴 문제</dd></div><div><dt>Refreshed tasks</dt><dd>새로 간 문제</dd></div><div><dt>training cutoffs</dt><dd>모델이 공부를 마친 날</dd></div><div><dt>Robust graders</dt><dd>튼튼한 채점기</dd></div><div><dt>contamination</dt><dd>문제가 미리 새어 나감</dd></div><div><dt>gaming</dt><dd>꼼수 쓰기</dd></div></dl><p class="fx-g"><b>그래서</b> 학교 시험과 똑같습니다. 기출문제를 그대로 내면 실력이 아니라 <b>암기력</b>을 재게 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=60" target="_blank" rel="noopener">13강 슬라이드 p.60</a></p></figcaption></figure>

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

시험이 좋아도 점수를 엉터리로 낼 수 있습니다. 점수를 낼 때 지킬 것이 넷 있습니다.

### 5.1 공정하게

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">같은 모델에게 같은 시험을 보게 하면서 <b>조건만</b> 바꿨다고 해 봅시다. 바꾸는 것은 모델을 감싸는 프로그램과, 몇 번 풀게 하느냐입니다. 이해를 돕는 예시 숫자입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=65" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p065.jpg" width="1280" height="720" alt="같은 모델이라도 기본 틀로 한 번 풀면 48%, 다듬은 틀로 61%, 다섯 번 풀어 가장 좋은 것을 고르면 72%입니다(설명용 숫자). 규칙이 다르면 견줄 수 없습니다" loading="lazy"><i style="left:10.4%;top:53%">1</i><i style="left:25.4%;top:46%">2</i><i style="left:40.4%;top:41%">3</i><i style="left:54.4%;top:36%">4</i></a><figcaption><p class="fx-o">모델은 그대로인데 <b>어떻게 재느냐</b>만으로 점수가 크게 달라집니다.</p><p class="fx-q">막대 셋을 왼쪽부터 보고, 오른쪽 글에서 무엇을 똑같이 맞춰야 하는지 봅니다.</p><ol class="fx-s"><li><b>48%: 기본 틀, 한 번</b> 가장 단순한 프로그램에 넣고 한 번만 풀게 했습니다.</li><li><b>61%: 다듬은 틀, 한 번</b> 이 시험에 맞게 프로그램을 손봤습니다.</li><li><b>72%: 다듬은 틀, 다섯 번 중 최고</b> 다섯 번 풀고 가장 좋은 것만 셉니다.</li><li><b>오른쪽: 맞춰야 할 것들</b> 쓰는 프로그램과 도구, 시간과 돈의 한도, 모델 설정, 몇 번 풀 수 있나, 인터넷을 써도 되나입니다.</li></ol><dl class="fx-w"><div><dt>Scaffold</dt><dd>모델을 감싸는 프로그램</dd></div><div><dt>attempt</dt><dd>시도</dd></div><div><dt>best of 5</dt><dd>다섯 번 중 최고</dd></div><div><dt>Budgets</dt><dd>한도</dd></div><div><dt>leaderboard</dt><dd>순위표</dd></div><div><dt>deviate</dt><dd>규칙에서 벗어남</dd></div></dl><p class="fx-g"><b>그래서</b> 광고에 "72%!"라고 적혀 있으면 먼저 <b>어떤 조건이었나</b>를 물어야 합니다. 조건이 다르면 견줄 수 없습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=65" target="_blank" rel="noopener">13강 슬라이드 p.65</a></p></figcaption></figure>

### 5.2 다시 할 수 있게

모델 이름과 날짜, 하네스 버전, 데이터 버전, 무작위 씨앗까지 모두 적어 둡니다. 다른 사람이 같은 숫자를 얻을 수 있어야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=66">p.66</a>

### 5.3 숨김없이

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">두 모델이 같은 코딩 시험에서 70%와 67%를 받았습니다. 앞의 모델이 더 나을까요? 점수 옆에 오차와 비용도 적어 보겠습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=67" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/slides/p067.jpg" width="1280" height="720" alt="겉으로는 70% &gt; 67%입니다. 그런데 오차가 ±4%, ±6%라 이 차이는 우연일 수 있습니다. 게다가 한 문제에 21.63달러와 7.23달러, 세 배나 비쌉니다" loading="lazy"><i style="left:32.4%;top:34%">1</i><i style="left:42.4%;top:34%">2</i><i style="left:53.4%;top:34%">3</i><i style="left:67.4%;top:34%">4</i></a><figcaption><p class="fx-o">점수만 보면 위 모델이 낫지만, <b>함께 적힌 숫자</b>까지 보면 그렇게 말하기 어렵습니다.</p><p class="fx-q">한 줄이 모델 하나입니다. 칸을 왼쪽부터 하나씩 넘기며 두 줄을 견줍니다.</p><ol class="fx-s"><li><b>pass@1: 한 번에 푼 비율</b> 70% 대 67%입니다. 위 모델이 나아 보입니다.</li><li><b>± CI: 오차</b> 위는 66~74%, 아래는 61~73% 사이 어딘가라는 뜻입니다. 두 범위가 크게 겹치니 <b>우연일 수 있습니다.</b></li><li><b>Cost / task: 문제당 비용</b> 21.63달러 대 7.23달러입니다. 위가 세 배 비쌉니다.</li><li><b>Output tokens와 Steps</b> 위 모델이 두 배 넘게 길게 씁니다. 걸음 수는 비슷합니다.</li></ol><dl class="fx-w"><div><dt>CI (confidence interval)</dt><dd>진짜 값이 있을 만한 범위</dd></div><div><dt>Output tokens</dt><dd>써 낸 글의 양</dd></div><div><dt>Steps</dt><dd>걸음 수</dd></div><div><dt>At face value</dt><dd>겉으로만 보면</dd></div><div><dt>Transparent</dt><dd>숨김없이 밝히는</dd></div></dl><p class="fx-g"><b>그래서</b> 3점 차이는 믿기 어렵고, 비용 세 배는 확실합니다. 이 표만 본다면 아래 모델을 고를 까닭도 충분합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=67" target="_blank" rel="noopener">13강 슬라이드 p.67</a></p></figcaption></figure>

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
