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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=23" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p023.jpg" alt="패턴 조합의 실제 예: STORM (원본 슬라이드 p.23)" loading="lazy"></a><figcaption>패턴 조합의 실제 예: STORM · 출처: Stanford CS 329Z 6강 슬라이드 p.23 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Shao et al. (2024), arXiv:2402.14207 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=23" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

실제 시스템은 이 패턴들의 조합입니다. 강사진 연구실의 **STORM**을 보겠습니다. 위키피디아 스타일 글을 쓰려고 먼저 여러 관점을 정하고, 관점마다 질문자가 전문가 역할 LLM과 대화하며 자료를 모읍니다(오케스트레이터-워커, 실제로는 병렬화에 가까움). 그다음 개요를 만들고 고쳐 가며(평가자-최적화자에 가까움) 글을 씁니다. **Archon**은 한 걸음 더 나갑니다. 생성, 순위 매기기, 융합, 비평, 검증 같은 추론 시간 기법을 어떤 순서로 조합할지를 **자동으로 탐색**합니다.

슬라이드는 워크플로의 장점을 한 줄로 정리합니다. 에이전트보다 재현하고 디버깅하기 쉽다.

## 4. 추론과 행동 패턴

도구를 정하는 것만으로는 부족합니다. LLM이 **어떻게 생각하고, 어떻게 환경과 상호작용할지**도 설계해야 합니다. 강의는 논문 다섯 묶음을 차례로 봅니다.

### 4.1 ReAct

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=34" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p034.jpg" alt="ReAct: 추론과 행동을 번갈아 (원본 슬라이드 p.34)" loading="lazy"></a><figcaption>ReAct: 추론과 행동을 번갈아 · 출처: Stanford CS 329Z 6강 슬라이드 p.34 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yao et al. (2023), arXiv:2210.03629 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=34" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

ReAct(2023)의 메시지는 단순합니다. 행동하기 전에 생각하라. 흥미로운 건 원 논문의 결과입니다. 프롬프트만으로는 부족했고, **파인튜닝을 해야** 성능이 가장 좋았습니다. 그로부터 몇 년 뒤, 모델을 에이전트로 쓰기 위한 파인튜닝은 사후학습의 표준 단계가 되었습니다. 행동 전에 생각을 쓰게 하는 습관은 지금까지도 이어집니다.

### 4.2 Reflexion과 CRITIC

사람은 시험을 망치면 오답 노트를 씁니다. **Reflexion**(2023)은 LLM에게 같은 일을 시킵니다. 실패하면 평가 결과를 보고 "무엇이 틀렸고 다음엔 어떻게 할지"를 적게 하고, 이 반성문을 다음 시도의 컨텍스트에 넣습니다. 시도를 거듭할수록 정확도가 올랐고, 과거 궤적을 그대로 보여 줄 때보다 **반성문을 넣었을 때** 효과가 더 컸습니다.

그런데 함정이 있습니다. 후속 연구(Huang et al.)는 외부 신호 없이 LLM이 자기 답만 보고 평가하게 하면 성능이 오히려 **떨어진다**는 것을 보였습니다. 틀린 답을 낸 사람이 자기 답안을 채점하면, 어디가 틀렸는지 모르고 넘어가기 쉬운 것과 같습니다. Reflexion이 통한 건 테스트 결과 같은 **환경의 외부 피드백**을 썼기 때문입니다.

슬라이드는 여기에 단서를 하나 붙입니다. 이 발견은 추론 모델 **이전**의 것이고, 지금의 추론 모델은 추론 과정 안에서 상당히 잘 스스로 고친다는 것. 그래서 요즘은 반성을 별도 단계로 강제하기보다 모델의 추론 안에 녹아 있는 경우가 많습니다.

**CRITIC**(2024)은 다른 방향으로 갔습니다. 검증하는 쪽에 검색 엔진이나 코드 실행기 같은 **외부 도구**를 쥐여 주면 검증이 나아집니다. 검증기 자체를 에이전트로 만든 겁니다.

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

### 4.4 계획 먼저, 실행은 나중에: ReWOO와 LLMCompiler

이 패턴의 핵심 통찰은 이렇습니다. 계획을 먼저 세우면, 에이전트의 행동 실행을 **다시 워크플로로 바꿀 수 있다**.

**ReWOO**(Reasoning WithOut Observation, 2023)는 관찰 결과를 기다리지 않고 전체 계획부터 세웁니다. "#E1 = 검색[…], #E2 = 계산[#E1을 쓴 식]"처럼 변수로 이어진 계획을 만들고, 도구들을 실행한 뒤, 마지막에 한 번 종합합니다. 매 단계 전체 기록을 다시 읽지 않으니 토큰을 적게 쓰고, 정확도도 높았습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=51" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p051.jpg" alt="LLMCompiler: 계획을 DAG로 만들어 도구를 병렬 실행 (원본 슬라이드 p.51)" loading="lazy"></a><figcaption>LLMCompiler: 계획을 DAG로 만들어 도구를 병렬 실행 · 출처: Stanford CS 329Z 6강 슬라이드 p.51 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Kim et al. (2024), arXiv:2312.04511 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=51" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**LLMCompiler**(2024)는 ReWOO에서 두 가지를 더했습니다. 계획을 의존 관계 그래프(DAG)로 만들어 서로 독립적인 호출을 **병렬로** 실행하고, 실행 중에 필요하면 다시 계획합니다. 생각해 보면 묘한 일입니다. 에이전트가 계획을 세우는 순간, 그 계획은 실행 시점에 만들어진 워크플로가 됩니다. 워크플로와 에이전트의 경계가 **실행 중에** 움직이는 겁니다.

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

## 6. 사례 연구: Pi

Pi는 최소주의 하네스입니다. 공식 설명이 성격을 잘 보여 줍니다. "Pi를 당신의 워크플로에 맞추라, 그 반대가 아니라." 기본 기능만 있고, 다른 하네스에 있는 기능은 사용자들이 확장으로 붙여 씁니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=79" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p079.jpg" alt="Pi의 내장 도구: 기본은 read·bash·edit·write (원본 슬라이드 p.79)" loading="lazy"></a><figcaption>Pi의 내장 도구: 기본은 read·bash·edit·write · 출처: Stanford CS 329Z 6강 슬라이드 p.79 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: pi.dev 문서 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=79" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

기본 도구는 read, bash, edit, write **네 개**입니다. 다른 도구는 모두 bash로 할 수 있는 일의 일부라는 입장이고, 도구가 많아져 컨텍스트가 비대해지는 것을 피합니다. 루프는 JSON 도구 호출을 쓰는 ReAct 방식이고, 컨텍스트는 트리로 쌓여서 이전 갈래로 돌아가 다른 방향으로 대화를 이어 갈 수 있습니다. 컨텍스트 관리는 세 가지로 합니다. 이벤트 로그를 LLM 입력으로 바꾸기, 스킬 파일을 통한 점진적 공개, 압축.

없는 것도 분명합니다. 서브에이전트, 권한 확인, 계획 모드, 할 일 목록, 백그라운드 bash가 없습니다. 그리고 **안전 장치도 없습니다**. 실행한 프로세스와 같은 권한으로 돌고, 권한을 묻는 팝업도 띄우지 않습니다. 보호 장치 없이 늘 자동 모드로 도는 것과 같습니다. 17강에서 샌드박스와 권한 모델을 다룰 때 다시 떠올려 볼 만한 사례입니다.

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
