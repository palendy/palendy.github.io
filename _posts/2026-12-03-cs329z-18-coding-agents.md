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
- 모델에게 맞는 도구를 쥐여 주자 같은 모델의 점수가 약 10배가 됐습니다.
- 모델이 세지자 두꺼운 도구는 다시 얇아졌습니다. 이제 **100줄**이면 됩니다.
</div>

이 수업의 거의 모든 것이 여기 모입니다. 도구(4강), 하네스(5강), 설계(6강), 훈련(11강), 시험(13강)이 모두 나옵니다.

## 1. 코딩 에이전트란

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=6" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p006.jpg" width="1280" height="720" alt="1강에서 본 고리입니다. 모델이 행동하고, 세상이 답하고, 다시 행동합니다. 여기서 세상이 터미널이고 행동이 명령어이면 코딩 에이전트입니다" loading="lazy"></a><figcaption>1강에서 본 고리입니다. 모델이 행동하고, 세상이 답하고, 다시 행동합니다. 여기서 세상이 <b>터미널</b>이고 행동이 <b>명령어</b>이면 코딩 에이전트입니다 · 18강 슬라이드 p.6</figcaption></figure>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=13" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p013.jpg" width="1280" height="720" alt="아래에서 위로 갈수록 사람이 편해집니다. 어떻게 할지 다 쓰기(코드) → 무엇인지 증명식으로 쓰기 → 예시 보여 주기 → 그냥 말하기" loading="lazy"></a><figcaption>아래에서 위로 갈수록 사람이 편해집니다. 어떻게 할지 다 쓰기(코드) → 무엇인지 증명식으로 쓰기 → 예시 보여 주기 → <b>그냥 말하기</b> · 18강 슬라이드 p.13</figcaption></figure>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=29" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p029.jpg" width="1280" height="720" alt="왼쪽이 정답입니다. 가운데는 모양이 달라 비슷함 23점이지만 돌리면 맞고, 오른쪽은 한 글자만 달라 86점이지만 돌리면 틀립니다" loading="lazy"></a><figcaption>왼쪽이 정답입니다. 가운데는 모양이 달라 비슷함 23점이지만 돌리면 <b>맞고</b>, 오른쪽은 한 글자만 달라 86점이지만 돌리면 <b>틀립니다</b> · 18강 슬라이드 p.29</figcaption></figure>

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

처음 방법은 <a class="term" href="#c-rag">RAG</a>였습니다. 관련 파일을 찾아 주고 고치게 했습니다. 다음으로 터미널을 줬는데 모델이 헤맸습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=53">p.53~55</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=59" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p059.jpg" width="1280" height="720" alt="같은 버그를 세 가지 도구로 찾는 모습입니다. 왼쪽(터미널만)은 폴더를 하나씩 뒤지며 헤매고, 가운데는 결과를 끝도 없이 넘깁니다. 오른쪽은 &quot;딱 하나 나왔습니다&quot;라고 짧게 알려 주니 바로 찾아갑니다" loading="lazy"></a><figcaption>같은 버그를 세 가지 도구로 찾는 모습입니다. 왼쪽(터미널만)은 폴더를 하나씩 뒤지며 헤매고, 가운데는 결과를 끝도 없이 넘깁니다. 오른쪽은 "딱 하나 나왔습니다"라고 <b>짧게 알려 주니</b> 바로 찾아갑니다 · 18강 슬라이드 p.59</figcaption></figure>

사람과 모델은 불편한 곳이 다릅니다.

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">모델이 힘든 것</span>긴 출력에 파묻힘<br>마우스와 화면을 못 씀<br>한번 실수하면 줄줄이 틀림</div>
<div class="box c-tool"><span class="bt">그래서 해 준 것</span>짧게 간추린 검색 결과<br>한 번에 100줄씩 보기<br>문법이 틀리면 저장을 막음<br>지난 실수는 기록에서 지움</div>
</div>
</figure>

이것이 2024년의 **SWE-agent**이고, 이런 층을 <a class="term" href="#c-aci">에이전트-컴퓨터 인터페이스</a>라고 합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p058.jpg" width="1280" height="720" alt="왼쪽은 터미널로 고치다 여러 줄이 어긋난 줄 모릅니다. 가운데는 틀린 채 저장돼 되돌리기 어렵습니다. 오른쪽은 저장 전에 &quot;들여쓰기 오류입니다&quot;라고 알려 줍니다" loading="lazy"></a><figcaption>왼쪽은 터미널로 고치다 여러 줄이 어긋난 줄 모릅니다. 가운데는 틀린 채 저장돼 되돌리기 어렵습니다. 오른쪽은 저장 전에 "들여쓰기 오류입니다"라고 알려 줍니다 · 18강 슬라이드 p.58</figcaption></figure>

<figure class="pic">
<p class="lab">SWE-bench를 풀어낸 비율, 같은 GPT-4 Turbo</p>
<div class="bars">
<div><span>파일 찾아 주기(RAG)</span><span class="tr"><span style="width:6.5%"></span></span><span class="v">1.3%</span></div>
<div class="hot"><span>SWE-agent</span><span class="tr"><span style="width:62.4%"></span></span><span class="v">12.5%</span></div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=61">p.61</a></figcaption>
</figure>

### 4.2 도구 하나하나의 값

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=62" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p062.jpg" width="1280" height="720" alt="도구를 하나씩 바꾸면 점수가 어떻게 되는지 봤습니다. 노란 얼굴이 고른 설계(18.0)입니다. 가운데 Search를 보세요. 나쁜 검색(12.0)은 검색이 없는 것(15.7)보다 못합니다" loading="lazy"></a><figcaption>도구를 하나씩 바꾸면 점수가 어떻게 되는지 봤습니다. 노란 얼굴이 고른 설계(18.0)입니다. 가운데 Search를 보세요. <b>나쁜 검색(12.0)은 검색이 없는 것(15.7)보다 못합니다</b> · 18강 슬라이드 p.62</figcaption></figure>

도구는 많이 줄수록 좋은 것이 아닙니다. 4강에서 배운 것이 숫자로 나왔습니다.

### 4.3 여러 갈래

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">SWE-agent</span>모델이 매 걸음을 정함</div>
<div class="box c-plan"><span class="bt">Agentless</span>정하지 않음. 찾기 → 고치기 → 확인, 늘 같은 순서<small>훨씬 싼데 꽤 잘함</small></div>
<div class="box c-mem"><span class="bt">SWE-search</span>여러 길을 가 보고, 막히면 되돌아옴<small>더 비싸고 더 잘함</small></div>
<div class="box c-llm"><span class="bt">OpenHands</span>도구를 넓혀 웹도 쓰게<small>코딩 에이전트가 곧 만능 에이전트?</small></div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=66">p.66~69</a></figcaption>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=68" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p068.jpg" width="1280" height="720" alt="Agentless입니다. 위 파란 칸에서 고칠 곳을 좁히고, 아래에서 고친 코드 여럿을 만들어 테스트로 고릅니다. 에이전트 없이 순서만으로 겨룬 워크플로입니다" loading="lazy"></a><figcaption>Agentless입니다. 위 파란 칸에서 고칠 곳을 좁히고, 아래에서 고친 코드 여럿을 만들어 테스트로 고릅니다. 에이전트 없이 순서만으로 겨룬 <a class="term" href="#c-wfagent">워크플로</a>입니다 · 18강 슬라이드 p.68</figcaption></figure>

그런데 2025년 중반이 되자 거의 모두 **에이전트 쪽**으로 모였습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=65">p.65</a>

### 4.4 다시 얇아지다

<figure class="pic">
<div class="flow">
<div class="st"><b>2023 InterCode</b>터미널만<br><small>헤맴</small></div>
<div class="st c-plan"><b>2024 SWE-agent</b>맞춤 도구<br><small>약 10배</small></div>
<div class="st c-tool"><b>2025 mini-SWE-agent</b>다시 터미널만<br><small><b>100줄</b>, 74% 넘음</small></div>
<div class="st hot"><b>2025 live-SWE-agent</b>필요한 도구를 스스로 만듦</div>
</div>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=70" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p070.jpg" width="1280" height="720" alt="&quot;에이전트가 100배 단순해도 거의 똑같이 잘하면 어떨까?&quot; 파이썬 100줄짜리 에이전트가 SWE-bench Verified에서 74%를 넘었습니다" loading="lazy"></a><figcaption>"에이전트가 100배 단순해도 거의 똑같이 잘하면 어떨까?" 파이썬 100줄짜리 에이전트가 SWE-bench Verified에서 74%를 넘었습니다 · 18강 슬라이드 p.70</figcaption></figure>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=76" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p076.jpg" width="1280" height="720" alt="모델을 발표할 때 쓰인 시험들입니다. 앞의 둘은 1년 넘게 쓰였는데, 새 시험은 몇 달 만에 바뀌기도 합니다" loading="lazy"></a><figcaption>모델을 발표할 때 쓰인 시험들입니다. 앞의 둘은 1년 넘게 쓰였는데, 새 시험은 몇 달 만에 바뀌기도 합니다 · 18강 슬라이드 p.76</figcaption></figure>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=82" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/slides/p082.jpg" width="1280" height="720" alt="지금까지는 &quot;여기가 이상해요&quot;라는 신고가 있었습니다. 이제는 코드만 주고 무엇이 잘못됐는지부터 찾게 합니다. 16강의 시험에서 신고 글이 사라진 셈입니다" loading="lazy"></a><figcaption>지금까지는 "여기가 이상해요"라는 신고가 있었습니다. 이제는 코드만 주고 <b>무엇이 잘못됐는지부터</b> 찾게 합니다. 16강의 시험에서 신고 글이 사라진 셈입니다 · 18강 슬라이드 p.82</figcaption></figure>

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
