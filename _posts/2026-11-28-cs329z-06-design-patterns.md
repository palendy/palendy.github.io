---
title: "패턴은 반쯤 구운 빵이다 — 워크플로·추론·컨텍스트 설계 패턴"
subtitle: "CS 329Z 6강 · 에이전트 설계 패턴과 스캐폴드, 그리고 Pi 해부"
date: 2026-11-28 00:16:00 +0900
categories: [lectures, agent-design]
tags: [Design Patterns, ReAct, Reflexion, CodeAct, Context Management, Agent Harness]
summary: "워크플로 패턴 다섯 가지, 추론·행동 패턴(ReAct, Reflexion, CodeAct, ReWOO, LLMCompiler), 컨텍스트 관리 패턴 다섯 가지, 그리고 최소주의 하네스 Pi 해부."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 6
lecture_date: "2026-10-12 (월)"
part: "3부 · 프레임워크와 에이전트 설계"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 6강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>6강 · Agent Design Patterns &amp; Scaffolds · 2026-10-12 (월) · 4주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/JC_pLC5EX_w" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 패턴은 반쯤 구운 빵입니다. 그대로 쓰는 게 아니라 **내 환경에 맞게 마저 구워야** 합니다.
- 워크플로 5패턴: **프롬프트 체이닝 · 라우팅 · 병렬화 · 오케스트레이터-워커 · 평가자-최적화자**. 실제 시스템(STORM 등)은 이들의 조합입니다.
- 추론·행동 패턴의 교훈: 행동 전에 생각하라(ReAct), 외부 피드백으로 반성하라(Reflexion), **행동은 코드로**(CodeAct), 계획 후 실행(ReWOO·LLMCompiler).
- 컨텍스트 관리 5패턴: **이벤트 로그 · 메모리 오프로딩 · 압축 · 관찰 마스킹 · 컨텍스트 격리**. 원칙은 '집중'과 '연속성' 두 가지.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본을 그대로 띄웠습니다. 아래 해설은 이 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#view=FitH" title="CS 329Z 6강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 11MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/JC_pLC5EX_w" loading="lazy" title="CS 329Z 6강 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">강의 영상 · <a href="https://youtu.be/JC_pLC5EX_w" rel="noopener">YouTube에서 보기</a></p></div>

## 1. 패턴은 반쯤 구운 빵이다

강의는 소프트웨어 디자인 패턴 이야기로 시작합니다. 『엔터프라이즈 애플리케이션 아키텍처 패턴』의 Martin Fowler는 패턴이 "반쯤 구워진" 것이라서 늘 자기 환경에 맞게 마저 완성해야 한다고 말했습니다. 에이전트 설계 패턴도 마찬가지입니다. 이번 강의의 패턴들은 **정답 목록이 아니라 출발점 목록**입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=3" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p003.jpg" alt="소프트웨어 디자인 패턴의 고전(GoF)과 싱글턴 패턴 (원본 슬라이드 p.3)" loading="lazy"></a><figcaption>소프트웨어 디자인 패턴의 고전(GoF)과 싱글턴 패턴 · 출처: Stanford CS 329Z 6강 슬라이드 p.3 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: refactoring.guru · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=3" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

강의는 패턴을 세 층으로 나눕니다. 제어 흐름을 코드가 쥐는 **워크플로 패턴**, LLM이 어떻게 생각하고 행동할지에 대한 **추론·행동 패턴**, 그리고 무엇을 컨텍스트에 둘지에 대한 **컨텍스트 패턴**입니다.

## 2. 워크플로 패턴 다섯 가지

Anthropic의 *Building Effective Agents*(2024)가 정리한 분류를 따릅니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=23" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p023.jpg" alt="패턴 조합의 실제 예: STORM (원본 슬라이드 p.23)" loading="lazy"></a><figcaption>패턴 조합의 실제 예: STORM · 출처: Stanford CS 329Z 6강 슬라이드 p.23 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Shao et al. (2024), arXiv:2402.14207 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=23" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 패턴 | 언제 쓰나 | 대가 |
|---|---|---|
| 프롬프트 체이닝 | 과제를 고정된 하위 단계로 깔끔하게 나눌 수 있을 때 | 지연 증가 |
| 라우팅 | 입력 유형별로 처리 방식이 달라야 할 때. 쉬운 건 작은 모델로 | 분류 오류 시 엉뚱한 경로 |
| 병렬화(섹셔닝·투표) | 독립적인 측면을 동시에, 혹은 같은 일을 여러 번 해 집계 | 호출 수 증가 |
| 오케스트레이터-워커 | 하위 작업의 종류·개수를 미리 알 수 없을 때 | 조정 비용 |
| 평가자-최적화자 | 명확한 평가 기준이 있고, 피드백으로 실제 개선될 때 | 반복 비용 |

평가자-최적화자 패턴의 세 조건은 특히 기억할 만합니다. 피드백을 **말로 분명히 표현할 수 있어야** 하고, LLM이 그런 피드백을 **실제로 줄 수 있어야** 하고, 생성기가 그 피드백으로 **실제로 나아져야** 합니다. 셋 중 하나라도 빠지면 루프는 같은 자리를 맴돕니다.

실제 시스템은 이 패턴들의 조합입니다. 강사진 연구실의 **STORM**은 위키피디아 스타일 글을 쓰기 위해 여러 관점의 질문자를 병렬로 만들고(병렬화), 각 관점이 전문가 역할 LLM과 대화하며 자료를 모으고(오케스트레이터-워커에 가까움), 개요를 만들고 집필합니다(체이닝). **Archon**은 한 걸음 더 나가, 생성·순위·융합·비평·검증 같은 추론 시간 기법을 어떻게 조합할지 자체를 자동 탐색합니다.

## 3. 추론·행동 패턴: 다섯 논문, 다섯 교훈

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=34" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p034.jpg" alt="ReAct: 추론과 행동을 번갈아 (원본 슬라이드 p.34)" loading="lazy"></a><figcaption>ReAct: 추론과 행동을 번갈아 · 출처: Stanford CS 329Z 6강 슬라이드 p.34 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yao et al. (2023), arXiv:2210.03629 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=34" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 패턴 | 핵심 통찰 | 오늘날의 위치 |
|---|---|---|
| ReAct (2023) | 행동 전에 추론하라 | 행동 전 사고는 여전히 표준. 에이전트 행동은 사후학습에서 학습 |
| Reflexion (2023) | 평가·반성을 다음 시도의 컨텍스트로 | 반성은 추론 모델의 사고 안에 내장됨 |
| CRITIC (2024) | 검증기에 외부 도구를 쥐여 줘라 | "에이전트형 검증기" |
| CodeAct (2024) | 행동의 형식은 코드가 맞다 | 많은 코딩·범용 에이전트가 채택 |
| ReWOO / LLMCompiler | 계획을 먼저 세우고 실행하라 | 주로 병렬 도구 호출로 구현 |

### 3.1 반성의 함정

Reflexion은 실패한 궤적에서 교훈을 자연어로 뽑아 다음 시도에 넣습니다. 그리고 실험은 **과거 궤적을 그냥 보여 주는 것보다 반성문이 효과적**임을 보였습니다. 그런데 후속 연구는 경고합니다. 외부 신호 없이 LLM에게 자기 답을 평가하게 하면 오히려 성능이 떨어질 수 있다는 겁니다. Reflexion이 잘 된 이유는 환경의 외부 피드백(테스트 결과 등)을 썼기 때문이었습니다. 그래서 CRITIC은 검증기에게 검색 엔진이나 코드 실행기 같은 외부 도구를 쥐여 줍니다.

강의는 단서를 하나 답니다. 이 발견들은 추론 모델 이전의 것이고, 지금의 추론 모델은 사고 과정 안에서 상당히 인상적인 자기 수정을 합니다. 그래서 반성을 명시적 단계로 강제하는 경우는 줄었습니다.

### 3.2 CodeAct: 왜 코드인가

JSON 도구 호출은 한 번에 한 행동입니다. "네 나라의 스마트폰 가격을 조회해 환율로 바꾸고 가장 싼 곳을 찾아라"를 JSON으로 하면 여러 턴이 필요합니다. 코드로 하면 반복문 하나로 끝납니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=45" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p045.jpg" alt="CodeAct: 반복문 하나로 끝나는 코드 행동 (원본 슬라이드 p.45)" loading="lazy"></a><figcaption>CodeAct: 반복문 하나로 끝나는 코드 행동 · 출처: Stanford CS 329Z 6강 슬라이드 p.45 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Wang et al. (2024), arXiv:2402.01030 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=45" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

```python
prices = {c: convert(lookup_price("CodeAct 1", c), to="USD")
          for c in ["USA", "Japan", "Germany", "India"]}
print(min(prices, key=prices.get))
```

(해설용 의사코드입니다.) 코드는 반복, 조건, 변수, 여러 도구의 합성을 자연스럽게 표현하고, LLM은 코드를 이미 많이 봤습니다. 결과적으로 **성공률은 오르고 턴 수는 줄었습니다.**

### 3.3 계획 후 실행: 에이전트를 다시 워크플로로

ReWOO는 관찰을 기다리지 않고 먼저 전체 계획을 세웁니다. "#E1 = 검색[…], #E2 = 계산[#E1 …]"처럼 변수로 이어진 계획을 만들고, 도구를 실행하고, 마지막에 한 번 종합합니다. 매 단계마다 전체 기록을 다시 읽지 않으니 **토큰이 적게 들고 정확도도 높았습니다.** LLMCompiler는 계획을 의존성 그래프(DAG)로 만들어 독립적인 호출을 **병렬 실행**하고, 필요하면 재계획합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=51" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p051.jpg" alt="LLMCompiler: 계획을 DAG로 만들어 도구를 병렬 실행 (원본 슬라이드 p.51)" loading="lazy"></a><figcaption>LLMCompiler: 계획을 DAG로 만들어 도구를 병렬 실행 · 출처: Stanford CS 329Z 6강 슬라이드 p.51 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Kim et al. (2024), arXiv:2312.04511 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=51" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

이 패턴의 의미가 흥미롭습니다. 에이전트가 스스로 계획을 세우는 순간, 그 계획은 사실상 **즉석에서 컴파일된 워크플로**입니다. 워크플로와 에이전트의 경계가 런타임에 왔다 갔다 하는 셈이죠.

## 4. 컨텍스트 관리 패턴

2강의 컨텍스트 엔지니어링이 여기서 패턴으로 정리됩니다. 원칙은 둘입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=57" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p057.jpg" alt="프롬프트 엔지니어링 vs. 컨텍스트 엔지니어링 (원본 슬라이드 p.57)" loading="lazy"></a><figcaption>프롬프트 엔지니어링 vs. 컨텍스트 엔지니어링 · 출처: Stanford CS 329Z 6강 슬라이드 p.57 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Anthropic, Effective context engineering for AI agents · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=57" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

- **집중**: 지금 과제에 필요한 것만 둡니다. 전체 기록이 다 있을 필요는 없습니다.
- **연속성**: 요구사항, 목표, 제약, 진행 상황은 잃지 않습니다. 실무적으로는 KV 캐시를 보존하는 것도 여기 포함됩니다.

두 원칙은 서로 당깁니다. 많이 버리면 집중은 되지만 연속성이 깨지고, 다 남기면 연속성은 지키지만 집중이 깨집니다. 다섯 패턴은 이 줄다리기를 푸는 서로 다른 방법입니다.

| 패턴 | 어떻게 | 장점 | 주의 |
|---|---|---|---|
| 영속 이벤트 로그 | 모든 일을 불변 이벤트로 저장, LLM 입력은 매번 재구성 | 원본 보존, 외부 관찰자 훅 | 재구성 규칙 설계가 핵심 |
| 메모리 오프로딩 | 지식을 파일·메모리로 빼고 컨텍스트에서 제거 | 컨텍스트 공간 확보 | 필요할 때 다시 찾아야 함(7강) |
| 압축 | LLM이 이전 기록을 요약 | 토큰 대폭 절감 | 무엇을 남길지 결정이 어려움 |
| 관찰 마스킹 | 오래된 도구 출력만 잘라냄 | 단순·저렴, 코딩 에이전트에 효과적 | 잘린 정보가 나중에 필요할 수 있음 |
| 컨텍스트 격리 | 서브에이전트, 점진적 공개(스킬) | 주 컨텍스트를 깨끗하게 | 결과 전달 형식 설계 필요(8강) |

관찰 마스킹에 대한 연구 결과는 기억해 둘 만합니다. 코딩 에이전트에서는 LLM으로 요약하는 것보다 **오래된 관찰을 그냥 잘라내는 단순한 방법**이 비용 대비 성능이 좋았습니다. 그리고 다섯 패턴은 배타적이지 않습니다. 이벤트 로그로 컨텍스트를 만들면서 관찰을 자르고, 메모리로 내보낸 뒤 압축할 수 있습니다.

## 5. 사례 연구: Pi

Pi는 이 모든 패턴을 "최소한"으로 구현한 하네스입니다. 철학은 "Pi를 당신의 워크플로에 맞춰라, 반대가 아니라"입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=79" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/p079.jpg" alt="Pi의 내장 도구: 기본은 read·bash·edit·write (원본 슬라이드 p.79)" loading="lazy"></a><figcaption>Pi의 내장 도구: 기본은 read·bash·edit·write · 출처: Stanford CS 329Z 6강 슬라이드 p.79 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: pi.dev 문서 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=79" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

- **도구**: read, bash, edit, write 네 개. 다른 모든 도구는 bash로 할 수 있다는 입장입니다.
- **루프**: ReAct식, JSON 도구 호출.
- **기록**: 트리. 이전 메시지로 돌아가 다른 갈래로 대화를 이어갈 수 있습니다.
- **컨텍스트**: 이벤트 로그 → LLM 입력 변환, 스킬 파일로 점진적 공개, 압축.
- **없는 것**: 서브에이전트, 권한 확인, plan 모드, 할 일 목록, 백그라운드 bash. 사용자 커뮤니티가 확장으로 채웁니다.
- **안전**: 실행한 프로세스 권한 그대로, 확인 팝업 없음. 사실상 **보호 장치 없는 상시 자동 모드**입니다.

마지막 항목은 단순함의 대가입니다. 17강(안전)에서 샌드박스와 권한 모델을 다룰 때 다시 떠올려 볼 만한 사례입니다.

## 6. 마치며

### 6.1 교훈

패턴은 레시피가 아니라 출발점입니다. 프롬프트 체이닝부터 오케스트레이터-워커까지 다섯 가지 워크플로 패턴, ReAct부터 LLMCompiler까지 다섯 가지 추론·행동 패턴, 이벤트 로그부터 컨텍스트 격리까지 다섯 가지 컨텍스트 관리 패턴. 어느 것도 그대로 쓰는 게 아니라 **내 환경에 맞게 마저 구워야** 합니다.

Pi는 그 반대편 극단을 보여 줍니다. 도구 네 개와 루프 하나로도 쓸 만한 하네스가 됩니다. 대신 보호 장치도 없습니다.

### 6.2 전망

컨텍스트 관리 패턴의 두 원칙, 집중과 연속성 중 **연속성**이 깨지면 무슨 일이 생길까요? 7강은 바로 그 사고 사례로 시작합니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>워크플로 패턴 다섯 가지를 말해 보세요.</summary><div class="qa-a"><p>프롬프트 체이닝, 라우팅, 병렬화(섹셔닝·투표), 오케스트레이터-워커, 평가자-최적화자.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>평가자-최적화자 패턴이 효과를 내기 위한 조건은?</summary><div class="qa-a"><p>① 피드백을 명확히 말로 표현할 수 있음 ② LLM이 그 피드백을 줄 수 있음 ③ 생성기가 피드백으로 실제 개선됨.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>Reflexion이 효과적이었지만 &quot;자기 평가&quot;가 위험할 수 있는 이유는?</summary><div class="qa-a"><p>외부 신호 없이 LLM이 자기 답을 평가하면 성능이 떨어질 수 있습니다. Reflexion은 환경의 외부 피드백을 썼기 때문에 효과가 있었고, CRITIC은 검증기에 외부 도구를 쥐여 이 문제를 풉니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>CodeAct가 JSON 도구 호출보다 유리한 이유는?</summary><div class="qa-a"><p>코드 한 블록으로 반복·조건·변수·여러 도구 합성을 표현할 수 있어 턴 수가 줄고 성공률이 오릅니다. LLM이 코드에 익숙하다는 점도 도움이 됩니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>컨텍스트 엔지니어링의 두 원칙과, 관찰 마스킹이 압축과 다른 점은?</summary><div class="qa-a"><p>집중(필요한 것만)과 연속성(목표·제약·진행 보존, KV 캐시 보존). 관찰 마스킹은 LLM 요약 없이 오래된 도구 출력을 잘라내는 방식이라 더 단순하고 저렴합니다.</p></div></details>


## 참고문헌

1. Yao et al. (2023), *ReAct: Synergizing Reasoning and Acting in Language Models*, ICLR.
2. Schluntz & Zhang (2024), *Building Effective AI Agents*, Anthropic.
3. LangChain (2025), *Context Engineering*, LangChain Blog.
4. 추가: Wang et al. (2024), *Executable Code Actions Elicit Better LLM Agents* (CodeAct).
5. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L06: Agent Design Patterns & Scaffolds, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 일정과 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 그 밖의 문장은 옮기지 않았고, 해설자가 덧붙인 예시나 정리는 본문에 그렇게 표시했습니다.</p>
