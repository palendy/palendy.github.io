---
title: "에이전트 설계 패턴 — 워크플로, 추론과 행동, 컨텍스트 관리"
subtitle: "CS 329Z 6강 · 에이전트 설계 패턴과 스캐폴드, 그리고 Pi 해부"
date: 2026-11-28 00:16:00 +0900
categories: [lectures, agent-design]
tags: [Design Patterns, ReAct, Reflexion, CodeAct, Context Management, Agent Harness]
summary: "워크플로 패턴 다섯 가지, 추론과 행동 패턴(ReAct, Reflexion, CRITIC, CodeAct, ReWOO, LLMCompiler), 컨텍스트 관리 패턴 다섯 가지, 그리고 최소주의 하네스 Pi의 설계를 정리합니다."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 6
lecture_date: "2026-10-12 (월)"
part: "3부 · 프레임워크와 에이전트 설계"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 6강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>6강 · Agent Design Patterns &amp; Scaffolds · 2026-10-12 (월) · 4주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/JC_pLC5EX_w" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 패턴은 그대로 가져다 쓰는 정답이 아니라, 자기 환경에 맞게 **다듬어 쓰는 출발점**입니다.
- 워크플로 패턴은 프롬프트 체이닝, 라우팅, 병렬화, 오케스트레이터-워커, 평가자-최적화자 다섯 가지이고, 실제 시스템은 이들을 조합합니다.
- 추론과 행동 패턴에서 살아남은 교훈은 넷입니다. 행동 전에 생각하기(ReAct), **외부 피드백으로** 반성하기(Reflexion, CRITIC), 행동을 코드로 쓰기(CodeAct), 계획을 먼저 세우기(ReWOO, LLMCompiler).
- 컨텍스트 관리는 **집중**(지금 필요한 것만 남기기)과 **연속성**(목표와 진행 상황을 잃지 않기) 사이의 줄다리기이고, 이벤트 로그, 메모리 오프로딩, 압축, 관찰 마스킹, 컨텍스트 격리 다섯 가지 방법이 있습니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본 슬라이드와 영상입니다. 아래 글은 슬라이드 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#view=FitH" title="CS 329Z 6강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 11MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/JC_pLC5EX_w" loading="lazy" title="CS 329Z 6강 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">강의 영상 · <a href="https://youtu.be/JC_pLC5EX_w" rel="noopener">YouTube에서 보기</a></p></div>

## 1. 패턴은 반쯤 구운 빵이다

강의는 소프트웨어 디자인 패턴 이야기로 시작합니다. 『엔터프라이즈 애플리케이션 아키텍처 패턴』을 쓴 Martin Fowler — 리팩터링이라는 말을 대중화한 바로 그 사람 — 은 패턴을 이렇게 표현했습니다. 패턴은 **반쯤 구워진 상태**라서, 늘 직접 마저 굽고 자기 환경에 맞춰야 한다.

에이전트도 마찬가지입니다. 내려야 할 설계 결정은 많고, 이번 강의에서 소개하는 패턴은 실제로는 상황에 맞게 고쳐 쓰게 됩니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=3" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p003.jpg" alt="소프트웨어 디자인 패턴의 고전(GoF)과 싱글턴 패턴 (원본 슬라이드 p.3)" loading="lazy"></a><figcaption>소프트웨어 디자인 패턴의 고전(GoF)과 싱글턴 패턴 · 출처: Stanford CS 329Z 6강 슬라이드 p.3 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: refactoring.guru · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=3" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

학습 목표는 세 가지입니다. 워크플로와 에이전트의 흔한 설계 패턴을 정의하고, 컨텍스트 관리 패턴들을 서로 비교하고, 실제로 쓰이는 하네스(Pi)에 들어 있는 설계 결정을 뜯어봅니다.

## 2. 워크플로와 에이전트, 다시 한번

제어 흐름이 어디에 있는지로 시스템을 나누면 세 가지입니다.

- 모델이 큰 시스템의 작은 부품인 경우 — 그냥 GPT-6 Sol을 부르는 것
- 로직이 프로그램에 있는 **워크플로** — 이메일 분류기, 뉴스 요약기
- 제어 흐름을 모델이 쥐는 **에이전트** — 고객 상담, 코딩 에이전트

워크플로는 제어 흐름이 코드에 있어서 예측하기 쉽고, 에이전트는 LLM이 다음 단계를 고르므로 상황에 유연하게 대응합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=10" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p010.jpg" alt="예측 가능성과 자율성의 맞교환: 워크플로는 예측 가능하고 에이전트는 유연하다 (원본 슬라이드 p.10)" loading="lazy"></a><figcaption>예측 가능성과 자율성의 맞교환: 워크플로는 예측 가능하고 에이전트는 유연하다 · 출처: Stanford CS 329Z 6강 슬라이드 p.10 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=10" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| | 워크플로 | 에이전트 |
|---|---|---|
| 제어 흐름 | 코드 | LLM |
| 적응 방식 | 미리 짜 둔 분기, 경로, 반복 | 관찰을 보고 다음 단계를 고름 |
| 잘 맞는 과제 | 구조가 분명하고 반복되는 과제 | 탐색과 유연한 판단이 필요한 과제 |
| 예 | 상담 티켓 분류, 정책 검색, 자동 답장 초안 | 도구로 조사해 상담 티켓 해결 |

실제 시스템은 둘을 섞는 경우가 대부분입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">예측 가능성과 유연성, 그림으로 보기</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>워크플로와 에이전트의 차이를 그림 두 장으로 확인합니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/06/slides/p010.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p010.jpg" alt="주체성과 예측 가능성의 관계 그래프 (원본 슬라이드 p.10)" loading="lazy"></a><figcaption><b class="step-t">주체성이 늘면 예측 가능성은 줄어든다</b><span class="cap-row"><span class="lbl">그림에서</span>가로축은 주체성(agency), 세로축은 예측 가능성입니다. 왼쪽 위에 workflows, 오른쪽 아래에 agents가 있고, 그 사이를 곡선이 잇습니다. 곡선은 처음엔 천천히 내려가다 오른쪽 끝에서 뚝 떨어집니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>모델에게 결정권을 조금 줄 때는 예측 가능성을 크게 잃지 않지만, 대부분을 맡기면 <b>무슨 일을 할지 미리 알기 어려워집니다</b>. 그러니 "정말 모델이 정해야 하는 결정"만 모델에게 맡기는 게 요령입니다.</span><span class="src">원본 슬라이드 p.10 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=10" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p011.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p011.jpg" alt="달력 예제의 워크플로 그래프와 에이전트 그래프 (원본 슬라이드 p.11)" loading="lazy"></a><figcaption><b class="step-t">같은 일, 두 가지 그래프</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 5강 달력 예제의 워크플로 그래프(start → extract → pick_emoji → add_to_calendar → end, 중간에 끝으로 빠지는 길 하나), 오른쪽은 같은 일을 하는 에이전트 그래프(start → model ↔ tools, model → end)입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>왼쪽은 갈 수 있는 길이 <b>그림에 다 그려져</b> 있습니다. 오른쪽은 model과 tools 사이를 몇 번 오갈지, 어떤 도구를 부를지가 그림에 없고 실행할 때 모델이 정합니다. 같은 기능이라도 디버깅 난이도가 전혀 다릅니다.</span><span class="src">원본 슬라이드 p.11 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=11" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 3. 워크플로 패턴 다섯 가지

분류는 Anthropic의 "Building Effective Agents"(2024)를 따릅니다. 하나씩 보겠습니다.

**프롬프트 체이닝.** 큰 과제를 작은 단계로 나눠 차례로 처리합니다. 공장의 조립 라인과 같습니다. 지연이 늘어나는 대신 정확도가 오르고, 나누면 도움이 되는 복잡한 과제에 맞습니다.

**라우팅.** 입력을 분류해 알맞은 LLM(모델이나 프롬프트가 다른)으로 보냅니다. 병원 접수처가 증상을 듣고 진료과를 정해 주는 것과 비슷합니다. 범주마다 다르게 처리해야 하는 과제에 쓰고, 쉬운 입력은 작은 모델로 보내 **비용과 시간을 아낄** 수도 있습니다.

**병렬화.** 일을 여러 갈래로 나눠 동시에 처리합니다. 두 가지 방식이 있습니다. 서로 독립적인 일을 나누는 **섹셔닝**(예: 질문이 안전한지 판정하면서 동시에 질문 처리하기)과, 같은 입력을 여러 번 처리해 집계기가 결론을 내리는 **투표**입니다.

**오케스트레이터-워커.** LLM 하나가 과제를 그때그때 나눠 워커 LLM에게 맡깁니다. 하위 작업이 어떤 종류이고 몇 개가 될지 **미리 알 수 없을 때** 씁니다. 병렬화와 비슷해 보이지만, 하위 작업을 실행 중에 만든다는 점이 다릅니다.

**평가자-최적화자.** LLM 하나가 답을 만들고 다른 LLM이 평가와 피드백을 주는 루프입니다. 작가와 편집자의 관계입니다. 슬라이드는 이 패턴이 통하려면 두 조건이 필요하다고 적어 둡니다. 피드백을 말로 분명히 표현할 수 있어야 하고, LLM이 그런 피드백을 실제로 줄 수 있어야 합니다. 그리고 생성기가 그 피드백으로 **정말 나아지는지**도 확인해야 합니다.

| 패턴 | 언제 쓰나 | 대가 |
|---|---|---|
| 프롬프트 체이닝 | 과제를 고정된 하위 단계로 나눌 수 있을 때 | 지연 증가 |
| 라우팅 | 입력 유형마다 처리 방식이 다를 때 | 분류가 틀리면 엉뚱한 경로로 감 |
| 병렬화 | 독립적인 측면을 동시에 보거나, 같은 일을 여러 번 해 집계할 때 | 호출 수 증가 |
| 오케스트레이터-워커 | 하위 작업의 종류와 개수를 미리 모를 때 | 조정 비용 |
| 평가자-최적화자 | 평가 기준이 분명하고 피드백으로 실제 개선될 때 | 반복 비용 |

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">워크플로 패턴 다섯 가지, 원본 그림으로</span><span class="deep-m">슬라이드 5장</span></summary>
<div class="deep-body">
<p>Anthropic 글의 그림으로 다섯 패턴을 하나씩 봅니다. 상자가 어떻게 이어져 있는지만 보면 차이가 바로 보입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/06/slides/p016.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p016.jpg" alt="프롬프트 체이닝 구조 (원본 슬라이드 p.16)" loading="lazy"></a><figcaption><b class="step-t">프롬프트 체이닝</b><span class="cap-row"><span class="lbl">그림에서</span>In → LLM Call 1 → Gate → LLM Call 2 → LLM Call 3 → Out. Gate에서 Pass면 다음으로, Fail이면 Exit로 빠집니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>예를 들어(해설용 예시) 광고 문구를 쓰고(1) → 규정 위반이 없는지 코드로 확인하고(Gate) → 번역하고(2) → 길이를 다듬습니다(3). 중간 Gate가 있어서 <b>앞 단계가 망가지면 뒤 단계로 넘기지 않습니다</b>. 단계가 늘어나는 만큼 느려지지만 각 단계는 쉬워집니다.</span><span class="src">원본 슬라이드 p.16 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=16" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p017.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p017.jpg" alt="라우팅 구조 (원본 슬라이드 p.17)" loading="lazy"></a><figcaption><b class="step-t">라우팅</b><span class="cap-row"><span class="lbl">그림에서</span>In → LLM Call Router → LLM Call 1, 2, 3 중 하나(점선) → Out.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>점선은 "셋 중 하나만 간다"는 뜻입니다. 환불 문의는 환불 전용 프롬프트로, 기술 문의는 기술 전용 프롬프트로 보냅니다. 쉬운 질문은 <b>작고 싼 모델로</b> 보내 비용을 아끼는 데도 씁니다.</span><span class="src">원본 슬라이드 p.17 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=17" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p018.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p018.jpg" alt="병렬화 구조 (원본 슬라이드 p.18)" loading="lazy"></a><figcaption><b class="step-t">병렬화</b><span class="cap-row"><span class="lbl">그림에서</span>In → LLM Call 1, 2, 3(실선, 동시에) → Aggregator → Out. 아래 설명: 섹셔닝(독립적인 일을 나눔, 예: 질문의 안전성 판정과 처리를 동시에), 투표(같은 입력을 여러 번 처리해 집계기가 결론).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>라우팅과 달리 화살표가 실선이라 <b>셋 다 동시에</b> 갑니다. 섹셔닝은 서로 다른 일을, 투표는 같은 일을 여러 번 시키는 것입니다. 투표는 1강의 Self-Consistency와 같은 아이디어입니다.</span><span class="src">원본 슬라이드 p.18 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=18" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p019.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p019.jpg" alt="오케스트레이터-워커 구조 (원본 슬라이드 p.19)" loading="lazy"></a><figcaption><b class="step-t">오케스트레이터-워커</b><span class="cap-row"><span class="lbl">그림에서</span>In → Orchestrator → LLM Call 1, 2, 3(점선) → Synthesizer → Out. 설명: 하나의 LLM이 과제를 동적으로 나눠 워커에게 맡긴다, 하위 작업의 종류와 수를 미리 알기 어려울 때 유용하다, 병렬화와 비슷하지만 하위 작업이 동적으로 생긴다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>병렬화 그림과 거의 같은데 화살표가 점선입니다. 워커가 몇 개 생길지 <b>실행해 봐야 안다</b>는 뜻입니다. 예를 들어 코드 수정 요청이 오면, 고쳐야 할 파일이 몇 개인지는 코드를 봐야 알 수 있습니다.</span><span class="src">원본 슬라이드 p.19 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=19" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p020.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p020.jpg" alt="평가자-최적화자 구조 (원본 슬라이드 p.20)" loading="lazy"></a><figcaption><b class="step-t">평가자-최적화자</b><span class="cap-row"><span class="lbl">그림에서</span>In → LLM Call Generator → (Solution) → LLM Call Evaluator → Accepted면 Out, Rejected + Feedback이면 다시 Generator로 돌아갑니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>작가와 편집자가 원고를 주고받는 구조입니다. 다섯 패턴 중 유일하게 <b>루프</b>가 있습니다. 그래서 언제 멈출지(최대 반복 횟수)를 정해 두지 않으면 비용이 끝없이 늘 수 있습니다.</span><span class="src">원본 슬라이드 p.20 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=20" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=23" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p023.jpg" alt="패턴 조합의 실제 예: STORM (원본 슬라이드 p.23)" loading="lazy"></a><figcaption>패턴 조합의 실제 예: STORM · 출처: Stanford CS 329Z 6강 슬라이드 p.23 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Shao et al. (2024), arXiv:2402.14207 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=23" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

실제 시스템은 이 패턴들의 조합입니다. 강사진 연구실의 **STORM**을 보겠습니다. 위키피디아 스타일 글을 쓰려고 먼저 여러 관점을 정하고, 관점마다 질문자가 전문가 역할 LLM과 대화하며 자료를 모읍니다(오케스트레이터-워커, 실제로는 병렬화에 가까움). 그다음 개요를 만들고 고쳐 가며(평가자-최적화자에 가까움) 글을 씁니다. **Archon**은 한 걸음 더 나갑니다. 생성, 순위 매기기, 융합, 비평, 검증 같은 추론 시간 기법을 어떤 순서로 조합할지를 **자동으로 탐색**합니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">STORM과 Archon, 원본으로 보기</span><span class="deep-m">슬라이드 8장</span></summary>
<div class="deep-body">
<p>패턴을 조합한 실제 시스템 두 개를 그림과 숫자로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/06/slides/p022.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p022.jpg" alt="STORM 입력과 출력 예시 (원본 슬라이드 p.22)" loading="lazy"></a><figcaption><b class="step-t">STORM이 하는 일</b><span class="cap-row"><span class="lbl">그림에서</span>"2024년 화롄 지진에 대해 알고 싶어"라는 입력이 STORM을 거쳐, 목차(배경, 지질 구조, 피해, 대응 등)가 달린 위키피디아 형식의 긴 글로 나옵니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>검색 몇 번으로 끝나는 짧은 답이 아니라, <b>출처가 달린 긴 보고서</b>를 쓰는 시스템입니다. 이런 일은 한 번의 LLM 호출로는 안 되고 여러 단계로 나눠야 합니다.</span><span class="src">원본 슬라이드 p.22 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=22" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p023.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p023.jpg" alt="STORM의 관점 기반 질의응답 파이프라인 (원본 슬라이드 p.23)" loading="lazy"></a><figcaption><b class="step-t">STORM의 단계</b><span class="cap-row"><span class="lbl">그림에서</span>① 주제 t로 관련 글을 조사 → ② 여러 관점 정하기 → ③ 관점마다 위키피디아 작성자 역할 LLM이 질문 q를 하고, 전문가 역할 LLM이 ④ 질의를 나누고 ⑤ 검색하고 걸러 ⑥ 종합해 답 a를 줌 → 대화들을 모으고 → ⑦ 바로 초안 개요를 만든 뒤 ⑧ 대화 내용으로 개요를 다듬음.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사람이 취재하는 방식을 흉내 냅니다. 혼자 검색어를 떠올리는 대신, <b>여러 관점의 질문자가 전문가를 인터뷰</b>하게 해서 더 다양한 질문이 나오게 합니다. 전문가의 답은 신뢰할 만한 출처에서만 가져옵니다.</span><span class="src">원본 슬라이드 p.23 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=23" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p024.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p024.jpg" alt="STORM 그림 위에 표시한 워크플로 패턴 (원본 슬라이드 p.24)" loading="lazy"></a><figcaption><b class="step-t">STORM 안의 패턴들</b><span class="cap-row"><span class="lbl">그림에서</span>같은 그림에 빨간 상자로 패턴 이름이 붙습니다. 조사부터 초안까지는 프롬프트 체이닝, 관점별 인터뷰 전체는 오케스트레이터-워커(이 경우엔 병렬화에 가까움), 질문자와 전문가의 대화 루프는 대략 평가자-최적화자, 대화들을 모으는 부분은 병렬화.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>한 시스템 안에 다섯 패턴 중 넷이 들어 있습니다. 실제 시스템은 <b>패턴 하나를 고르는 게 아니라 여러 개를 겹쳐 쓴다</b>는 것을 보여 주는 예입니다.</span><span class="src">원본 슬라이드 p.24 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=24" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p025.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p025.jpg" alt="STORM의 자동 평가 결과 표 (원본 슬라이드 p.25)" loading="lazy"></a><figcaption><b class="step-t">STORM 결과</b><span class="cap-row"><span class="lbl">그림에서</span>자동 평가 표입니다. 사람이 쓴 글과 비교한 ROUGE-1은 직접 생성 25.62, RAG 28.52, oRAG 44.26, STORM <b>45.82</b>. 개체 재현율은 oRAG 12.57, STORM 14.10. 1~5점 채점에서 흥미 3.99, 구성 4.82, 관련성 4.45, 포괄성 4.88입니다. 개요 단계를 뺀 STORM은 점수가 떨어집니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>맨 아래 줄 "개요 단계 없이"가 중요합니다. 개요를 먼저 다듬는 단계를 빼면 구성과 포괄성 점수가 내려갑니다. <b>단계 하나하나가 실제로 기여하는지</b>를 이렇게 빼 보며 확인하는 것이 좋은 실험 설계입니다.</span><span class="src">원본 슬라이드 p.25 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=25" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p026.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p026.jpg" alt="Archon 구조 탐색 프레임워크 (원본 슬라이드 p.26)" loading="lazy"></a><figcaption><b class="step-t">Archon: 조합을 자동으로 찾는다</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 입력은 목표 벤치마크, 추론 호출 예산, 사용 가능한 LLM, 추론 시간 기법 목록입니다. 가운데 최적화기가 베이지안 최적화로 구조를 제안하고 벤치마크에서 평가하기를 반복하고, 오른쪽에 최적화된 Archon 구조가 나옵니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>STORM은 사람이 패턴을 조합했습니다. Archon은 <b>어떤 기법을 어떤 순서로 몇 개 쌓을지를 탐색 문제로</b> 풉니다. 5강의 DSPy 옵티마이저가 프롬프트를 고쳤다면, Archon은 구조를 고칩니다.</span><span class="src">원본 슬라이드 p.26 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=26" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p027.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p027.jpg" alt="Archon의 추론 시간 기법 표 (원본 슬라이드 p.27)" loading="lazy"></a><figcaption><b class="step-t">Archon의 부품</b><span class="cap-row"><span class="lbl">그림에서</span>표에 일곱 기법이 있습니다. Generator(후보 답 생성), Fuser(여러 후보를 하나로 합침), Critic(후보마다 강점과 약점 작성), Ranker(상위 K개 고르기), Verifier(추론이 검증된 후보만 남기기), Unit Test Generator(후보를 평가할 단위 테스트 생성), Unit Test Evaluator(테스트로 후보 채점). 각각 입력, 출력, 호출 비용, 적용 영역이 적혀 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>레고 블록처럼 생각하면 됩니다(해설용 비유). 각 블록은 "후보 여러 개를 받아 무언가를 해서 돌려준다"는 같은 모양이라 <b>자유롭게 쌓을 수 있습니다</b>. 단위 테스트 두 개는 코드나 수학처럼 정답 확인이 되는 과제에서만 씁니다.</span><span class="src">원본 슬라이드 p.27 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=27" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p028.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p028.jpg" alt="수학 벤치마크용 Archon 구조 (원본 슬라이드 p.28)" loading="lazy"></a><figcaption><b class="step-t">수학용으로 찾은 구조</b><span class="cap-row"><span class="lbl">그림에서</span>Prompt → Generator 4개(서로 다른 오픈 모델) → Critic → Ranker → Fuser 4개 → Verifier → Fuser → Output. 아래: 각 생성기에서 5개씩 샘플링.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사람이라면 이렇게 짜기 어려울 구조입니다. 생성, 비판, 순위, 합치기, 검증을 <b>층층이</b> 쌓았습니다. 오픈 모델만으로 만들었다는 점도 눈여겨볼 만합니다.</span><span class="src">원본 슬라이드 p.28 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=28" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p029.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p029.jpg" alt="추론 예산에 따른 Archon 성능 (원본 슬라이드 p.29)" loading="lazy"></a><figcaption><b class="step-t">예산이 늘수록 계속 오른다</b><span class="cap-row"><span class="lbl">그림에서</span>가로축은 추론 토큰 예산(10K~100K), 세로축은 ArenaHardAuto, MATH, CodeContests 평균 점수입니다. 파란 Archon 선이 예산을 늘릴수록 계속 올라 약 76%에 닿고, AFlow, ADAS는 60%대에서 멈춥니다. 점선은 MoA와 o1의 점수입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>다른 자동 설계 방법들은 예산을 더 줘도 어느 순간 멈추는데, Archon은 <b>더 쓸수록 더 좋아집니다</b>. 추론 시간에 계산을 더 쓰는 것(test-time scaling)을 구조 탐색으로 잘 활용한 결과입니다.</span><span class="src">원본 슬라이드 p.29 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=29" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

슬라이드는 워크플로의 장점을 한 줄로 정리합니다. 에이전트보다 재현하고 디버깅하기 쉽다.

## 4. 추론과 행동 패턴

도구를 정하는 것만으로는 부족합니다. LLM이 **어떻게 생각하고, 어떻게 환경과 상호작용할지**도 설계해야 합니다. 강의는 논문 다섯 묶음을 차례로 봅니다.

### 4.1 ReAct

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=34" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p034.jpg" alt="ReAct: 추론과 행동을 번갈아 (원본 슬라이드 p.34)" loading="lazy"></a><figcaption>ReAct: 추론과 행동을 번갈아 · 출처: Stanford CS 329Z 6강 슬라이드 p.34 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yao et al. (2023), arXiv:2210.03629 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=34" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

ReAct(2023)의 메시지는 단순합니다. 행동하기 전에 생각하라. 흥미로운 건 원 논문의 결과입니다. 프롬프트만으로는 부족했고, **파인튜닝을 해야** 성능이 가장 좋았습니다. 그로부터 몇 년 뒤, 모델을 에이전트로 쓰기 위한 파인튜닝은 사후학습의 표준 단계가 되었습니다. 행동 전에 생각을 쓰게 하는 습관은 지금까지도 이어집니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">ReAct, 원본 그림과 표</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>1강에서 본 ReAct를 이번에는 학습 방식과 숫자 중심으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/06/slides/p034.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p034.jpg" alt="Standard, CoT, Act-only, ReAct 비교 (원본 슬라이드 p.34)" loading="lazy"></a><figcaption><b class="step-t">네 가지 방식 비교</b><span class="cap-row"><span class="lbl">그림에서</span>같은 Apple Remote 질문을 (1a) 바로 답하기, (1b) CoT, (1c) 행동만, (1d) ReAct로 푼 결과입니다. 앞의 셋은 빨간 X, ReAct만 초록 체크입니다. (1c) 행동만 하는 방식은 검색은 하지만 생각 줄이 없어서, Front Row 검색이 실패한 뒤 다음 검색어를 제대로 고르지 못합니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>(1c)가 핵심 비교 대상입니다. 같은 검색 도구를 써도 <b>생각 한 줄이 없으면</b> 실패를 보고 계획을 고치지 못합니다. "Front Row를 못 찾았으니 Front Row (software)로 찾아보자"는 판단이 바로 생각 줄에서 나옵니다.</span><span class="src">원본 슬라이드 p.34 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=34" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p035.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p035.jpg" alt="PaLM 크기별 프롬프트와 파인튜닝 결과 (원본 슬라이드 p.35)" loading="lazy"></a><figcaption><b class="step-t">프롬프트만으로는 부족했다</b><span class="cap-row"><span class="lbl">그림에서</span>PaLM 모델 크기(8B, 62B, 540B)별 HotpotQA 점수입니다. 왼쪽은 프롬프트만 쓴 경우, 오른쪽은 파인튜닝한 경우입니다. 프롬프트만 쓰면 작은 모델에서 ReAct가 오히려 낮지만, 파인튜닝하면 8B와 62B 모두에서 ReAct가 가장 높습니다. 특히 62B 파인튜닝 ReAct가 540B 프롬프트보다 높습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>2022년 모델들은 예시 몇 개만 보고 Thought-Act-Obs 형식을 잘 따라 하지 못했습니다. <b>형식 자체를 학습시켜야</b> 효과가 났습니다. 지금 모델들이 처음부터 에이전트로 잘 동작하는 건, 사후학습 단계에서 이런 데이터를 대량으로 학습하기 때문입니다.</span><span class="src">원본 슬라이드 p.35 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=35" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p036.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p036.jpg" alt="Act와 ReAct의 점수 비교 (원본 슬라이드 p.36)" loading="lazy"></a><figcaption><b class="step-t">생각 한 줄의 효과</b><span class="cap-row"><span class="lbl">그림에서</span>PaLM-540B 프롬프트 결과입니다. Act는 HotpotQA 25.7, Fever 58.9이고 ReAct는 27.4, 60.9입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>두 방식의 차이는 Thought 줄이 있느냐뿐입니다. 그것만으로 두 과제 모두 약 2점씩 오릅니다. 행동 전에 생각을 쓰게 하는 습관은 <b>지금도 거의 모든 에이전트에 남아 있습니다</b>.</span><span class="src">원본 슬라이드 p.36 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=36" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 4.2 Reflexion과 CRITIC

사람은 시험을 망치면 오답 노트를 씁니다. **Reflexion**(2023)은 LLM에게 같은 일을 시킵니다. 실패하면 평가 결과를 보고 "무엇이 틀렸고 다음엔 어떻게 할지"를 적게 하고, 이 반성문을 다음 시도의 컨텍스트에 넣습니다. 시도를 거듭할수록 정확도가 올랐고, 과거 궤적을 그대로 보여 줄 때보다 **반성문을 넣었을 때** 효과가 더 컸습니다.

그런데 함정이 있습니다. 후속 연구(Huang et al.)는 외부 신호 없이 LLM이 자기 답만 보고 평가하게 하면 성능이 오히려 **떨어진다**는 것을 보였습니다. 틀린 답을 낸 사람이 자기 답안을 채점하면, 어디가 틀렸는지 모르고 넘어가기 쉬운 것과 같습니다. Reflexion이 통한 건 테스트 결과 같은 **환경의 외부 피드백**을 썼기 때문입니다.

슬라이드는 여기에 단서를 하나 붙입니다. 이 발견은 추론 모델 **이전**의 것이고, 지금의 추론 모델은 추론 과정 안에서 상당히 잘 스스로 고친다는 것. 그래서 요즘은 반성을 별도 단계로 강제하기보다 모델의 추론 안에 녹아 있는 경우가 많습니다.

**CRITIC**(2024)은 다른 방향으로 갔습니다. 검증하는 쪽에 검색 엔진이나 코드 실행기 같은 **외부 도구**를 쥐여 주면 검증이 나아집니다. 검증기 자체를 에이전트로 만든 겁니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">Reflexion과 자기 수정의 한계, 원본으로 보기</span><span class="deep-m">슬라이드 5장</span></summary>
<div class="deep-body">
<p>반성이 언제 통하고 언제 안 통하는지 원본 그래프와 표로 확인합니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/06/slides/p038.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p038.jpg" alt="Reflexion 구조도와 알고리즘 (원본 슬라이드 p.38)" loading="lazy"></a><figcaption><b class="step-t">Reflexion 알고리즘</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 구조도에 Actor, Evaluator, Self-reflection 세 LM과 짧은 기억(궤적), 긴 기억(경험)이 있습니다. 오른쪽 의사코드: 첫 시도를 하고 평가하고 반성문을 써서 mem에 넣는다. 통과하지 못했고 최대 시도 수보다 적으면, mem을 보며 새로 시도하고, 평가하고, 반성문을 추가하고, 반복한다. 아래 핵심 통찰: 평가와 반성을 행동 LLM의 "기억"(컨텍스트)으로 바꾼다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"기억"이라고 했지만 실체는 <b>프롬프트에 붙는 글</b>입니다. 가중치를 바꾸는 학습이 아니라, 다음 시도의 컨텍스트에 "지난번엔 이래서 실패했다"를 넣어 주는 것입니다. 그래서 어떤 모델에든 바로 쓸 수 있습니다.</span><span class="src">원본 슬라이드 p.38 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=38" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p039.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p039.jpg" alt="의사결정, 프로그래밍, 추론 과제의 Reflexion 예시 (원본 슬라이드 p.39)" loading="lazy"></a><figcaption><b class="step-t">세 종류 과제의 반성 예시</b><span class="cap-row"><span class="lbl">그림에서</span>의사 결정(ALFWorld: 냄비를 찾다 헤매고, "싱크대부터 볼 것"이라는 반성 후 성공), 프로그래밍(단위 테스트가 실패하자 "괄호 짝을 잘못 셌다"는 반성 후 수정), 추론(HotpotQA: 첫 답이 틀리자 "질문을 잘못 읽었다"는 반성 후 정답).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>세 경우 모두 반성의 재료가 되는 <b>외부 신호</b>가 있습니다. 환경의 실패 메시지, 테스트 결과, 정답 여부입니다. 이게 다음 장들에서 중요해집니다.</span><span class="src">원본 슬라이드 p.39 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=39" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p040.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p040.jpg" alt="HotpotQA에서 Reflexion 효과 (원본 슬라이드 p.40)" loading="lazy"></a><figcaption><b class="step-t">효과는 반성문에서 나온다</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 HotpotQA에서 시도 횟수별 성공 비율로, CoT만, ReAct만 쓴 선은 평평하고 CoT+Reflexion, ReAct+Reflexion 선은 시도할수록 오릅니다. 오른쪽은 정답 문맥이 주어진 CoT에서 비교한 것으로, 과거 궤적만 기억으로 넣은 경우(EPM)보다 반성문까지 넣은 경우(EPM + Reflexion)가 더 높습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오른쪽 그래프가 핵심입니다. 지난 시도를 <b>그대로 보여 주는 것보다, "무엇이 틀렸는지"를 요약한 반성문</b>이 더 도움이 됩니다. 긴 실패 기록에서 교훈만 뽑아내는 일 자체가 가치가 있다는 뜻입니다.</span><span class="src">원본 슬라이드 p.40 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=40" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p041.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p041.jpg" alt="외부 피드백 없는 자기 수정의 한계 표 (원본 슬라이드 p.41)" loading="lazy"></a><figcaption><b class="step-t">외부 신호 없는 자기 수정은 해롭다</b><span class="cap-row"><span class="lbl">그림에서</span>Huang 등의 논문 "LLM은 아직 스스로 추론을 고치지 못한다"의 표입니다. GPT-3.5-Turbo에 GSM8K와 CommonSenseQA를 풀게 한 뒤 "답을 검토하고 문제를 찾아 고쳐라"라고 하면, 고친 뒤 점수가 처음보다 떨어집니다. 오른쪽에는 Reflexion은 외부 피드백을 써서 이 문제를 피했다, 이 발견은 추론 모델 이전 것이다, 지금은 반성이 추론 안에 들어 있다는 설명이 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"다시 확인해 봐"라고만 하면 모델은 <b>맞는 답을 틀린 답으로 바꾸기도</b> 합니다. 무엇이 틀렸는지 알려 주는 신호 없이 그냥 의심하게 만들면, 의심 자체가 오답을 만듭니다. 그래서 반성에는 테스트 결과 같은 바깥 근거가 필요합니다.</span><span class="src">원본 슬라이드 p.41 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=41" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p042.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p042.jpg" alt="CRITIC 루프와 반복에 따른 성능 (원본 슬라이드 p.42)" loading="lazy"></a><figcaption><b class="step-t">CRITIC: 검증기에게 도구를 쥐여 준다</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 루프: 블랙박스 LLM의 출력 → 외부 도구(위키피디아, 코드 인터프리터, 계산기, 검색 엔진, Perspective API)로 검증 → 비판 → 수정 → 다시 출력. 오른쪽 그래프는 AmbigNQ F1으로, CRITIC(도구 사용)은 반복할수록 오르고, 도구 없는 CRITIC은 거의 평평합니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>앞 장의 문제를 정면으로 푼 방법입니다. 모델 혼자 의심하게 하지 않고 <b>검색이나 코드 실행으로 사실을 확인</b>하게 합니다. 도구가 없는 버전이 거의 나아지지 않는다는 게 그래프로 보입니다. 검증기도 에이전트로 만들라는 메시지입니다.</span><span class="src">원본 슬라이드 p.42 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=42" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 4.3 CodeAct

CodeAct(2024)의 주장은 이렇습니다. 행동의 형식으로는 JSON보다 **코드**가 낫다. 슬라이드의 예를 보면 바로 이해됩니다. "스마트폰 모델 CodeAct 1을 미국, 일본, 독일, 인도 중 어디서 사는 게 가장 싼지 찾아라."

JSON 도구 호출로 하면 어떻게 될까요? 나라마다 가격을 조회하고, 환율을 조회하고, 환산하는 호출을 **한 턴에 하나씩** 해야 합니다. 네 나라면 왕복이 여덟 번 안팎으로 늘어납니다(해설용 추산). 코드로 하면? 반복문 하나로 끝납니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=45" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p045.jpg" alt="CodeAct: 반복문 하나로 끝나는 코드 행동 (원본 슬라이드 p.45)" loading="lazy"></a><figcaption>CodeAct: 반복문 하나로 끝나는 코드 행동 · 출처: Stanford CS 329Z 6강 슬라이드 p.45 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Wang et al. (2024), arXiv:2402.01030 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=45" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

```python
prices = {c: convert(lookup_price("CodeAct 1", c), to="USD")
          for c in ["USA", "Japan", "Germany", "India"]}
print(min(prices, key=prices.get))
```

*해설용 의사코드입니다.* 코드는 반복, 조건, 변수, 여러 도구의 조합을 자연스럽게 표현합니다. 게다가 LLM은 학습 때 코드를 엄청나게 많이 봤습니다. 실험에서 코드 행동은 성공률이 더 높았고, **더 적은 턴**에 과제를 끝냈습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">CodeAct, 원본 예시로 보기</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>본문에서 의사코드로 설명한 예시의 원본을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/06/slides/p044.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p044.jpg" alt="JSON 행동으로 최저가 국가를 찾는 예시 (원본 슬라이드 p.44)" loading="lazy"></a><figcaption><b class="step-t">JSON 행동으로 풀면</b><span class="cap-row"><span class="lbl">그림에서</span>지시: 스마트폰 "CodeAct 1"을 미국, 일본, 독일, 인도 중 어디서 사는 게 가장 싼지 구하라. JSON 방식 에이전트는 <code>lookup_rates(Germany)</code> → 결과 → <code>lookup_phone_price(CodeAct 1, Germany)</code> → 결과 → <code>convert_and_tax(...)</code> → … 를 나라마다 한 번에 한 호출씩 반복합니다. 중간에 "나머지 상호작용 생략"이 두 번 나오고, 마지막 답은 일본, 904.0달러입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>나라 4개 × 도구 4~5개면 <b>호출이 스무 번 가까이</b> 됩니다. 호출마다 모델이 한 번씩 돌아야 하니 느리고, 앞 결과를 다음 호출 인자로 손으로 옮겨 적다가 실수할 수도 있습니다.</span><span class="src">원본 슬라이드 p.44 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=44" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p045.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p045.jpg" alt="코드 행동으로 같은 문제를 푼 예시 (원본 슬라이드 p.45)" loading="lazy"></a><figcaption><b class="step-t">코드 행동으로 풀면</b><span class="cap-row"><span class="lbl">그림에서</span>같은 지시를 코드 한 덩어리로 풉니다. <code>for country in countries:</code> 안에서 환율 조회, 가격 조회, 세금 적용, 배송비 계산, 최종 가격 계산을 하고, <code>min(final_prices, key=final_prices.get)</code>으로 가장 싼 나라를 고릅니다. 오른쪽 주석: 코드의 제어 흐름과 데이터 흐름이 복잡한 연산을 단순하게 만든다, 기존 소프트웨어의 함수(파이썬 라이브러리)를 재사용한다. 결과는 같은 일본, 904.0.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>반복(for), 변수(final_prices), 기존 함수(min)를 그대로 씁니다. 모델은 <b>한 번에 계획 전체를 코드로</b> 쓰고, 실행은 파이썬이 합니다. 사람 개발자에게 익숙한 방식이고, 모델도 학습 데이터에서 코드를 많이 봤기 때문에 잘 씁니다.</span><span class="src">원본 슬라이드 p.45 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=45" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p046.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p046.jpg" alt="CodeAct의 모델별 성공률과 턴 수 (원본 슬라이드 p.46)" loading="lazy"></a><figcaption><b class="step-t">더 정확하고 더 적은 턴</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 모델별 성공률, 오른쪽은 평균 상호작용 턴 수입니다. 모델은 gpt-4-1106-preview, gpt-4-0613, claude-2, gpt-3.5-turbo 두 종, gemini-pro, text-davinci-003, llama-2-70b-chat이고, 대부분의 모델에서 코드 행동(초록)이 JSON(분홍)과 텍스트(회색)보다 성공률이 높고 턴 수가 적습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>GPT-4 계열에서는 성공률 차이가 크고, 턴 수도 눈에 띄게 줄어듭니다. 약한 모델에서는 차이가 작습니다. 코드를 잘 쓰는 모델일수록 <b>코드라는 형식의 이득을 더 많이</b> 봅니다.</span><span class="src">원본 슬라이드 p.46 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=46" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 4.4 계획 먼저, 실행은 나중에: ReWOO와 LLMCompiler

이 패턴의 핵심 통찰은 이렇습니다. 계획을 먼저 세우면, 에이전트의 행동 실행을 **다시 워크플로로 바꿀 수 있다**.

**ReWOO**(Reasoning WithOut Observation, 2023)는 관찰 결과를 기다리지 않고 전체 계획부터 세웁니다. "#E1 = 검색[…], #E2 = 계산[#E1을 쓴 식]"처럼 변수로 이어진 계획을 만들고, 도구들을 실행한 뒤, 마지막에 한 번 종합합니다. 매 단계 전체 기록을 다시 읽지 않으니 토큰을 적게 쓰고, 정확도도 높았습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=51" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p051.jpg" alt="LLMCompiler: 계획을 DAG로 만들어 도구를 병렬 실행 (원본 슬라이드 p.51)" loading="lazy"></a><figcaption>LLMCompiler: 계획을 DAG로 만들어 도구를 병렬 실행 · 출처: Stanford CS 329Z 6강 슬라이드 p.51 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Kim et al. (2024), arXiv:2312.04511 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=51" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**LLMCompiler**(2024)는 ReWOO에서 두 가지를 더했습니다. 계획을 의존 관계 그래프(DAG)로 만들어 서로 독립적인 호출을 **병렬로** 실행하고, 실행 중에 필요하면 다시 계획합니다. 생각해 보면 묘한 일입니다. 에이전트가 계획을 세우는 순간, 그 계획은 실행 시점에 만들어진 워크플로가 됩니다. 워크플로와 에이전트의 경계가 **실행 중에** 움직이는 겁니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">ReWOO와 LLMCompiler, 원본으로 보기</span><span class="deep-m">슬라이드 5장</span></summary>
<div class="deep-body">
<p>계획을 먼저 세우는 두 방법의 구조와 숫자를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/06/slides/p048.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p048.jpg" alt="ReWOO의 Planner, Worker, Solver (원본 슬라이드 p.48)" loading="lazy"></a><figcaption><b class="step-t">ReWOO의 세 역할</b><span class="cap-row"><span class="lbl">그림에서</span>Planner가 "Plan: 해네시가 무엇인지 검색 → #E1 = Wikipedia[Hennessy]", "Plan: 해네시의 주원료 찾기 → #E2 = LLM[#E1에서 주원료는?]" 같은 계획을 한꺼번에 씁니다. Worker는 #E1, #E2를 차례로 실행해 증거를 채우고, Solver가 계획과 증거를 모두 보고 최종 답을 씁니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>핵심은 <code>#E1</code> 같은 <b>변수</b>입니다. 아직 결과를 모르는데도 "검색 결과를 #E1이라 부르자"고 해 두면, 다음 단계를 미리 적을 수 있습니다. 그래서 모델은 계획을 한 번, 답을 한 번, 딱 두 번만 생각하면 됩니다.</span><span class="src">원본 슬라이드 p.48 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=48" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p049.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p049.jpg" alt="ReWOO와 다른 방법의 정확도-토큰 비교 (원본 슬라이드 p.49)" loading="lazy"></a><figcaption><b class="step-t">토큰은 덜, 정확도는 더</b><span class="cap-row"><span class="lbl">그림에서</span>가로축 토큰 사용량(작을수록 좋음), 세로축 정확도(높을수록 좋음)입니다. 빨간 화살표가 ReAct(초록)에서 ReWOO(보라)로 이어집니다. 공개 벤치마크(원)에서는 약 3,400토큰 0.58에서 약 1,200토큰 0.61로, 큐레이션 벤치마크(삼각형)에서는 약 1,800토큰 0.65에서 약 1,000토큰 0.70으로 옮겨 갑니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>화살표가 모두 <b>왼쪽 위</b>를 향합니다. ReAct는 매 단계 지금까지의 기록 전체를 다시 읽으니 단계가 늘수록 토큰이 쌓입니다. ReWOO는 그럴 필요가 없어서 토큰이 절반 이하로 줄고, 정확도도 오히려 오릅니다.</span><span class="src">원본 슬라이드 p.49 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=49" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p050.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p050.jpg" alt="LLMCompiler의 계획, 작업 분배, 실행 구조 (원본 슬라이드 p.50)" loading="lazy"></a><figcaption><b class="step-t">LLMCompiler 구조</b><span class="cap-row"><span class="lbl">그림에서</span>사용자 입력 "마이크로소프트 시가총액이 애플을 넘으려면 얼마나 올라야 하나?" → Function Calling Planner가 의존 관계 그래프(DAG)를 만듭니다: $1 = search(Microsoft Market Cap), $2 = search(Apple Market Cap), $3 = math($1/$2), $4 = llm($3). → Task Fetching Unit이 준비된 작업을 Executor로 보내고, Executor는 여러 도구를 동시에 실행합니다. 빨간 글씨: ReWOO와의 차이는 병렬 실행과 동적 재계획.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>$1과 $2는 서로 기다릴 필요가 없으니 <b>동시에</b> 검색하고, $3은 둘 다 끝나야 시작합니다. 컴파일러가 명령의 의존 관계를 보고 순서를 정하는 것과 같아서 이름이 LLMCompiler입니다.</span><span class="src">원본 슬라이드 p.50 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=50" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p051.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p051.jpg" alt="ReAct와 LLMCompiler 실행 비교 (원본 슬라이드 p.51)" loading="lazy"></a><figcaption><b class="step-t">ReAct와 나란히 놓고 보면</b><span class="cap-row"><span class="lbl">그림에서</span>질문 "Scott Derrickson과 Ed Wood는 같은 국적인가?" 왼쪽 ReAct는 LLM → Scott 검색 → LLM → Ed Wood 검색 → LLM → 답, 순서대로 여섯 단계입니다. 오른쪽 LLMCompiler는 계획 한 번으로 두 검색을 병렬로 실행하고 LLM이 답합니다. 아래 "지연 1.8배 단축".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>두 사람의 국적은 서로 상관없이 찾을 수 있습니다. ReAct는 그래도 하나씩 차례로 찾고, LLMCompiler는 <b>한꺼번에</b> 찾습니다. 요즘 모델들이 지원하는 병렬 도구 호출이 바로 이 아이디어입니다.</span><span class="src">원본 슬라이드 p.51 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=51" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p052.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p052.jpg" alt="LLMCompiler의 벤치마크별 정확도와 속도 향상 (원본 슬라이드 p.52)" loading="lazy"></a><figcaption><b class="step-t">LLMCompiler 숫자</b><span class="cap-row"><span class="lbl">그림에서</span>GPT 기준 표입니다. HotpotQA에서 ReAct 61.52%, LLMCompiler 62.00%에 속도 1.80배. Movie Rec.에서 3.74배, ParallelQA에서 89.38%에 2.15배, Game of 24에서 Tree-of-Thoughts 74.00% 대비 75.33%에 2.89배. 오른쪽 LLaMA-2 70B 열도 비슷한 경향입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>정확도는 비슷하거나 조금 오르고, <b>속도가 2~4배</b> 빨라집니다. 독립적인 하위 작업이 많은 과제(ParallelQA, Movie Rec.)일수록 이득이 큽니다.</span><span class="src">원본 슬라이드 p.52 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=52" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

슬라이드는 이 패턴들의 현재 위치를 이렇게 정리합니다.

| 패턴 | 지금은? |
|---|---|
| 행동 전 추론 | 여전히 유용합니다 |
| 반성 | 추론 모델의 추론 안에 들어가 있습니다 |
| 코드 행동 | 좋은 행동 형식입니다 |
| 계획 컴파일 | 주로 병렬 도구 호출로 구현합니다. 계획 자체는 여전히 중요합니다 |
| 서브에이전트 조정 | 지금도 워크플로를 쓰기도 합니다 |

## 5. 컨텍스트 관리 패턴

2강의 컨텍스트 엔지니어링이 여기서 패턴으로 정리됩니다. 출발점은 두 원칙입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=57" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p057.jpg" alt="프롬프트 엔지니어링 vs. 컨텍스트 엔지니어링 (원본 슬라이드 p.57)" loading="lazy"></a><figcaption>프롬프트 엔지니어링 vs. 컨텍스트 엔지니어링 · 출처: Stanford CS 329Z 6강 슬라이드 p.57 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Anthropic, Effective context engineering for AI agents · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=57" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

- **집중**: 지금 과제에 필요한 것만 컨텍스트에 둡니다. 전체 기록이 다 있을 필요는 없고, 정보가 너무 많으면 컨텍스트가 비대해집니다.
- **연속성**: 요구사항, 목표, 제약, 진행 상황이 보존되게 합니다. 실무에서는 KV 캐시를 지키는 것도 포함합니다.

문제는 두 원칙이 **서로 반대 방향으로 당긴다**는 겁니다. 많이 버리면 집중은 되지만 연속성이 깨지고, 다 남기면 연속성은 지키지만 집중이 흐려집니다. 아래 다섯 패턴은 이 줄다리기에서 균형을 잡는 서로 다른 방법입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">컨텍스트 엔지니어링의 출발점</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>왜 컨텍스트를 관리해야 하는지, 원본 그림으로 다시 확인합니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/06/slides/p057.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p057.jpg" alt="프롬프트 엔지니어링과 컨텍스트 엔지니어링 비교 (원본 슬라이드 p.57)" loading="lazy"></a><figcaption><b class="step-t">프롬프트 엔지니어링과 컨텍스트 엔지니어링</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 프롬프트 엔지니어링은 시스템 프롬프트와 사용자 메시지 한 번으로 끝납니다. 오른쪽 컨텍스트 엔지니어링은 문서, 도구, 메모리 파일, 이전 메시지 기록 같은 "넣을 수 있는 컨텍스트" 후보 중에서 매 턴 무엇을 컨텍스트 창에 넣을지 고르고(큐레이션), 모델 출력과 도구 결과가 다시 후보로 쌓이는 반복 구조입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>프롬프트는 한 번 잘 쓰면 끝이지만, 에이전트는 <b>매 턴 컨텍스트가 바뀝니다</b>. 그래서 "무엇을 넣고 무엇을 뺄지"를 정하는 일이 매 턴 반복되는 설계 문제가 됩니다.</span><span class="src">원본 슬라이드 p.57 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=57" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p058.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p058.jpg" alt="Claude 2.1 Needle in a Haystack (원본 슬라이드 p.58)" loading="lazy"></a><figcaption><b class="step-t">긴 컨텍스트는 다 읽히지 않는다</b><span class="cap-row"><span class="lbl">그림에서</span>4강에서 본 Claude 2.1 Needle in a Haystack 그림입니다. 문맥이 길어질수록, 문서 중간일수록 빨간(못 찾음) 칸이 많습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>컨텍스트 창이 크다고 다 넣으면 안 되는 이유입니다. <b>넣은 것을 모델이 다 활용하지 못하니</b>, 필요한 것만 골라 넣어야 합니다. 다음 장의 "집중" 원칙이 여기서 나옵니다.</span><span class="src">원본 슬라이드 p.58 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=58" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p059.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p059.jpg" alt="컨텍스트 엔지니어링의 두 원칙 (원본 슬라이드 p.59)" loading="lazy"></a><figcaption><b class="step-t">두 원칙</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 집중(Focus the Context): 지금 과제에 필요한 것만 둔다, 전체 기록이 다 있을 필요는 없다, 과한 정보는 컨텍스트 비대(context-bloat)다. 오른쪽 연속성(Preserve Continuity): 요구사항, 목표, 제약, 진행 상황이 보존되게 컨텍스트를 다룬다, 실제로는 KV 캐시를 보존한다는 뜻도 된다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"KV 캐시 보존"이 눈여겨볼 대목입니다. 2강에서 본 것처럼 앞부분이 같으면 캐시를 재사용해 비용과 속도를 아낍니다. 컨텍스트 앞부분을 자주 고치면 <b>캐시가 매번 깨져</b> 비싸집니다. 연속성은 품질뿐 아니라 비용 문제이기도 합니다.</span><span class="src">원본 슬라이드 p.59 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=59" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**영속 이벤트 로그**(OpenHands). 일어난 모든 일을 그대로 보존합니다. 로그는 덧붙이기만 하는 불변 기록이고, LLM을 부를 때마다 입력을 이 로그에서 새로 만듭니다. 외부 관찰자가 시스템 상태를 감시하는 훅을 걸 수도 있습니다.

**메모리 오프로딩**(MemGPT). 지식을 메모리나 파일에 적어 두고 컨텍스트에서는 지웁니다. 책상 위를 치우고 서랍에 넣는 것과 같습니다. 필요할 때 다시 꺼내 와야 하고, 7강에서 자세히 다룹니다.

**압축**(compaction). LLM이 이전의 추론, 행동, 관찰을 요약해 더 적은 토큰으로 줄입니다. 압축 자체를 에이전트처럼 하게 하는 것도 도움이 됩니다.

**관찰 마스킹**. LLM으로 요약하는 대신 오래된 관찰(도구 출력)을 그냥 **잘라 냅니다**. 관찰이 아주 길어지는 코딩 에이전트에서 특히 쓸모가 있습니다. 놀라운 건 슬라이드가 인용한 연구(Lindenbauer et al.)의 결과입니다. 코딩 에이전트에서 이 단순한 방법이 LLM 요약과 **비슷하거나 더 나은** 비용 대비 성능을 냈습니다.

**컨텍스트 격리**. 특정 일을 서브에이전트에 맡기고, 주 컨텍스트에는 지금 과제에 실제로 필요한 것만 남깁니다. 점진적 공개(progressive disclosure)도 같은 계열입니다. 처음부터 모든 도구와 맥락을 넣지 않고, 스킬 파일처럼 필요할 때 꺼내 보게 합니다. 8강에서 서브에이전트를 더 다룹니다.

| 패턴 | 방법 | 장점 | 주의할 점 |
|---|---|---|---|
| 영속 이벤트 로그 | 모든 일을 불변 이벤트로 저장, LLM 입력은 매번 재구성 | 원본 보존, 외부 관찰 훅 | 재구성 규칙을 잘 짜야 함 |
| 메모리 오프로딩 | 지식을 파일이나 메모리로 빼고 컨텍스트에서 제거 | 컨텍스트 공간 확보 | 필요할 때 다시 찾아야 함 |
| 압축 | LLM이 이전 기록을 요약 | 토큰을 크게 줄임 | 무엇을 남길지 정하기 어려움 |
| 관찰 마스킹 | 오래된 도구 출력을 잘라 냄 | 단순하고 저렴함 | 잘린 정보가 나중에 필요할 수 있음 |
| 컨텍스트 격리 | 서브에이전트, 점진적 공개 | 주 컨텍스트를 깨끗하게 유지 | 결과를 주고받는 형식을 설계해야 함 |

이 방법들은 함께 쓸 수 있습니다. 지식을 메모리로 옮긴 다음 압축할 수도 있고, 이벤트 로그로 컨텍스트를 만들면서 관찰을 잘라 낼 수도 있습니다. 실제 시스템은 대부분 여러 방법을 섞습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">컨텍스트 관리 패턴, 원본 그림으로</span><span class="deep-m">슬라이드 11장</span></summary>
<div class="deep-body">
<p>본문 표의 다섯 패턴을 원본 그림으로 하나씩 보고, 다음 강의로 이어지는 지도까지 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/06/slides/p062.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p062.jpg" alt="OpenHands 이벤트 스트림 구조 (원본 슬라이드 p.62)" loading="lazy"></a><figcaption><b class="step-t">OpenHands의 이벤트 스트림</b><span class="cap-row"><span class="lbl">그림에서</span>가운데 Event Stream에 행동과 관찰이 번갈아 쌓입니다(메시지, 파이썬 실행, 명령 실행, 브라우저 조작과 각각의 관찰). 왼쪽 에이전트는 이벤트 기록을 읽고 다음 행동을 만들고, 오른쪽 Agent Runtime(Docker 샌드박스 안의 bash, 파이썬, 브라우저)이 행동을 실행해 관찰을 돌려줍니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>모든 것이 <b>하나의 이벤트 목록</b>으로 기록됩니다. 에이전트도 런타임도 사용자도 이 목록에 쓰고 읽습니다. 데이터베이스의 거래 기록처럼, 원본 기록은 절대 지우지 않습니다.</span><span class="src">원본 슬라이드 p.62 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=62" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p063.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p063.jpg" alt="OpenHands 이벤트 로그에서 LLM 입력 변환 (원본 슬라이드 p.63)" loading="lazy"></a><figcaption><b class="step-t">이벤트에서 LLM 입력 만들기</b><span class="cap-row"><span class="lbl">그림에서</span>Event List → LLMConvertibleEvent로 거르기 → llm_response_id로 행동 이벤트 묶기 → 메시지로 변환 → LLM Input. 설명: LLM 입력을 바꿔야 해도 모든 것은 일어난 그대로 보존된다(덧붙이기만 하는 불변 기록), 매 호출마다 이벤트 로그에서 입력을 새로 만든다, 외부 관찰자가 시스템 상태를 감시하는 훅도 걸 수 있다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>원본 기록과 "모델에게 보여 줄 것"을 분리했습니다. 그래서 오래된 관찰을 잘라 내거나 요약해도 <b>원본은 그대로 남아</b> 나중에 디버깅하거나 다른 방식으로 다시 만들 수 있습니다.</span><span class="src">원본 슬라이드 p.63 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=63" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p064.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p064.jpg" alt="MemGPT의 메모리 저장과 검색 예시 (원본 슬라이드 p.64)" loading="lazy"></a><figcaption><b class="step-t">MemGPT: 메모리로 빼 두기</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 대화: "오늘 어땠어?" "남자 친구 James가 생일 케이크를 구워 줬어" "생일 축하해!" 그러자 "메모리 압박" 시스템 경고가 뜨고, 에이전트가 <code>working_context.append("Birthday is February 7")</code>, <code>append("Boyfriend named James")</code>로 핵심을 저장합니다. 오른쪽: 나중에 "six flags에 갔어"라는 말에 <code>recall_storage.search("six flags")</code>로 과거 기록을 찾아 "James와 같이 갔어? 둘 다 귀엽다!"고 답합니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>컨텍스트가 차면 운영체제가 메모리를 디스크로 옮기듯(해설용 비유) <b>중요한 사실만 따로 적어 두고</b> 원래 대화는 컨텍스트에서 지웁니다. 필요할 때는 검색으로 다시 꺼냅니다. 7강의 주제입니다.</span><span class="src">원본 슬라이드 p.64 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=64" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p065.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p065.jpg" alt="LLM 요약으로 이전 턴을 압축하는 구조 (원본 슬라이드 p.65)" loading="lazy"></a><figcaption><b class="step-t">압축(Compaction)</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 Raw Agent 열은 시스템 프롬프트, 사용자 프롬프트 아래 T₁, T₂, T₃ 세 턴의 추론, 행동, 관찰이 모두 쌓여 있습니다. 오른쪽 LLM-Summary 열은 T₁과 T₂가 분홍색 "Summary 1" 하나로 줄고, T₃만 그대로 남아 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오래된 턴을 LLM이 요약해 <b>한 덩어리로 줄입니다</b>. 최근 턴은 자세히, 오래된 턴은 요약으로 남기는 방식입니다. 요약에 무엇을 남길지가 어렵기 때문에, 슬라이드는 압축 자체도 에이전트처럼 신중하게 하는 게 좋다고 말합니다.</span><span class="src">원본 슬라이드 p.65 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=65" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p066.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p066.jpg" alt="코딩 에이전트의 토큰 유형 분포 (원본 슬라이드 p.66)" loading="lazy"></a><figcaption><b class="step-t">토큰은 어디에 쓰이나</b><span class="cap-row"><span class="lbl">그림에서</span>코딩 에이전트의 토큰 구성 원형 그래프입니다. 관찰(도구 출력) <b>83.9%</b>, 추론 9.6%, 행동 6.5%.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>컨텍스트의 대부분이 파일 내용, 테스트 로그 같은 <b>도구 출력</b>입니다. 모델이 쓴 생각과 행동은 6분의 1도 안 됩니다. 그러니 줄일 곳도 분명합니다. 관찰을 줄이면 됩니다.</span><span class="src">원본 슬라이드 p.66 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=66" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p067.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p067.jpg" alt="원본, 관찰 마스킹, LLM 요약 비교 (원본 슬라이드 p.67)" loading="lazy"></a><figcaption><b class="step-t">관찰 마스킹</b><span class="cap-row"><span class="lbl">그림에서</span>세 열 비교입니다. (a) 원래 에이전트는 모든 관찰이 그대로, (b) 관찰 마스킹은 T₁, T₂의 관찰 자리에 "Mask 1", "Mask 2"만 남고 추론과 행동은 그대로, (c) LLM 요약은 T₁, T₂가 요약 하나로 대체됩니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>마스킹은 <b>요약 없이 오래된 관찰만 잘라</b> 냅니다. 모델이 "무엇을 했고 왜 했는지"(추론, 행동)는 그대로 남고, "그때 화면에 뭐가 떴는지"(관찰)만 사라집니다. LLM을 부르지 않으니 공짜입니다.</span><span class="src">원본 슬라이드 p.67 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=67" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p068.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p068.jpg" alt="관찰 마스킹과 LLM 요약의 비용 대비 해결률 (원본 슬라이드 p.68)" loading="lazy"></a><figcaption><b class="step-t">마스킹 대 요약, 비용 대비 성능</b><span class="cap-row"><span class="lbl">그림에서</span>모델 세 개(Gemini 2.5 Flash, Gemini 2.5 Flash Thinking, Qwen3-Coder 480B)에서 가로축 과제당 비용, 세로축 해결률입니다. 검은 점(원본)은 오른쪽(비쌈)에 있고, 보라 삼각형(마스킹)과 분홍 사각형(LLM 요약)은 왼쪽(쌈)에 있으면서 해결률은 비슷하거나 더 높습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>단순한 마스킹이 LLM 요약과 <b>거의 같은 성능을 더 단순하게</b> 냅니다. 원본보다 싸면서 성능도 떨어지지 않습니다. 복잡한 방법이 항상 나은 건 아니라는 좋은 예입니다.</span><span class="src">원본 슬라이드 p.68 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=68" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p069.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p069.jpg" alt="서브에이전트로 컨텍스트를 격리하는 구조 (원본 슬라이드 p.69)" loading="lazy"></a><figcaption><b class="step-t">컨텍스트 격리</b><span class="cap-row"><span class="lbl">그림에서</span>Plan이 Agent 1과 Agent 2에게 일을 나누고, 각 에이전트는 점선 상자 안에 자기만의 컨텍스트를 가집니다. 아래: 격리된 컨텍스트 창으로 계산을 병렬화한다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>서브에이전트는 자기 일에 필요한 것만 보고, 끝나면 <b>결과 요약만</b> 돌려줍니다. 서브에이전트가 파일 50개를 읽어도 주 에이전트의 컨텍스트에는 결론 몇 줄만 들어옵니다. 8강에서 자세히 봅니다.</span><span class="src">원본 슬라이드 p.69 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=69" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p070.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p070.jpg" alt="스킬 파일을 통한 점진적 공개 (원본 슬라이드 p.70)" loading="lazy"></a><figcaption><b class="step-t">점진적 공개: 스킬 파일</b><span class="cap-row"><span class="lbl">그림에서</span>pdf/SKILL.md 파일입니다. 위 YAML 머리말에는 이름(pdf)과 한 줄 설명("텍스트와 표 추출, 문서 병합과 분할, 양식 채우기를 위한 PDF 도구")만 있고, 아래 Markdown 본문에는 자세한 사용법과 코드 예시가 있습니다. 설명: 처음부터 모든 도구와 맥락이 필요하지 않다, 필요할 때 공개한다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>처음에는 <b>이름과 한 줄 설명만</b> 컨텍스트에 넣어 둡니다. 모델이 "PDF를 다뤄야겠다"고 판단하면 그때 본문을 읽습니다. 스킬이 100개여도 처음 컨텍스트는 100줄 남짓이면 됩니다.</span><span class="src">원본 슬라이드 p.70 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=70" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p073.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p073.jpg" alt="컨텍스트 관리의 네 범주 (원본 슬라이드 p.73)" loading="lazy"></a><figcaption><b class="step-t">컨텍스트 관리 분류</b><span class="cap-row"><span class="lbl">그림에서</span>LangChain 글의 네 범주입니다. 쓰기(세션을 넘는 장기 기억, 세션 안의 메모장, 상태), 고르기(관련 도구, 메모장, 장기 기억, 관련 지식 검색), 압축(요약으로 핵심 토큰만, 불필요한 토큰 잘라 내기), 격리(상태 안에서 나누기, 환경이나 샌드박스에 두기, 여러 에이전트로 나누기).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오늘 본 다섯 패턴이 이 네 칸에 들어갑니다. 메모리 오프로딩은 쓰기, 점진적 공개는 고르기, 압축과 마스킹은 압축, 서브에이전트는 격리입니다. <b>네 동사(쓰기, 고르기, 줄이기, 나누기)</b>로 기억해 두면 편합니다.</span><span class="src">원본 슬라이드 p.73 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=73" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p074.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p074.jpg" alt="다음 강의 주제를 표시한 분류 그림 (원본 슬라이드 p.74)" loading="lazy"></a><figcaption><b class="step-t">다음 강의로 이어지는 부분</b><span class="cap-row"><span class="lbl">그림에서</span>같은 그림에 빨간 표시가 붙습니다. 쓰기의 장기 기억과 고르기의 장기 기억 검색에 "This Wednesday", 격리의 여러 에이전트로 나누기에 "Next Monday".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>다음 7강(수요일)은 <b>메모리</b>, 그다음 8강(월요일)은 <b>멀티 에이전트</b>입니다. 오늘 본 컨텍스트 관리 지도 위에서 두 칸을 각각 깊게 파고드는 셈입니다.</span><span class="src">원본 슬라이드 p.74 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=74" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 6. 사례 연구: Pi

Pi는 최소주의 하네스입니다. 공식 설명이 성격을 잘 보여 줍니다. "Pi를 당신의 워크플로에 맞추라, 그 반대가 아니라." 기본 기능만 있고, 다른 하네스에 있는 기능은 사용자들이 확장으로 붙여 씁니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=79" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p079.jpg" alt="Pi의 내장 도구: 기본은 read·bash·edit·write (원본 슬라이드 p.79)" loading="lazy"></a><figcaption>Pi의 내장 도구: 기본은 read·bash·edit·write · 출처: Stanford CS 329Z 6강 슬라이드 p.79 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: pi.dev 문서 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=79" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

기본 도구는 read, bash, edit, write **네 개**입니다. 다른 도구는 모두 bash로 할 수 있는 일의 일부라는 입장이고, 도구가 많아져 컨텍스트가 비대해지는 것을 피합니다. 루프는 JSON 도구 호출을 쓰는 ReAct 방식이고, 컨텍스트는 트리로 쌓여서 이전 갈래로 돌아가 다른 방향으로 대화를 이어 갈 수 있습니다. 컨텍스트 관리는 세 가지로 합니다. 이벤트 로그를 LLM 입력으로 바꾸기, 스킬 파일을 통한 점진적 공개, 압축.

없는 것도 분명합니다. 서브에이전트, 권한 확인, 계획 모드, 할 일 목록, 백그라운드 bash가 없습니다. 그리고 **안전 장치도 없습니다**. 실행한 프로세스와 같은 권한으로 돌고, 권한을 묻는 팝업도 띄우지 않습니다. 보호 장치 없이 늘 자동 모드로 도는 것과 같습니다. 17강에서 샌드박스와 권한 모델을 다룰 때 다시 떠올려 볼 만한 사례입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">Pi 사례, 원본 슬라이드로</span><span class="deep-m">슬라이드 5장</span></summary>
<div class="deep-body">
<p>본문 6절의 Pi 이야기를 원본 슬라이드로 확인합니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/06/slides/p078.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p078.jpg" alt="Pi 설계 철학 (원본 슬라이드 p.78)" loading="lazy"></a><figcaption><b class="step-t">설계 철학과 없는 것들</b><span class="cap-row"><span class="lbl">그림에서</span>"Pi는 최소한의 에이전트 하네스다. Pi를 당신의 워크플로에 맞춰라, 그 반대가 아니라." 사람들이 다른 하네스의 기능을 확장으로 붙여 쓴다는 설명과, 없는 것 목록(서브에이전트, 권한 확인, 계획 모드, 할 일 목록, 백그라운드 bash)이 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>기능을 빼는 것도 설계입니다. 기능이 적으면 <b>시스템 프롬프트와 도구 설명이 짧아지고</b>, 모델이 헷갈릴 일도 줄어듭니다. 필요한 사람만 확장으로 붙이면 됩니다.</span><span class="src">원본 슬라이드 p.78 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=78" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p079.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p079.jpg" alt="Pi 내장 도구 목록 (원본 슬라이드 p.79)" loading="lazy"></a><figcaption><b class="step-t">도구 표</b><span class="cap-row"><span class="lbl">그림에서</span>내장 도구 목록입니다. read(텍스트 파일과 이미지 읽기), bash(셸 명령), powershell(Windows용), edit(파일의 정확한 텍스트 바꾸기), write(파일 만들기, 덮어쓰기), grep(내용 검색), find(glob으로 경로 찾기), ls(목록). 오른쪽: 기본으로 켜진 건 read, bash, edit, write뿐, 나머지는 bash의 부분집합.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>grep, find, ls는 bash로 할 수 있으니 기본으로는 꺼 둡니다. 도구가 4개면 도구 설명이 컨텍스트를 거의 차지하지 않습니다. <b>도구 비대(tool bloat)</b>를 피하는 선택입니다.</span><span class="src">원본 슬라이드 p.79 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=79" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p080.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p080.jpg" alt="Pi의 트리 구조 대화 (원본 슬라이드 p.80)" loading="lazy"></a><figcaption><b class="step-t">트리 모양 컨텍스트</b><span class="cap-row"><span class="lbl">그림에서</span>"Pi는 JSON 도구 호출에 대해 행동 전 추론을 하는 ReAct식 루프다. 컨텍스트는 트리로 쌓여서, 이전 갈래로 돌아가 다른 방향으로 대화를 이어 갈 수 있다." 아래 그림: 점들이 이어지다 중간에서 세 갈래로 갈라집니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>보통 대화는 한 줄로만 이어집니다. Pi에서는 "세 메시지 전으로 돌아가서 다르게 해 보자"가 가능하고, <b>원래 갈래도 지워지지 않습니다</b>. 여러 시도를 나란히 비교할 때 편합니다.</span><span class="src">원본 슬라이드 p.80 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=80" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p081.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p081.jpg" alt="Pi의 컨텍스트 관리와 LLM 입력 구성 (원본 슬라이드 p.81)" loading="lazy"></a><figcaption><b class="step-t">컨텍스트 관리 세 가지</b><span class="cap-row"><span class="lbl">그림에서</span>1. 이벤트 로그를 LLM 입력으로 변환 2. 스킬 파일을 통한 점진적 공개 3. 압축. 아래 그림 "LLM이 보는 것": system, summary, usr, ass, tool, tool, ass, tool 순서이고, system은 프롬프트, summary는 압축에서, 나머지는 firstKeptEntryId부터의 메시지라고 표시돼 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오늘 배운 패턴 중 셋을 그대로 씁니다. 모델이 보는 입력은 <b>시스템 프롬프트 + 이전 대화 요약 + 최근 메시지 원문</b>입니다. 어디서부터 원문을 남길지(firstKeptEntryId)만 정하면 됩니다.</span><span class="src">원본 슬라이드 p.81 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=81" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/06/slides/p082.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/06/slides/p082.jpg" alt="Pi 안전 경고 (원본 슬라이드 p.82)" loading="lazy"></a><figcaption><b class="step-t">안전 장치 없음</b><span class="cap-row"><span class="lbl">그림에서</span>노란 경고 상자: Pi는 실행한 프로세스와 같은 권한으로 돌고, 권한을 묻는 팝업도 없다. 보호 장치 없이 항상 자동 모드인 것으로 생각하라.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>단순함의 대가입니다. 모델이 <code>rm -rf</code>를 쓰면 그대로 실행됩니다. 그래서 Pi 같은 하네스는 <b>컨테이너나 가상 머신 안에서</b> 돌리는 것이 안전합니다. 17강의 샌드박스 이야기로 이어집니다.</span><span class="src">원본 슬라이드 p.82 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=82" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 7. 정리

워크플로 패턴 다섯 가지, 추론과 행동 패턴 다섯 묶음, 컨텍스트 관리 패턴 다섯 가지를 봤습니다.

> **핵심:** 어느 패턴도 그대로 쓰기보다는, 자기 과제와 환경에 맞게 조합하고 고쳐 씁니다. Fowler의 말대로 패턴은 반쯤 구운 빵입니다.

Pi는 도구 네 개와 루프 하나로도 쓸 만한 하네스를 만들 수 있다는 걸 보여 주지만, 그만큼 보호 장치도 없습니다.

그런데 컨텍스트 관리의 두 원칙 중 연속성이 깨지면 실제로 무슨 일이 벌어질까요? 7강이 실제 사고 사례로 시작합니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>워크플로 패턴 다섯 가지를 말해 보세요.</summary><div class="qa-a"><p>프롬프트 체이닝, 라우팅, 병렬화(섹셔닝·투표), 오케스트레이터-워커, 평가자-최적화자.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>평가자-최적화자 패턴이 효과를 내기 위한 조건은?</summary><div class="qa-a"><p>피드백을 명확히 말로 표현할 수 있음, LLM이 그 피드백을 줄 수 있음, 생성기가 피드백으로 실제 개선됨.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>Reflexion이 효과적이었지만 &quot;자기 평가&quot;가 위험할 수 있는 이유는?</summary><div class="qa-a"><p>외부 신호 없이 LLM이 자기 답을 평가하면 성능이 떨어질 수 있습니다. Reflexion은 환경의 외부 피드백을 썼기 때문에 효과가 있었고, CRITIC은 검증기에 외부 도구를 쥐여 이 문제를 풉니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>CodeAct가 JSON 도구 호출보다 유리한 이유는?</summary><div class="qa-a"><p>코드 한 블록으로 반복·조건·변수·여러 도구 합성을 표현할 수 있어 턴 수가 줄고 성공률이 오릅니다. LLM이 코드에 익숙하다는 점도 도움이 됩니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>컨텍스트 엔지니어링의 두 원칙과, 관찰 마스킹이 압축과 다른 점은?</summary><div class="qa-a"><p>집중(필요한 것만)과 연속성(목표·제약·진행 보존, KV 캐시 보존). 관찰 마스킹은 LLM 요약 없이 오래된 도구 출력을 잘라내는 방식이라 더 단순하고 저렴합니다.</p></div></details>

## 참고문헌

1. Yao et al. (2023), *ReAct: Synergizing Reasoning and Acting in Language Models*, ICLR.
2. Schluntz & Zhang (2024), *Building Effective AI Agents*, Anthropic.
3. LangChain (2025), *Context Engineering*, LangChain Blog.
4. 추가: Wang et al. (2024), *Executable Code Actions Elicit Better LLM Agents* (CodeAct).
5. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L06: Agent Design Patterns & Scaffolds, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
